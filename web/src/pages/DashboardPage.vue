<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Chip from '../components/Chip.vue'
import Icon from '../components/Icon.vue'
import Ring from '../components/Ring.vue'
import StatTile from '../components/StatTile.vue'
import { OfflineError } from '../lib/api'
import { recall } from '../lib/offline'
import { orgApi, type SavedSummary } from '../lib/org'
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
const offlineOp = ref<{ id: string; name: string; at: number } | null>(null) // M10

async function load() {
  if (!account.me?.org) return
  try { ops.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'op' })).items } catch (e) {
    error.value = (e as Error).message
    if (e instanceof OfflineError) offlineOp.value = recall().op ?? null
  }
}
onMounted(load)
watch(() => account.me?.org?.id, load)
const route = useRoute()
watch(() => route.query.savedDemo, load) // a demo saved after sign-in: show it in the list

async function create() {
  busy.value = true
  error.value = ''
  try { await account.createOrg(orgName.value) } catch (e) { error.value = (e as Error).message }
  busy.value = false
}
async function join() {
  busy.value = true
  joinError.value = ''
  try { await account.join(code.value) } catch (e) { joinError.value = (e as Error).message }
  busy.value = false
}
async function remove(op: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: op.name }))) return
  await orgApi('delete', { kind: 'op', id: op.id })
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
const TONE = { draft: 'plain', assessed: 'accent', planned: 'warn', approved: 'ok', briefed: 'ok' } as const
const STAGES = ['draft', 'assessed', 'planned', 'approved', 'briefed']

// Dashboard numbers come from each operation's saved summary (operations saved before it existed have none).
const latest = computed(() => ops.value[0]) // the operation edited most recently
// the step "Continue" opens (same rule as WizardPage: finished or approved goes to the Team plan)
const STEP_OF = { draft: 1, assessed: 2, planned: 3, approved: 3, briefed: 3 } as const
const latestStep = computed(() => STEP_OF[(latest.value?.status || 'draft') as keyof typeof STEP_OF] ?? 1)
const byWho = (email: string) => (email === account.me?.email ? t('dash.you') : email)
const sum = (k: 'houses' | 'approved' | 'ready') => ops.value.reduce((n, o) => n + (o.summary?.[k] ?? 0), 0)
const greeting = computed(() => { const h = new Date().getHours(); return t(h < 12 ? 'dash.morning' : h < 19 ? 'dash.afternoon' : 'dash.evening') })
const localIso = (x: Date) => x.toLocaleDateString('en-CA') // YYYY-MM-DD in the coordinator's time zone (UTC+8), not UTC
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
  <section v-if="!account.me?.org" class="glass mx-auto mt-6 max-w-xl rounded-3xl p-7">
    <h1 class="text-2xl font-bold">{{ $t('account.createTitle') }}</h1>
    <p class="mt-2 text-muted">{{ $t('account.createLead') }}</p>
    <form class="mt-5 space-y-4" @submit.prevent="create">
      <label class="block text-sm font-semibold">{{ $t('account.orgName') }}
        <input v-model="orgName" required maxlength="100" :placeholder="$t('account.orgPlaceholder')" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-normal text-ink" />
      </label>
      <!-- suggested names: one tap fills the box, still editable -->
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-muted">{{ $t('account.suggest') }}</span>
        <button v-for="s in ($tm('account.suggestions') as string[])" :key="s" type="button" class="rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent-strong hover:brightness-95" @click="orgName = $rt(s)">{{ $rt(s) }}</button>
      </div>
      <label class="flex gap-3 rounded-2xl bg-surface-solid p-4 text-sm shadow-sm">
        <input v-model="consent" type="checkbox" required class="mt-0.5 size-5 shrink-0 accent-[var(--accent-strong)]" />{{ $t('account.consent') }}
      </label>
      <button class="btn-primary" :disabled="busy || !consent || !orgName.trim()">{{ $t('account.create') }}</button>
      <p v-if="error" class="text-sm font-semibold text-bad" role="alert">{{ error }}</p>
    </form>
    <form class="mt-7 border-t border-line pt-5" @submit.prevent="join">
      <h2 class="text-lg font-bold">{{ $t('account.joinTitle') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ $t('account.joinLead') }}</p>
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <label class="min-w-48 flex-1 text-sm font-semibold">{{ $t('account.code') }}
          <input v-model="code" required maxlength="20" autocomplete="off" autocapitalize="characters" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-mono font-normal uppercase tracking-widest text-ink" />
        </label>
        <button class="btn-ghost" :disabled="busy || !code.trim()">{{ $t('account.join') }}</button>
      </div>
      <p v-if="joinError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ joinError }}</p>
    </form>
  </section>

  <section v-else class="mx-auto max-w-6xl">
    <header class="rise mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-normal md:text-4xl">{{ greeting }}, {{ account.me.org.name }}</h1>
        <p class="mt-1 text-sm text-muted">{{ d(new Date(), { dateStyle: 'full' } as never) }} · {{ $t('dash.lead', { n: ops.length }) }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink to="/app/settings" class="btn-ghost min-h-10 text-sm"><Icon name="code" :size="16" />{{ $t('dash.audit') }}</RouterLink>
        <RouterLink to="/app/operations/new" class="btn-dark min-h-10 text-sm"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
      </div>
    </header>
    <p v-if="offlineOp" class="glass mb-4 rounded-3xl p-5">
      <span class="block text-sm text-muted">{{ $t('offline.lastOp') }}</span>
      <RouterLink :to="`/app/operations/${offlineOp.id}`" class="text-lg font-bold text-accent-strong underline">{{ offlineOp.name }}</RouterLink>
      <span class="text-sm text-muted"> · {{ when(offlineOp.at / 1000) }}</span>
    </p>
    <p v-if="$route.query.savedDemo" class="rise mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-ok-soft p-4 text-sm font-semibold text-ok" role="status">
      <span class="flex items-center gap-2"><Icon name="check" :size="16" />{{ $t('saveDemo.done', { name: $route.query.name }) }}</span>
      <RouterLink :to="`/app/operations/${$route.query.savedDemo}?step=3`" class="underline">{{ $t('saveDemo.open') }}</RouterLink>
    </p>
    <p v-if="error" class="mb-4 font-semibold text-bad" role="alert">{{ error }}</p>

    <div class="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <!-- latest operation -->
      <section class="card-accent rise flex flex-col gap-6 rounded-[2rem] p-6 sm:flex-row sm:items-center md:p-8" style="--i: 1">
        <template v-if="latest">
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-1.5 text-base font-bold"><Icon name="refresh" :size="18" />{{ $t('dash.continueTitle') }}</p>
            <h2 class="mt-3 text-3xl font-bold leading-tight tracking-normal">{{ latest.name }}</h2>
            <p class="mt-1 text-sm text-white/90">{{ $t('dash.lastEdited', { when: when(latest.updated), who: byWho(latest.updated_by) }) }} · {{ $t(`dash.status.${latest.status || 'draft'}`) }}</p>
            <p class="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-semibold"><Icon name="right" :size="16" />{{ $t(`dash.next.${latest.status || 'draft'}`) }}</p>
            <dl v-if="latest.summary" class="mt-5 flex flex-wrap gap-x-8 gap-y-3">
              <div><dt class="text-xs text-white/80">{{ $t('dash.tiles.houses') }}</dt><dd class="text-2xl font-bold">{{ latest.summary.houses }}</dd></div>
              <div><dt class="text-xs text-white/80">{{ $t('plan.tiles.ready') }}</dt><dd class="text-2xl font-bold">{{ latest.summary.ready }}/{{ latest.summary.crews }}</dd></div>
              <div><dt class="text-xs text-white/80">{{ $t('plan.approvedN') }}</dt><dd class="text-2xl font-bold">{{ latest.summary.approved }}</dd></div>
            </dl>
            <div class="mt-6 flex flex-wrap gap-2">
              <RouterLink :to="`/app/operations/${latest.id}?step=${latestStep}`" class="btn-light min-h-10 text-sm">{{ $t('dash.continue', { step: $t(`steps.${latestStep - 1}`) }) }}<Icon name="right" :size="16" /></RouterLink>
              <RouterLink to="/app/operations/new" class="btn-outline-light min-h-10 text-sm"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
            </div>
          </div>
          <Ring v-if="latest.summary?.crews" :value="latest.summary.ready / latest.summary.crews" :text="`${latest.summary.ready}/${latest.summary.crews}`" :caption="$t('plan.hero.ring')" />
          <Ring v-else :value="(STAGES.indexOf(latest.status || 'draft') + 1) / STAGES.length" :text="`${STAGES.indexOf(latest.status || 'draft') + 1}/5`" :caption="$t('dash.stage')" />
        </template>
        <div v-else>
          <h2 class="text-3xl font-bold leading-tight tracking-normal">{{ $t('dash.firstTitle') }} <em class="font-serif text-[1.15em] font-normal">{{ $t('dash.firstEm') }}</em></h2>
          <p class="mt-2 text-white/90">{{ $t('dash.empty') }}</p>
          <div class="mt-6 flex flex-wrap gap-2">
            <RouterLink to="/app/operations/new" class="btn-light min-h-10 text-sm"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
            <RouterLink to="/demo" class="btn-outline-light min-h-10 text-sm">{{ $t('tryDemo') }}</RouterLink>
          </div>
        </div>
      </section>

      <!-- upcoming clean-ups -->
      <section class="glass rise rounded-[2rem] p-5" style="--i: 2" aria-labelledby="h-upcoming">
        <h2 id="h-upcoming" class="font-bold">{{ $t('dash.upcoming') }}</h2>
        <ol class="mt-3 grid grid-cols-7 gap-1 text-center">
          <li v-for="(w, i) in week" :key="w.iso" class="rounded-2xl py-1.5 text-xs" :class="i === 0 ? 'card-accent' : 'bg-surface-solid/70'">
            <span class="block opacity-80">{{ w.w }}</span><span class="block text-base font-bold">{{ w.n }}</span>
            <span class="mx-auto mt-0.5 block size-1.5 rounded-full" :class="w.busy ? (i === 0 ? 'bg-white' : 'bg-accent') : 'bg-transparent'" />
          </li>
        </ol>
        <ul class="mt-4 space-y-2">
          <li v-for="o in upcoming" :key="o.id">
            <RouterLink :to="`/app/operations/${o.id}`" class="flex items-center gap-3 rounded-2xl bg-surface-solid/80 p-3 text-sm shadow-sm hover:bg-surface-solid">
              <span class="w-14 shrink-0 font-bold text-accent-strong">{{ dayLabel(o.summary!.date) }}</span>
              <span class="min-w-0 flex-1 truncate font-semibold">{{ o.name }}</span>
              <Chip :tone="TONE[(o.status || 'draft') as keyof typeof TONE]">{{ $t(`dash.status.${o.status || 'draft'}`) }}</Chip>
            </RouterLink>
          </li>
          <li v-if="!upcoming.length" class="rounded-2xl bg-surface-solid/60 p-3 text-sm text-muted">{{ $t('dash.noUpcoming') }}</li>
        </ul>
      </section>
    </div>

    <div class="mt-5 grid grid-cols-3 gap-3">
      <StatTile :value="ops.length" :label="$t('dash.tiles.ops')" icon="spark" class="rise" style="--i: 3" />
      <StatTile :value="sum('houses')" :label="$t('dash.tiles.houses')" icon="home" class="rise" style="--i: 4" />
      <StatTile :value="sum('approved')" :label="$t('dash.tiles.approved')" icon="check" class="rise" style="--i: 5" />
    </div>

    <h2 class="mb-3 mt-8 text-lg font-bold">{{ $t('dash.title') }}</h2>
    <ul class="grid gap-3">
      <li v-for="(op, i) in ops" :key="op.id" :style="{ '--i': Math.min(i, 8) + 7 }" class="glass lift rise flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <RouterLink :to="`/app/operations/${op.id}`" class="text-lg font-bold hover:underline">{{ op.name }}</RouterLink>
          <p class="text-sm text-muted">{{ op.summary?.date ? dayLabel(op.summary.date) + ' · ' : '' }}{{ $t('dash.updated', { when: when(op.updated), who: op.updated_by }) }}</p>
        </div>
        <div class="flex items-center gap-2">
          <Chip :tone="TONE[(op.status || 'draft') as keyof typeof TONE]">{{ $t(`dash.status.${op.status || 'draft'}`) }}</Chip>
          <RouterLink :to="`/app/operations/${op.id}`" class="btn-ghost min-h-9 px-3 text-sm">{{ $t('dash.open') }}</RouterLink>
          <button class="btn-ghost min-h-9 px-3 text-sm text-bad" :aria-label="`${$t('dash.delete')} ${op.name}`" @click="remove(op)"><Icon name="trash" :size="16" /></button>
        </div>
      </li>
    </ul>
  </section>
</template>
