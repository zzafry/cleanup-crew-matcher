<script setup lang="ts">
import Disclaimer from '../components/Disclaimer.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import StatusIndicator from '../components/StatusIndicator.vue'
import { OfflineError } from '../lib/api'
import { recall } from '../lib/offline'
import { orgApi, type SavedSummary } from '../lib/org'
import { toastError } from '../lib/toast'
import { useAccount } from '../stores/account'

const account = useAccount()
const { t, d } = useI18n()
const ops = ref<SavedSummary[]>([])
const error = ref('')
const orgName = ref('')
const consent = ref(false)
const busy = ref(false)
const code = ref('')
const joinError = ref('')
const offlineOp = ref<{ id: string; name: string; at: number } | null>(null)

async function load() {
  if (!account.me?.org) return
  try { ops.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'op' })).items } catch (e) {
    error.value = (e as Error).message
    toastError(error.value)
    if (e instanceof OfflineError) offlineOp.value = recall().op ?? null
  }
}
onMounted(load)
watch(() => account.me?.org?.id, load)
const route = useRoute()
watch(() => route.query.savedDemo, load)

async function create() {
  busy.value = true
  error.value = ''
  try { await account.createOrg(orgName.value) } catch (e) { error.value = (e as Error).message; toastError(error.value) }
  busy.value = false
}
async function join() {
  busy.value = true
  joinError.value = ''
  try { await account.join(code.value) } catch (e) { joinError.value = (e as Error).message; toastError(joinError.value) }
  busy.value = false
}
async function remove(op: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: op.name }))) return
  try { await orgApi('delete', { kind: 'op', id: op.id }) } catch (e) { toastError((e as Error).message); return }
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
const STATUS_KIND = { draft: 'muted', assessed: 'handoff', planned: 'warn', approved: 'ok', briefed: 'ok' } as const

const latest = computed(() => ops.value[0])
const openCount = computed(() => ops.value.filter((o) => o.status && o.status !== 'draft').length)
const ring = (ready = 0, total = 0) => ({ background: `conic-gradient(var(--accent) ${total ? (360 * ready) / total : 0}deg, var(--accent-soft) 0)` })
const byWho = (email: string) => (email === account.me?.email ? t('dash.you') : email)
const sum = (k: 'houses' | 'approved' | 'ready') => ops.value.reduce((n, o) => n + (o.summary?.[k] ?? 0), 0)
const greeting = computed(() => { const h = new Date().getHours(); return t(h < 12 ? 'dash.morning' : h < 19 ? 'dash.afternoon' : 'dash.evening') })
const localIso = (x: Date) => x.toLocaleDateString('en-CA')
const today = localIso(new Date())
// Month grid, Monday first; a day's count comes from each program's planned date (summary.date)
const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const picked = ref(today)
const shift = (n: number) => { month.value = new Date(month.value.getFullYear(), month.value.getMonth() + n, 1) }
const monthLabel = computed(() => d(month.value, { month: 'long', year: 'numeric' } as never))
const weekdays = computed(() => Array.from({ length: 7 }, (_, i) => String(d(new Date(2024, 0, 1 + i), { weekday: 'short' } as never))))
const lead = computed(() => (month.value.getDay() + 6) % 7)
const cells = computed(() => {
  const y = month.value.getFullYear(), m = month.value.getMonth()
  return Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
    const iso = localIso(new Date(y, m, i + 1))
    return { iso, day: i + 1, n: ops.value.filter((o) => o.summary?.date === iso).length }
  })
})
const onDay = computed(() => ops.value.filter((o) => o.summary?.date === picked.value))
const dayLong = (iso: string) => d(new Date(`${iso}T00:00:00`), { weekday: 'long', day: 'numeric', month: 'long' } as never)
const dayLabel = (iso: string) => d(new Date(`${iso}T00:00:00`), { day: 'numeric', month: 'short' } as never)
</script>

<template>
  <section v-if="!account.me?.org" class="glass mx-auto mt-6 max-w-xl rounded-lg p-7">
    <h1 class="page-title">{{ $t('account.createTitle') }}</h1>
    <p class="mt-2 text-muted">{{ $t('account.createLead') }}</p>
    <form class="mt-5 space-y-4" @submit.prevent="create">
      <label class="block text-sm font-semibold">{{ $t('account.orgName') }}
        <input v-model="orgName" required maxlength="100" :placeholder="$t('account.orgPlaceholder')" class="mt-1 min-h-11 w-full rounded-md border border-line bg-canvas px-3 font-normal text-ink" />
      </label>
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-muted">{{ $t('account.suggest') }}</span>
        <button v-for="s in ($tm('account.suggestions') as string[])" :key="s" type="button" class="rounded-md border border-line bg-surface-solid px-3 py-1 font-semibold text-ink hover:border-[var(--line-strong)]" @click="orgName = $rt(s)">{{ $rt(s) }}</button>
      </div>
      <label class="flex gap-3 rounded-md border border-line bg-surface-solid p-4 text-sm">
        <input v-model="consent" type="checkbox" required class="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" />{{ $t('account.consent') }}
      </label>
      <button class="btn-primary" :disabled="busy || !consent || !orgName.trim()">{{ $t('account.create') }}</button>
      <p v-if="error" class="text-sm font-semibold text-bad" role="alert">{{ error }}</p>
    </form>
    <form class="mt-7 border-t border-line pt-5" @submit.prevent="join">
      <h2 class="section-title">{{ $t('account.joinTitle') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ $t('account.joinLead') }}</p>
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <label class="min-w-48 flex-1 text-sm font-semibold">{{ $t('account.code') }}
          <input v-model="code" required maxlength="20" autocomplete="off" autocapitalize="characters" class="mt-1 min-h-11 w-full rounded-md border border-line bg-canvas px-3 font-normal uppercase tracking-widest text-ink" />
        </label>
        <button class="btn-ghost" :disabled="busy || !code.trim()">{{ $t('account.join') }}</button>
      </div>
      <p v-if="joinError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ joinError }}</p>
    </form>
  </section>

  <section v-else>
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="page-title">{{ greeting }}, {{ account.me.org.name }}.</h1>
        <p class="mt-2 text-sm text-[var(--ink-2)]">{{ d(new Date(), { dateStyle: 'full' } as never) }} · {{ $t('dash.lead', { n: ops.length }) }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink to="/app/settings?section=audit" class="btn-ghost">{{ $t('dash.audit') }}</RouterLink>
        <RouterLink to="/app/operations/new" class="btn-primary"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
      </div>
    </header>

    <p v-if="offlineOp" class="usa-alert mb-4">
      <span class="block text-sm text-muted">{{ $t('offline.lastOp') }}</span>
      <RouterLink :to="`/app/operations/${offlineOp.id}`" class="text-lg font-bold text-accent-strong underline">{{ offlineOp.name }}</RouterLink>
      <span class="text-sm text-muted"> · {{ when(offlineOp.at / 1000) }}</span>
    </p>
    <p v-if="$route.query.savedDemo" class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border-l-4 border-l-[var(--ok)] bg-ok-soft p-4 text-sm font-semibold text-ok" role="status">
      <span class="flex items-center gap-2"><Icon name="check" :size="16" />{{ $t('saveDemo.done', { name: $route.query.name }) }}</span>
      <RouterLink :to="`/app/operations/${$route.query.savedDemo}?step=3`" class="underline">{{ $t('saveDemo.open') }}</RouterLink>
    </p>
    <p v-if="error" class="usa-alert usa-alert--error mb-4 font-semibold text-bad" role="alert">{{ error }}</p>

    <!-- Number tiles -->
    <dl class="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="glass rounded-lg p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="layers" :size="14" class="text-accent-strong" />{{ $t('dash.title') }}</dt>
        <dd class="mt-3 text-4xl font-semibold tabular-nums text-ink" style="font-family: var(--font-display)">{{ ops.length }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.openDraft', { open: openCount, draft: ops.length - openCount }) }}</dd>
      </div>
      <div class="glass rounded-lg p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="users" :size="14" class="text-accent-strong" />{{ $t('dash.tiles.approved') }}</dt>
        <dd class="mt-3 text-4xl font-semibold tabular-nums text-ink" style="font-family: var(--font-display)">{{ sum('approved') }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.acrossN', { n: ops.length }) }}</dd>
      </div>
      <div class="glass rounded-lg p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="home" :size="14" class="text-accent-strong" />{{ $t('dash.tiles.houses') }}</dt>
        <dd class="mt-3 text-4xl font-semibold tabular-nums text-ink" style="font-family: var(--font-display)">{{ sum('houses') }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.acrossN', { n: ops.length }) }}</dd>
      </div>
      <div class="glass flex items-start justify-between gap-3 rounded-lg p-5">
        <div>
          <dt class="eyebrow flex items-center gap-2"><Icon name="shield" :size="14" class="text-accent-strong" />{{ $t('plan.tiles.ready') }}</dt>
          <dd class="mt-3 text-4xl font-semibold tabular-nums text-ink" style="font-family: var(--font-display)">{{ latest?.summary?.ready ?? 0 }}<span class="text-xl text-muted">/{{ latest?.summary?.crews ?? 0 }}</span></dd>
          <dd class="mt-1 text-sm text-muted">{{ $t('dash.latest') }}</dd>
        </div>
        <span class="grid size-14 shrink-0 place-items-center rounded-full" :style="ring(latest?.summary?.ready, latest?.summary?.crews)" aria-hidden="true"><span class="size-10 rounded-full bg-surface" /></span>
      </div>
    </dl>

    <!-- Clean-up calendar: a month grid; pick a day to see every program planned on it -->
    <section class="glass mb-5 grid overflow-hidden rounded-lg lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" aria-labelledby="h-upcoming">
      <div class="p-5 sm:p-6">
        <div class="flex items-center justify-between gap-3">
          <h2 id="h-upcoming" class="section-title flex items-center gap-2"><Icon name="list" :size="16" class="text-accent-strong" />{{ $t('dash.upcoming') }}</h2>
          <div class="flex items-center gap-1">
            <span class="mr-2 font-semibold text-ink" aria-live="polite">{{ monthLabel }}</span>
            <button class="grid size-10 place-items-center rounded-md border border-line hover:bg-surface-solid" :aria-label="$t('dash.cal.prev')" @click="shift(-1)"><Icon name="left" :size="16" /></button>
            <button class="grid size-10 place-items-center rounded-md border border-line hover:bg-surface-solid" :aria-label="$t('dash.cal.next')" @click="shift(1)"><Icon name="right" :size="16" /></button>
          </div>
        </div>
        <div class="mt-5 grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase text-muted" aria-hidden="true">
          <span v-for="w in weekdays" :key="w" class="py-1">{{ w }}</span>
        </div>
        <div class="mt-1 grid grid-cols-7 gap-1">
          <span v-for="i in lead" :key="'x' + i" aria-hidden="true" />
          <button v-for="c in cells" :key="c.iso" type="button"
                  class="flex aspect-square min-h-11 flex-col items-center justify-center gap-1 rounded-md border text-sm font-semibold tabular-nums transition-colors sm:aspect-[4/3]"
                  :class="c.iso === picked ? 'border-accent bg-accent text-on-accent' : c.iso === today ? 'border-accent bg-surface text-accent-strong' : c.n ? 'border-line bg-accent-soft text-ink hover:border-accent' : 'border-transparent text-ink hover:bg-surface-solid'"
                  :aria-pressed="c.iso === picked" :aria-label="`${dayLong(c.iso)}: ${$t('dash.cal.count', { n: c.n })}`" @click="picked = c.iso">
            {{ c.day }}
            <span class="flex h-1.5 gap-0.5" aria-hidden="true"><span v-for="k in Math.min(c.n, 3)" :key="k" class="size-1.5 rounded-full" :class="c.iso === picked ? 'bg-on-accent' : 'bg-accent'" /></span>
          </button>
        </div>
      </div>
      <div class="border-t border-line bg-[var(--surface-solid)]/40 p-5 sm:p-6 lg:border-l lg:border-t-0">
        <p class="eyebrow !text-accent-strong">{{ dayLong(picked) }}</p>
        <p class="mt-1 font-semibold text-ink">{{ $t('dash.cal.count', { n: onDay.length }) }}</p>
        <ul class="mt-4 grid gap-2">
          <li v-for="o in onDay" :key="o.id">
            <RouterLink :to="`/app/operations/${o.id}`" class="flex items-center gap-3 rounded-md border border-line bg-surface p-3 hover:border-accent">
              <span class="min-w-0 flex-1"><span class="block truncate font-semibold text-ink">{{ o.name }}</span><span class="block text-xs text-muted">{{ $t('dash.nHouses', { n: o.summary?.houses ?? 0 }) }}</span></span>
              <StatusIndicator :kind="STATUS_KIND[(o.status || 'draft') as keyof typeof STATUS_KIND]" :label="$t(`dash.status.${o.status || 'draft'}`)" />
              <Icon name="right" :size="15" class="shrink-0 text-muted" />
            </RouterLink>
          </li>
        </ul>
        <p v-if="!onDay.length" class="mt-3 text-sm text-muted">{{ $t('dash.cal.none') }}</p>
        <RouterLink to="/app/operations/new" class="btn-ghost mt-4"><Icon name="plus" :size="15" />{{ $t('dash.newOp') }}</RouterLink>
      </div>
    </section>

    <!-- All operations -->
    <section class="glass overflow-hidden rounded-lg" aria-labelledby="h-all-ops">
      <div class="flex items-center justify-between gap-3 border-b border-line bg-[var(--surface-solid)] px-5 py-4">
        <h2 id="h-all-ops" class="section-title flex items-center gap-2"><Icon name="layers" :size="16" class="text-accent-strong" />{{ $t('dash.title') }}</h2>
        <RouterLink to="/app/operations" class="text-sm font-semibold text-accent-strong underline underline-offset-3">{{ $t('dash.viewAll') }}</RouterLink>
      </div>
      <ul class="divide-y divide-line">
        <li v-for="op in ops" :key="op.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
          <div class="min-w-0 flex-1">
            <RouterLink :to="`/app/operations/${op.id}`" class="font-semibold text-ink hover:underline">{{ op.name }}</RouterLink>
            <p class="text-xs text-muted">{{ op.summary?.date ? dayLabel(op.summary.date) + ' · ' : '' }}{{ $t('dash.nHouses', { n: op.summary?.houses ?? 0 }) }}</p>
          </div>
          <span class="text-sm text-muted">{{ $t('dash.updated', { when: when(op.updated), who: byWho(op.updated_by) }) }}</span>
          <span class="grid size-11 shrink-0 place-items-center rounded-full" :style="ring(op.summary?.ready, op.summary?.crews)" :title="$t('plan.tiles.ready')">
            <span class="grid size-8 place-items-center rounded-full bg-surface text-[0.65rem] font-bold tabular-nums text-accent-strong">{{ op.summary?.ready ?? 0 }}/{{ op.summary?.crews ?? 0 }}</span>
          </span>
          <span class="rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide" :class="op.status === 'briefed' ? 'border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-accent-soft text-accent-strong' : 'border-line text-ink'">{{ $t(`dash.status.${op.status || 'draft'}`) }}</span>
          <button class="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-bad hover:bg-bad-soft" :aria-label="`${$t('dash.delete')} ${op.name}`" @click="remove(op)"><Icon name="trash" :size="16" /></button>
        </li>
        <li v-if="!ops.length" class="px-5 py-4 text-sm text-muted">{{ $t('dash.empty') }}</li>
      </ul>
    </section>

    <Disclaimer class="mt-8" />
  </section>
</template>
