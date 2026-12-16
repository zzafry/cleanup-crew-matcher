<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import StatTile from '../components/StatTile.vue'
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
const STEP_OF = { draft: 1, assessed: 2, planned: 3, approved: 3, briefed: 3 } as const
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
    <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight md:text-4xl">{{ greeting }}, {{ account.me.org.name }}</h1>
        <p class="mt-1 text-sm text-muted">{{ d(new Date(), { dateStyle: 'full' } as never) }} · {{ $t('dash.lead', { n: ops.length }) }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink to="/app/settings" class="btn-ghost min-h-11 text-sm">{{ $t('dash.audit') }}</RouterLink>
        <RouterLink to="/app/operations/new" class="btn-primary min-h-11 text-sm">{{ $t('dash.newOp') }}</RouterLink>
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

    <div class="grid gap-6 lg:grid-cols-[1.45fr_0.95fr]">
      <!-- Latest operation -->
      <section class="card-accent rounded-lg p-6 md:p-7">
        <template v-if="latest">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="text-2xl font-bold leading-tight tracking-tight">{{ latest.name }}</h2>
            <StatusIndicator
              :kind="STATUS_KIND[(latest.status || 'draft') as keyof typeof STATUS_KIND]"
              :label="$t(`dash.status.${latest.status || 'draft'}`)"
            />
          </div>
          <p class="mt-1 text-sm text-muted">
            {{ $t('dash.lastEdited', { when: when(latest.updated), who: byWho(latest.updated_by) }) }} · {{ $t(`dash.next.${latest.status || 'draft'}`) }}
          </p>
          <dl v-if="latest.summary" class="mt-5 grid grid-cols-3 gap-4 border-y border-line py-4">
            <div><dt class="text-xs text-muted">{{ $t('dash.tiles.houses') }}</dt><dd class="text-2xl font-bold tabular-nums">{{ latest.summary.houses }}</dd></div>
            <div><dt class="text-xs text-muted">{{ $t('plan.tiles.ready') }}</dt><dd class="text-2xl font-bold tabular-nums">{{ latest.summary.ready }}/{{ latest.summary.crews }}</dd></div>
            <div><dt class="text-xs text-muted">{{ $t('plan.approvedN') }}</dt><dd class="text-2xl font-bold tabular-nums">{{ latest.summary.approved }}</dd></div>
          </dl>
          <div class="mt-6 flex flex-wrap items-center gap-3">
            <RouterLink :to="`/app/operations/${latest.id}?step=${latestStep}`" class="btn-primary text-sm">
              {{ $t('dash.continue', { step: $t(`steps.${latestStep - 1}`) }) }}
            </RouterLink>
            <RouterLink to="/app/operations/new" class="btn-ghost text-sm">{{ $t('dash.newOp') }}</RouterLink>
          </div>
        </template>
        <div v-else>
          <h2 class="text-2xl font-bold leading-tight tracking-tight">{{ $t('dash.firstTitle') }} {{ $t('dash.firstEm') }}</h2>
          <p class="mt-2 text-[var(--ink-2)]">{{ $t('dash.empty') }}</p>
          <div class="mt-6 flex flex-wrap gap-3">
            <RouterLink to="/app/operations/new" class="btn-primary text-sm">{{ $t('dash.newOp') }}</RouterLink>
            <RouterLink to="/demo" class="btn-ghost text-sm">{{ $t('tryDemo') }}</RouterLink>
          </div>
        </div>
      </section>

      <!-- Upcoming clean-ups -->
      <section class="rounded-lg border border-line border-t-[3px] border-t-[var(--line-strong)] bg-surface p-6" aria-labelledby="h-upcoming">
        <h2 id="h-upcoming" class="text-base font-bold">{{ $t('dash.upcoming') }}</h2>
        <ol class="mt-3 grid grid-cols-7 gap-1 text-center">
          <li v-for="(w, i) in week" :key="w.iso" class="rounded-md py-2 text-xs" :class="i === 0 ? 'bg-ink text-canvas' : 'text-muted'">
            <span class="block">{{ w.w }}</span>
            <span class="mt-0.5 block text-sm font-bold tabular-nums" :class="i === 0 ? 'text-canvas' : 'text-ink'">{{ w.n }}</span>
            <span class="mx-auto mt-1 block size-1.5 rounded-full" :class="w.busy ? (i === 0 ? 'bg-canvas' : 'bg-accent') : 'bg-transparent'" />
          </li>
        </ol>
        <ul class="mt-4 divide-y divide-line border-t border-line">
          <li v-for="o in upcoming" :key="o.id" class="py-2.5">
            <RouterLink :to="`/app/operations/${o.id}`" class="flex items-center justify-between gap-3 text-sm">
              <div class="min-w-0">
                <span class="block text-xs text-muted tabular-nums">{{ dayLabel(o.summary!.date) }}</span>
                <span class="block truncate font-bold text-accent-strong underline underline-offset-3">{{ o.name }}</span>
              </div>
              <StatusIndicator
                :kind="STATUS_KIND[(o.status || 'draft') as keyof typeof STATUS_KIND]"
                :label="$t(`dash.status.${o.status || 'draft'}`)"
              />
            </RouterLink>
          </li>
          <li v-if="!upcoming.length" class="py-3 text-sm text-muted">{{ $t('dash.noUpcoming') }}</li>
        </ul>
      </section>
    </div>

    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatTile :value="ops.length" :label="$t('dash.tiles.ops')" />
      <StatTile :value="sum('houses')" :label="$t('dash.tiles.houses')" />
      <StatTile :value="sum('approved')" :label="$t('dash.tiles.approved')" />
    </div>

    <section class="mt-8" aria-labelledby="h-all-ops">
      <h2 id="h-all-ops" class="mb-3 text-xl font-bold">{{ $t('dash.title') }}</h2>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr class="border-b-2 border-ink text-xs font-semibold text-muted">
              <th class="py-2.5 pr-4">{{ $t('dash.title') }}</th>
              <th class="py-2.5 pr-4">{{ $t('plan.colStatus') }}</th>
              <th class="py-2.5 text-right">{{ $t('dash.open') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="op in ops" :key="op.id">
              <td class="py-3.5 pr-4">
                <RouterLink :to="`/app/operations/${op.id}`" class="font-bold text-ink hover:underline">{{ op.name }}</RouterLink>
                <p class="text-xs text-muted">{{ op.summary?.date ? dayLabel(op.summary.date) + ' · ' : '' }}{{ $t('dash.updated', { when: when(op.updated), who: op.updated_by }) }}</p>
              </td>
              <td class="py-3.5 pr-4">
                <StatusIndicator
                  :kind="STATUS_KIND[(op.status || 'draft') as keyof typeof STATUS_KIND]"
                  :label="$t(`dash.status.${op.status || 'draft'}`)"
                />
              </td>
              <td class="py-3.5 text-right">
                <div class="inline-flex items-center gap-3">
                  <RouterLink :to="`/app/operations/${op.id}`" class="font-bold text-accent-strong underline underline-offset-4">{{ $t('dash.open') }}</RouterLink>
                  <button class="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-bad hover:bg-bad-soft" :aria-label="`${$t('dash.delete')} ${op.name}`" @click="remove(op)"><Icon name="trash" :size="16" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <aside class="usa-alert mt-8">
      <div class="usa-alert-title">{{ $t('landing.disclaimerTitle') }}</div>
      <p>{{ $t('landing.disclaimer') }}</p>
    </aside>
  </section>
</template>
