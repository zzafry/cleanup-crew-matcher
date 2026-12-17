<script setup lang="ts">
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
const STEP_OF = { draft: 1, assessed: 2, planned: 3, approved: 4, briefed: 4 } as const
// Figma dashboard extras, all from existing data: the latest plan's houses and gaps, and the audit log
const latestPlan = ref<{ crews: { crew: string; house_id: string; status: string; members: unknown[]; missing: string }[]; gaps: { house_id: string; what_is_needed: string }[] } | null>(null)
const activity = ref<{ at: number; email: string; action: string; detail: string }[]>([])
watch(latest, async (o) => {
  latestPlan.value = null
  if (!o) return
  try { latestPlan.value = (await orgApi<{ data: { plan?: typeof latestPlan.value } }>('get', { kind: 'op', id: o.id })).data.plan ?? null } catch { /* the card still shows the summary */ }
})
onMounted(async () => { try { activity.value = (await orgApi<{ entries: typeof activity.value }>('audit')).entries.slice(0, 4) } catch { /* optional panel */ } })
const openCount = computed(() => ops.value.filter((o) => o.status && o.status !== 'draft').length)
const time = (s: number) => d(new Date(s * 1000), { hour: 'numeric', minute: '2-digit' } as never)
const ring = (ready = 0, total = 0) => ({ background: `conic-gradient(var(--accent) ${total ? (360 * ready) / total : 0}deg, var(--accent-soft) 0)` })
const latestStep = computed(() => STEP_OF[(latest.value?.status || 'draft') as keyof typeof STEP_OF] ?? 1)
const byWho = (email: string) => (email === account.me?.email ? t('dash.you') : email)
const sum = (k: 'houses' | 'approved' | 'ready') => ops.value.reduce((n, o) => n + (o.summary?.[k] ?? 0), 0)
const greeting = computed(() => { const h = new Date().getHours(); return t(h < 12 ? 'dash.morning' : h < 19 ? 'dash.afternoon' : 'dash.evening') })
const localIso = (x: Date) => x.toLocaleDateString('en-CA')
const today = localIso(new Date())
const week = computed(() => Array.from({ length: 7 }, (_, i) => {
  const day = new Date(Date.now() + i * 86400000)
  const iso = localIso(day)
  return { iso, n: day.getDate(), w: d(day, { weekday: 'narrow' } as never), busy: ops.value.some((o) => o.summary?.date === iso) }
}))
const upcoming = computed(() => ops.value.filter((o) => (o.summary?.date ?? '') >= today).sort((a, b) => a.summary!.date.localeCompare(b.summary!.date)).slice(0, 4))
const dayLabel = (iso: string) => d(new Date(`${iso}T00:00:00`), { day: 'numeric', month: 'short' } as never)
</script>

<template>
  <section v-if="!account.me?.org" class="glass mx-auto mt-6 max-w-xl rounded-lg p-7">
    <h1 class="text-2xl font-bold">{{ $t('account.createTitle') }}</h1>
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
      <h2 class="text-lg font-bold">{{ $t('account.joinTitle') }}</h2>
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

  <section v-else class="mx-auto max-w-6xl">
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="page-title !text-[clamp(1.9rem,3vw,2.4rem)]">{{ greeting }}, {{ account.me.org.name }}.</h1>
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
      <div class="glass rounded-[20px] p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="layers" :size="14" class="text-accent-strong" />{{ $t('dash.title') }}</dt>
        <dd class="mt-3 text-4xl font-medium tabular-nums text-accent-strong" style="font-family: var(--font-display)">{{ ops.length }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.openDraft', { open: openCount, draft: ops.length - openCount }) }}</dd>
      </div>
      <div class="glass rounded-[20px] p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="users" :size="14" class="text-accent-strong" />{{ $t('dash.tiles.approved') }}</dt>
        <dd class="mt-3 text-4xl font-medium tabular-nums text-accent-strong" style="font-family: var(--font-display)">{{ sum('approved') }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.acrossN', { n: ops.length }) }}</dd>
      </div>
      <div class="glass rounded-[20px] p-5">
        <dt class="eyebrow flex items-center gap-2"><Icon name="home" :size="14" class="text-accent-strong" />{{ $t('dash.tiles.houses') }}</dt>
        <dd class="mt-3 text-4xl font-medium tabular-nums text-accent-strong" style="font-family: var(--font-display)">{{ sum('houses') }}</dd>
        <dd class="mt-1 text-sm text-muted">{{ $t('dash.acrossN', { n: ops.length }) }}</dd>
      </div>
      <div class="glass flex items-start justify-between gap-3 rounded-[20px] p-5">
        <div>
          <dt class="eyebrow flex items-center gap-2"><Icon name="shield" :size="14" class="text-accent-strong" />{{ $t('plan.tiles.ready') }}</dt>
          <dd class="mt-3 text-4xl font-medium tabular-nums text-accent-strong" style="font-family: var(--font-display)">{{ latest?.summary?.ready ?? 0 }}<span class="text-xl text-muted">/{{ latest?.summary?.crews ?? 0 }}</span></dd>
          <dd class="mt-1 text-sm text-muted">{{ $t('dash.latest') }}</dd>
        </div>
        <span class="grid size-14 shrink-0 place-items-center rounded-full" :style="ring(latest?.summary?.ready, latest?.summary?.crews)" aria-hidden="true"><span class="size-10 rounded-full bg-surface" /></span>
      </div>
    </dl>

    <!-- Latest operation -->
    <section class="mb-5 rounded-[24px] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] bg-gradient-to-br from-[var(--accent-soft)] to-[var(--surface)] p-6 md:p-7" aria-labelledby="h-latest">
      <template v-if="latest">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-strong"><Icon name="check" :size="12" />{{ $t(`dash.status.${latest.status || 'draft'}`) }}</span>
          <span v-if="latest.summary?.date" class="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink">{{ dayLabel(latest.summary.date) }}</span>
        </div>
        <h2 id="h-latest" class="page-title mt-3 !text-[1.9rem]">{{ latest.name }}</h2>
        <p class="mt-2 text-sm text-[var(--ink-2)]">{{ $t('dash.lastEdited', { when: when(latest.updated), who: byWho(latest.updated_by) }) }} · {{ $t(`dash.next.${latest.status || 'draft'}`) }}</p>
        <div class="mt-5 flex flex-wrap gap-3">
          <RouterLink :to="`/app/operations/${latest.id}?step=${latestStep}`" class="btn-primary">{{ $t('dash.continue', { step: $t(`steps.${latestStep - 1}`) }) }}<Icon name="right" :size="16" /></RouterLink>
          <RouterLink v-if="latest.status === 'briefed' || latest.status === 'approved'" :to="`/app/operations/${latest.id}?step=4`" class="btn-ghost">{{ $t('steps.3') }}</RouterLink>
        </div>
        <ol class="mt-6 flex items-center gap-2 border-t border-[color-mix(in_srgb,var(--accent)_20%,transparent)] pt-5" :aria-label="$t('stepsLabel')">
          <template v-for="n in 5" :key="n">
            <li class="flex shrink-0 flex-col items-center gap-1 text-xs">
              <span class="grid size-8 place-items-center rounded-full border text-xs font-bold"
                    :class="n === latestStep ? 'border-accent bg-accent text-on-accent' : n < latestStep ? 'border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-surface text-accent-strong' : 'border-line bg-surface text-muted'">
                <Icon v-if="n < latestStep" name="check" :size="13" /><template v-else>{{ n }}</template>
              </span>
              <span class="hidden sm:block" :class="n === latestStep ? 'font-bold text-accent-strong' : 'text-[var(--ink-2)]'">{{ $t(`steps.${n - 1}`) }}</span>
            </li>
            <li v-if="n < 5" class="mb-0 h-px flex-1 bg-[color-mix(in_srgb,var(--accent)_25%,transparent)] sm:mb-5" aria-hidden="true" />
          </template>
        </ol>
        <ul v-if="latestPlan?.crews.length" class="mt-5 grid gap-3 sm:grid-cols-3">
          <li v-for="c in latestPlan.crews" :key="c.crew + c.house_id" class="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-accent-strong"><Icon name="home" :size="16" /></span>
            <span class="min-w-0 flex-1">
              <span class="block font-semibold text-ink">{{ $t('wa.house') }} {{ c.house_id }}</span>
              <span class="block truncate text-xs text-muted">{{ c.status === 'ready' ? $t('plan.nPeople', { n: c.members.length }) : c.missing }}</span>
            </span>
            <span class="shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide" :class="c.status === 'ready' ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent-strong'">{{ c.status === 'ready' ? $t('plan.ready') : $t('dash.gap') }}</span>
          </li>
        </ul>
      </template>
      <div v-else>
        <h2 id="h-latest" class="page-title">{{ $t('dash.firstTitle') }} {{ $t('dash.firstEm') }}</h2>
        <p class="mt-2 text-[var(--ink-2)]">{{ $t('dash.empty') }}</p>
        <div class="mt-6 flex flex-wrap gap-3">
          <RouterLink to="/app/operations/new" class="btn-primary">{{ $t('dash.newOp') }}</RouterLink>
          <RouterLink to="/demo" class="btn-ghost">{{ $t('tryDemo') }}</RouterLink>
        </div>
      </div>
    </section>

    <!-- Upcoming, gaps, activity -->
    <div class="mb-5 grid gap-5 lg:grid-cols-3">
      <section class="glass rounded-[20px] p-5" aria-labelledby="h-upcoming">
        <h2 id="h-upcoming" class="flex items-center gap-2 text-lg font-medium" style="font-family: var(--font-display)"><Icon name="list" :size="16" class="text-accent-strong" />{{ $t('dash.upcoming') }}</h2>
        <ol class="mt-4 grid grid-cols-7 gap-1 text-center">
          <li v-for="(w, i) in week" :key="w.iso" class="rounded-lg border py-1.5 text-[0.65rem] uppercase" :class="i === 0 ? 'border-accent bg-accent-soft text-accent-strong' : 'border-line text-muted'">
            <span class="block">{{ w.w }}</span>
            <span class="block text-sm font-bold tabular-nums text-ink">{{ w.n }}</span>
            <span class="mx-auto mt-0.5 block size-1.5 rounded-full" :class="w.busy ? 'bg-accent' : 'bg-transparent'" />
          </li>
        </ol>
        <ul class="mt-4 divide-y divide-line">
          <li v-for="o in upcoming" :key="o.id" class="py-2.5">
            <RouterLink :to="`/app/operations/${o.id}`" class="flex items-center justify-between gap-3 text-sm">
              <span class="min-w-0"><span class="block text-xs text-muted">{{ dayLabel(o.summary!.date) }}</span><span class="block truncate font-semibold text-accent-strong underline underline-offset-3">{{ o.name }}</span></span>
              <StatusIndicator :kind="STATUS_KIND[(o.status || 'draft') as keyof typeof STATUS_KIND]" :label="$t(`dash.status.${o.status || 'draft'}`)" />
            </RouterLink>
          </li>
          <li v-if="!upcoming.length" class="py-3 text-sm text-muted">{{ $t('dash.noUpcoming') }}</li>
        </ul>
      </section>

      <section class="glass rounded-[20px] p-5" aria-labelledby="h-gaps">
        <h2 id="h-gaps" class="flex items-center gap-2 text-lg font-medium" style="font-family: var(--font-display)"><Icon name="alert" :size="16" class="text-accent-strong" />{{ $t('plan.gaps') }}
          <span v-if="latestPlan?.gaps.length" class="rounded-full border border-line px-2 py-0.5 text-xs font-bold text-ink">{{ latestPlan.gaps.length }}</span></h2>
        <ul class="mt-3 divide-y divide-line">
          <li v-for="g in latestPlan?.gaps ?? []" :key="g.house_id + g.what_is_needed" class="flex items-start gap-3 py-3 text-sm">
            <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-strong"><Icon name="alert" :size="14" /></span>
            <span class="min-w-0 flex-1"><span class="block font-semibold text-ink">{{ $t('wa.house') }} {{ g.house_id }}</span><span class="block text-[var(--ink-2)]">{{ g.what_is_needed }}</span></span>
          </li>
          <li v-if="!latestPlan?.gaps.length" class="py-3 text-sm text-muted">{{ $t('dash.noGaps') }}</li>
        </ul>
        <RouterLink v-if="latest && latestPlan?.gaps.length" :to="`/app/operations/${latest.id}?step=3`" class="btn-ghost mt-3">{{ $t('dash.reviewPlan') }}<Icon name="right" :size="14" /></RouterLink>
      </section>

      <section class="glass rounded-[20px] p-5" aria-labelledby="h-activity">
        <h2 id="h-activity" class="flex items-center gap-2 text-lg font-medium" style="font-family: var(--font-display)"><Icon name="refresh" :size="16" class="text-accent-strong" />{{ $t('dash.activity') }}</h2>
        <ol class="mt-3 grid gap-3">
          <li v-for="(a, i) in activity" :key="a.at + a.action + i" class="flex gap-3 text-sm">
            <span class="mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-accent" :class="i === 0 ? 'bg-accent' : 'bg-surface'" aria-hidden="true" />
            <span class="min-w-0"><span class="block font-semibold text-ink first-letter:uppercase">{{ a.action }}<span v-if="a.detail" class="font-normal text-[var(--ink-2)]">: {{ a.detail }}</span></span>
              <span class="block text-xs text-muted">{{ time(a.at) }} · {{ byWho(a.email) }}</span></span>
          </li>
          <li v-if="!activity.length" class="text-sm text-muted">{{ $t('dash.noActivity') }}</li>
        </ol>
      </section>
    </div>

    <!-- All operations -->
    <section class="glass overflow-hidden rounded-[20px]" aria-labelledby="h-all-ops">
      <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 id="h-all-ops" class="flex items-center gap-2 text-lg font-medium" style="font-family: var(--font-display)"><Icon name="layers" :size="16" class="text-accent-strong" />{{ $t('dash.title') }}</h2>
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

    <aside class="usa-alert mt-8">
      <div class="usa-alert-title">{{ $t('landing.disclaimerTitle') }}</div>
      <p>{{ $t('landing.disclaimer') }}</p>
    </aside>
  </section>
</template>
