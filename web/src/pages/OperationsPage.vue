<script setup lang="ts">
// Every operation of the organisation (Figma "Coordinator redesign - Operations"): filter chips, the newest one
// featured with its houses, the rest as cards, and a card to plan a new clean-up.
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '../components/Icon.vue'
import { orgApi, type SavedSummary } from '../lib/org'
import { toastError } from '../lib/toast'

const { t, d } = useI18n()
const ops = ref<SavedSummary[]>([])
const error = ref('')
const loaded = ref(false)
const filter = ref<'all' | 'open' | 'draft' | 'briefed'>('all')
async function load() {
  try { ops.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'op' })).items; error.value = '' } catch (e) { error.value = (e as Error).message; toastError(error.value) }
  loaded.value = true
}
onMounted(load)
async function remove(op: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: op.name }))) return
  error.value = ''
  try { await orgApi('delete', { kind: 'op', id: op.id }) } catch (e) { error.value = (e as Error).message; toastError(error.value); return }
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
const day = (iso: string) => d(new Date(`${iso}T00:00:00`), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } as never)
const status = (o: SavedSummary) => o.status || 'draft'
const match = (o: SavedSummary, f: typeof filter.value) =>
  f === 'all' || (f === 'draft' ? status(o) === 'draft' : f === 'briefed' ? status(o) === 'briefed' : !['draft', 'briefed'].includes(status(o)))
const counts = computed(() => Object.fromEntries((['all', 'open', 'draft', 'briefed'] as const).map((f) => [f, ops.value.filter((o) => match(o, f)).length])))
const shown = computed(() => ops.value.filter((o) => match(o, filter.value)))
const featured = computed(() => shown.value[0])
const rest = computed(() => shown.value.slice(1))
const STEP_OF = { draft: 1, assessed: 2, planned: 3, approved: 4, briefed: 4 } as const
const stepOf = (o: SavedSummary) => STEP_OF[status(o) as keyof typeof STEP_OF] ?? 1
const ring = (ready = 0, total = 0) => ({ background: `conic-gradient(var(--accent) ${total ? (360 * ready) / total : 0}deg, var(--accent-soft) 0)` })
// The featured card lists its houses from the saved plan (one extra read)
const plan = ref<{ crews: { crew: string; house_id: string; status: string }[] } | null>(null)
watch(featured, async (o) => {
  plan.value = null
  if (!o) return
  try { plan.value = (await orgApi<{ data: { plan?: typeof plan.value } }>('get', { kind: 'op', id: o.id })).data.plan ?? null } catch { /* the card still shows the summary */ }
})
</script>

<template>
  <section class="mx-auto max-w-6xl">
    <header class="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title !text-[clamp(1.9rem,3vw,2.4rem)]">{{ $t('ops.title') }}</h1>
        <p class="mt-2 text-sm text-[var(--ink-2)]">{{ $t('ops.lead') }}</p>
      </div>
      <RouterLink to="/app/operations/new" class="btn-primary"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
    </header>
    <p v-if="error" class="mb-4 font-semibold text-bad" role="alert">{{ error }}</p>

    <div v-if="ops.length" class="mb-5 flex flex-wrap gap-2" role="group" :aria-label="$t('ops.filter')">
      <button v-for="f in (['all', 'open', 'draft', 'briefed'] as const)" :key="f" type="button"
              class="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold"
              :class="filter === f ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink hover:border-line-strong'"
              :aria-pressed="filter === f" @click="filter = f">
        {{ $t(`ops.f.${f}`) }} <span class="tabular-nums opacity-80">{{ counts[f] }}</span>
      </button>
    </div>

    <div v-if="loaded && !ops.length && !error" class="glass rounded-[20px] p-8 text-center">
      <p class="font-semibold">{{ $t('ops.empty') }}</p>
      <RouterLink to="/app/operations/new" class="btn-primary mt-4"><Icon name="plus" :size="16" />{{ $t('dash.newOp') }}</RouterLink>
    </div>

    <!-- Featured: the newest operation in this filter -->
    <article v-if="featured" class="mb-5 grid gap-6 rounded-[24px] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] bg-gradient-to-br from-[var(--accent-soft)] to-[var(--surface)] p-6 md:grid-cols-[minmax(0,1fr)_17rem] md:p-7">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-strong">{{ $t(`dash.status.${status(featured)}`) }}</span>
          <span v-if="featured.summary?.date" class="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink">{{ day(featured.summary.date) }}</span>
        </div>
        <h2 class="page-title mt-3"><RouterLink :to="`/app/operations/${featured.id}`" class="hover:underline">{{ featured.name }}</RouterLink></h2>
        <p class="mt-2 text-sm text-[var(--ink-2)]">{{ $t('ops.houses', { n: featured.summary?.houses ?? 0 }) }} · {{ $t('dash.updated', { when: when(featured.updated), who: featured.updated_by }) }}</p>
        <ol class="mt-5 flex max-w-md items-center gap-2" :aria-label="$t('stepsLabel')">
          <template v-for="n in 5" :key="n">
            <li class="grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold"
                :class="n === stepOf(featured) ? 'border-accent bg-accent text-on-accent' : n < stepOf(featured) ? 'border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-surface text-accent-strong' : 'border-line bg-surface text-muted'">
              <Icon v-if="n < stepOf(featured)" name="check" :size="12" /><template v-else>{{ n }}</template>
            </li>
            <li v-if="n < 5" class="h-px flex-1 bg-[color-mix(in_srgb,var(--accent)_25%,transparent)]" aria-hidden="true" />
          </template>
        </ol>
        <div class="mt-5 flex flex-wrap gap-3">
          <RouterLink :to="`/app/operations/${featured.id}?step=${stepOf(featured)}`" class="btn-primary">{{ $t('dash.continue', { step: $t(`steps.${stepOf(featured) - 1}`) }) }}<Icon name="right" :size="16" /></RouterLink>
          <RouterLink v-if="['approved', 'briefed'].includes(status(featured))" :to="`/app/operations/${featured.id}?step=4`" class="btn-ghost">{{ $t('steps.3') }}</RouterLink>
          <button class="btn-ghost text-bad" :aria-label="`${$t('dash.delete')} ${featured.name}`" @click="remove(featured)"><Icon name="trash" :size="16" /></button>
        </div>
      </div>
      <div class="border-t border-[color-mix(in_srgb,var(--accent)_20%,transparent)] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
        <div class="flex items-center gap-4">
          <span class="grid size-20 shrink-0 place-items-center rounded-full" :style="ring(featured.summary?.ready, featured.summary?.crews)">
            <span class="grid size-15 place-items-center rounded-full bg-surface text-center text-lg font-bold leading-tight text-accent-strong">{{ featured.summary?.ready ?? 0 }}/{{ featured.summary?.crews ?? 0 }}</span>
          </span>
          <span class="text-sm font-semibold text-ink">{{ $t('plan.tiles.ready') }}</span>
        </div>
        <ul v-if="plan?.crews.length" class="mt-4 grid gap-2 text-sm">
          <li v-for="c in plan.crews" :key="c.crew + c.house_id" class="flex items-center justify-between gap-2">
            <span class="flex items-center gap-2"><span class="size-2 rounded-full" :class="c.status === 'ready' ? 'bg-accent' : 'border border-accent'" aria-hidden="true" />{{ $t('wa.house') }} {{ c.house_id }}</span>
            <span class="rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold uppercase" :class="c.status === 'ready' ? 'bg-accent text-on-accent' : 'border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] text-accent-strong'">{{ c.status === 'ready' ? $t('plan.ready') : $t('dash.gap') }}</span>
          </li>
        </ul>
      </div>
    </article>

    <!-- The rest, then a card to start a new one -->
    <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <li v-for="op in rest" :key="op.id" class="glass flex flex-col rounded-[20px] p-5">
        <div class="flex items-center justify-between gap-2">
          <span class="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-ink">{{ $t(`dash.status.${status(op)}`) }}</span>
          <button class="grid size-9 place-items-center rounded-md text-bad hover:bg-bad-soft" :aria-label="`${$t('dash.delete')} ${op.name}`" @click="remove(op)"><Icon name="trash" :size="15" /></button>
        </div>
        <RouterLink :to="`/app/operations/${op.id}`" class="mt-3 text-lg font-medium text-ink hover:underline" style="font-family: var(--font-display)">{{ op.name }}</RouterLink>
        <p class="mt-1 text-sm text-muted">{{ op.summary?.date ? day(op.summary.date) + ' · ' : '' }}{{ $t('ops.houses', { n: op.summary?.houses ?? 0 }) }}</p>
        <div class="mt-auto flex items-center gap-3 border-t border-line pt-4 text-xs text-muted">
          <span class="grid size-10 shrink-0 place-items-center rounded-full" :style="ring(op.summary?.ready, op.summary?.crews)">
            <span class="grid size-7 place-items-center rounded-full bg-surface text-[0.6rem] font-bold text-accent-strong">{{ op.summary?.ready ?? 0 }}/{{ op.summary?.crews ?? 0 }}</span>
          </span>
          <span>{{ $t('dash.updated', { when: when(op.updated), who: op.updated_by }) }}</span>
        </div>
      </li>
      <li v-if="ops.length" class="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[color-mix(in_srgb,var(--accent)_40%,transparent)] bg-accent-soft/50 p-6 text-center">
        <RouterLink to="/app/operations/new" class="grid size-12 place-items-center rounded-full bg-accent text-on-accent" :aria-label="$t('dash.newOp')"><Icon name="plus" :size="20" /></RouterLink>
        <p class="mt-3 text-lg font-medium text-accent-strong" style="font-family: var(--font-display)">{{ $t('dash.newOp') }}</p>
        <RouterLink to="/app/operations/new" class="btn mt-3 bg-surface text-accent-strong">{{ $t('dash.newOp') }}</RouterLink>
      </li>
    </ul>
  </section>
</template>
