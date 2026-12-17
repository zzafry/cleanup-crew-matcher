<script setup lang="ts">
import { computed, ref } from 'vue'
import { toastError } from '../../lib/toast'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import StatusIndicator from '../StatusIndicator.vue'
import CrewCard from './CrewCard.vue'
import PrintPlan from './PrintPlan.vue'

const emit = defineEmits<{ next: []; retry: [] }>()
const op = useOperation()
const STAGES = computed(() => (op.job.replan ? ['replan', 'checks'] : ['roster', 'plan', 'checks']))
const instruction = ref('')
const replanError = ref('')
const print = () => window.print()
const needApproval = ref(false)
let hideTimer = 0
function toBrief() {
  if (op.approvedCrews.length) return emit('next')
  needApproval.value = true
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => (needApproval.value = false), 3500)
}
async function replan() {
  replanError.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
  try {
    await op.replan(instruction.value.trim())
    instruction.value = ''
  } catch (e) {
    replanError.value = (e as Error).message
    toastError(replanError.value)
  }
}
const stageIndex = computed(() => Math.max(0, STAGES.value.indexOf(op.job.stage === 'plan' && op.job.replan ? 'replan' : op.job.stage)))
const checks = computed(() => op.plan?.volunteer_checks ?? [])
const blocked = computed(() => new Set(checks.value.filter((v) => !v.can_be_assigned).map((v) => v.id)))
const crews = computed(() => op.plan?.crews ?? [])
const ready = computed(() => crews.value.filter((c) => c.status === 'ready').length)

// One row per crew for the gaps panel, in card order, so the panel and the cards always agree.
// A house keeps its own anchor id even if two crews share it. A ready crew can still carry a listed
// gap (an electrician to call in, say), so the gaps travel with the house, not with the status.
const houseRows = computed(() => crews.value.map((c, i) => {
  const listed = (op.plan?.gaps ?? []).filter((g) => g.house_id === c.house_id).map((g) => g.what_is_needed)
  return {
    anchor: `crew-${i}-${c.house_id.replace(/[^\w-]/g, '')}`,
    title: op.crewTitle(c),
    ready: c.status === 'ready',
    // what blocks the crew counts too, so a not-ready house is never left with an empty row
    items: listed.length || !c.missing ? listed : [c.missing],
  }
}))
const gapCount = computed(() => houseRows.value.reduce((n, r) => n + r.items.length, 0))
const readyUnapproved = computed(() => crews.value.filter((c) => c.status === 'ready' && !op.approved.includes(op.crewKey(c))))
const approveAllReady = () => readyUnapproved.value.forEach((c) => op.toggleApprove(op.crewKey(c), true))
// "Code checks" panel (Figma) shows the team picked in the list; the first one by default
const picked = ref(0)
const pickedCrew = computed(() => crews.value[Math.min(picked.value, crews.value.length - 1)])
const rulesPassed = computed(() => crews.value.reduce((n, c) => n + c.code_checks.filter((x) => x.pass).length, 0))
function approveAndBrief() { approveAllReady(); toBrief() }
</script>

<template>
  <div class="space-y-6">
    <section v-if="op.job.status === 'running'" class="rounded-lg border border-line bg-surface p-6" aria-busy="true">
      <p v-if="op.job.replan" class="mb-4 rounded-md bg-accent-soft px-4 py-2.5 text-sm"><b>{{ $t('plan.replanning') }}</b> “{{ op.job.replan }}”</p>
      <div class="loading-bar mb-5" aria-hidden="true" />
      <ol class="space-y-3">
        <li v-for="(s, i) in STAGES" :key="s" class="flex items-center gap-3">
          <span
            class="grid size-8 place-items-center rounded-md text-sm font-bold"
            :class="i < stageIndex ? 'bg-ok text-canvas' : i === stageIndex ? 'bg-accent text-on-accent' : 'bg-line text-muted'"
          >
            <Icon v-if="i < stageIndex" name="check" :size="16" /><template v-else>{{ i + 1 }}</template>
          </span>
          <span :class="i <= stageIndex ? 'font-semibold' : 'text-muted'">{{ $t(`plan.stages.${s}`) }}</span>
        </li>
      </ol>
      <p class="mt-4 text-sm text-muted" role="status" aria-live="polite">{{ $t(`plan.stages.${STAGES[stageIndex]}`) }} · {{ $t(op.job.replan ? 'plan.replanHint' : 'plan.stageHint') }}</p>
    </section>

    <section v-else-if="op.job.status === 'error'" class="usa-alert usa-alert--error">
      <p class="font-semibold text-bad">{{ op.job.error }}</p>
      <button class="btn-ghost mt-3" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
    </section>

    <template v-else-if="op.plan">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <ul class="flex flex-wrap gap-2 text-sm">
          <li class="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 font-semibold text-on-accent"><Icon name="check" :size="14" />{{ op.approvedCrews.length }} {{ $t('plan.approvedOf', { n: ready }) }}</li>
          <li class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 font-semibold text-ink"><Icon name="alert" :size="14" class="text-accent-strong" />{{ gapCount }} {{ $t('plan.gaps') }}</li>
          <li v-if="op.plan.replan" class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 font-semibold text-ink"><Icon name="refresh" :size="14" class="text-accent-strong" />{{ $t('plan.replan.done', { n: op.plan.crews.filter((c) => c.changed).length }) }}</li>
          <li class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 font-semibold text-ink"><Icon name="shield" :size="14" class="text-accent-strong" />{{ $t('plan.passed', { n: rulesPassed }) }}</li>
        </ul>
        <p class="rounded-full border border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-accent-soft px-4 py-1.5 text-sm font-bold text-accent-strong">{{ $t('plan.hero.a', { ready, total: crews.length }) }} {{ $t('plan.hero.em') }}</p>
      </div>
      <div v-if="op.plan.fallback_reason" class="usa-alert">{{ $t('plan.fallback', { reason: op.plan.fallback_reason }) }}</div>

      <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] [&>*]:min-w-0">
        <div class="grid gap-7">
          <CrewCard
            v-for="(c, i) in op.plan.crews"
            :key="op.crewKey(c)"
            class="rise"
            :style="{ '--i': Math.min(i, 9) }"
            :crew="c"
            :n="i + 1"
            :anchor="houseRows[i].anchor"
            :blocked="blocked"
            :selected="picked === i"
            :approved="op.approved.includes(op.crewKey(c))"
            @select="picked = i"
            @approve="op.toggleApprove(op.crewKey(c), $event)"
          />
        </div>

        <div class="grid gap-5">
          <section class="glass rounded-lg p-5" aria-labelledby="h-replan">
            <div class="flex items-center justify-between gap-2">
              <h3 id="h-replan" class="section-title flex items-center gap-2"><Icon name="spark" :size="17" class="text-accent-strong" />{{ $t('plan.replanOpen') }}</h3>
            </div>
            <p class="mt-1 text-sm text-muted">{{ $t('plan.replan.hint') }}</p>
            <form class="mt-3 space-y-3" @submit.prevent="replan">
              <label class="block">
                <span class="sr-only">{{ $t('plan.replan.title') }}</span>
                <input v-model="instruction" maxlength="500" required :placeholder="$t('plan.replan.placeholder')"
                       class="min-h-12 w-full rounded-md border-[1.5px] border-accent bg-surface px-3.5 text-sm text-ink" />
              </label>
              <button class="btn-primary w-full" :disabled="!instruction.trim()"><Icon name="spark" :size="16" />{{ $t('plan.replan.go') }}</button>
            </form>
            <p v-if="replanError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ replanError }}</p>
            <div v-if="op.plan.replan" class="mt-3 rounded-md border border-line bg-accent-soft p-3 text-sm" role="status">
              <span class="font-semibold text-accent-strong">“{{ op.plan.replan.instruction }}”</span>
              <span v-if="op.plan.replan.summary" class="block text-[var(--ink-2)]">{{ op.plan.replan.summary }}</span>
            </div>
          </section>

          <section v-if="pickedCrew" class="glass rounded-lg p-5" aria-labelledby="h-checks">
            <div class="flex items-center justify-between gap-2">
              <h3 id="h-checks" class="section-title flex items-center gap-2"><Icon name="shield" :size="17" class="text-accent-strong" />{{ $t('plan.checks') }}</h3>
              <span class="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-accent-strong">{{ pickedCrew.house_id }}</span>
            </div>
            <div class="mt-3 flex items-center gap-4">
              <span class="grid size-16 shrink-0 place-items-center rounded-full border-[5px] border-accent text-center text-lg font-bold leading-none text-accent-strong">
                {{ pickedCrew.code_checks.filter((x) => x.pass).length }}/{{ pickedCrew.code_checks.length }}
              </span>
              <p class="text-sm font-semibold text-ink">{{ $t('plan.by', { model: op.plan.model }) }}</p>
            </div>
            <ul class="mt-4 divide-y divide-line text-sm">
              <li v-for="c in pickedCrew.code_checks" :key="c.check" class="flex items-center gap-2 py-2">
                <Icon :name="c.pass ? 'check' : 'alert'" :size="14" :class="c.pass ? 'text-accent-strong' : 'text-bad'" />
                <span class="flex-1 text-ink">{{ $te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : c.check }}</span>
                <span class="text-xs" :class="c.pass ? 'text-muted' : 'font-semibold text-bad'">{{ c.note || (c.pass ? $t('plan.ok') : $t('plan.blocked')) }}</span>
              </li>
            </ul>
          </section>

          <section v-if="gapCount" class="glass rounded-lg p-5" aria-labelledby="h-gaps">
            <h3 id="h-gaps" class="section-title flex items-center gap-2"><Icon name="alert" :size="17" class="text-accent-strong" />{{ $t('plan.gaps') }}</h3>
            <ul class="mt-3 grid gap-2 text-sm">
              <template v-for="r in houseRows" :key="r.anchor">
                <li v-for="(g, j) in r.items" :key="j"><a :href="`#${r.anchor}`" class="font-semibold text-accent-strong underline underline-offset-3" @click.prevent="picked = houseRows.indexOf(r)">{{ r.title }}</a> · <span class="text-[var(--ink-2)]">{{ g }}</span></li>
              </template>
            </ul>
          </section>

          <section class="rounded-lg bg-accent p-5 text-on-accent">
            <p class="text-lg font-medium" style="font-family: var(--font-display)">{{ $t('plan.toBrief', { n: Math.max(op.approvedCrews.length, readyUnapproved.length) }) }}</p>
            <div class="relative mt-3 grid gap-2">
              <Transition name="pop">
                <span v-if="needApproval" role="alert" class="absolute bottom-full left-0 mb-3 w-max max-w-[min(18rem,80vw)] rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-canvas shadow-lg">{{ $t('plan.approveFirst') }}</span>
              </Transition>
              <button class="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface px-4 text-[0.8rem] font-bold uppercase tracking-[0.08em] text-accent-strong hover:brightness-95"
                      @click="readyUnapproved.length && !op.approvedCrews.length ? approveAndBrief() : toBrief()"><Icon name="right" :size="16" />{{ readyUnapproved.length && !op.approvedCrews.length ? $t('plan.approveAll', { n: readyUnapproved.length }) : $t('steps.3') }}</button>
              <button class="inline-flex min-h-11 items-center justify-center rounded-full border border-[color-mix(in_srgb,#fff_60%,transparent)] px-4 text-[0.8rem] font-bold uppercase tracking-[0.08em] hover:bg-white/10" @click="print">{{ $t('plan.print') }}</button>
            </div>
          </section>
        </div>
      </div>

      <!-- Zone 3 — reference and finish, demoted below the decision -->
      <h3 class="border-t-2 border-ink pt-3 text-xs font-bold uppercase tracking-wider text-muted">{{ $t('plan.sections.fix') }}</h3>

      <details class="fold border-t border-line pt-2">
        <summary class="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-bold text-accent-strong">
          <span class="flex min-w-0 flex-wrap items-center gap-2">
            <span>{{ $t('plan.volunteers', { n: checks.length }) }}</span>
            <span v-if="op.plan.possible_duplicates.length" class="rounded bg-warn-soft px-2 py-0.5 text-xs font-bold text-[var(--warn-ink)]">
              {{ $t('plan.dupN', { n: op.plan.possible_duplicates.length }) }}
            </span>
          </span>
          <span class="fold-toggle shrink-0" aria-hidden="true"><span class="when-closed">{{ $t('plan.view') }}</span><span class="when-open">{{ $t('inputs.hide') }}</span></span>
        </summary>
        <div v-if="op.plan.possible_duplicates.length" class="usa-alert mt-3" role="status">
          <p class="font-semibold">{{ $t('plan.duplicates', { list: op.plan.possible_duplicates.map((d) => d.join(' / ')).join(', ') }) }}</p>
        </div>
        <div class="mt-3 overflow-x-auto rounded-lg border border-line bg-surface">
          <table class="w-full min-w-[640px] border-collapse text-left text-sm [&_td:first-child]:pl-4 [&_th:first-child]:pl-4">
            <thead>
              <tr class="border-b border-line bg-[var(--surface-solid)] text-xs font-semibold text-muted">
                <th class="py-3 pr-3">{{ $t('plan.colId') }}</th>
                <th class="pr-3">{{ $t('plan.colName') }}</th>
                <th class="pr-3">{{ $t('plan.colStatus') }}</th>
                <th class="pr-3">{{ $t('plan.colRoles') }}</th>
                <th>{{ $t('plan.colWhy') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="v in checks" :key="v.id" class="align-top even:bg-[color-mix(in_srgb,var(--surface-solid)_45%,var(--surface))]">
                <td class="py-3 pr-3 font-bold tabular-nums">{{ v.id }}</td>
                <td class="py-3 pr-3 font-semibold">{{ v.name }}</td>
                <td class="py-3 pr-3">
                  <StatusIndicator
                    :kind="v.can_be_assigned ? 'ok' : v.needs_question ? 'handoff' : 'bad'"
                    :label="v.can_be_assigned ? $t('plan.ok') : v.needs_question ? $t('plan.askQ') : $t('plan.blocked')"
                  />
                </td>
                <td class="py-3 pr-3 text-[var(--ink-2)]">{{ v.counts_as.join(', ') || '–' }}</td>
                <td class="py-3 text-muted">{{ v.reasons.join('; ') }}<span v-if="v.needs_question" class="block font-semibold text-ink">“{{ v.needs_question }}”</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <PrintPlan />
    </template>
  </div>
</template>
