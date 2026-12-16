<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import StatusIndicator from '../StatusIndicator.vue'
import CrewCard from './CrewCard.vue'
import PrintPlan from './PrintPlan.vue'

const emit = defineEmits<{ next: []; retry: [] }>()
const op = useOperation()
const { t } = useI18n()
const MAX_REPLAN = 500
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
  const text = instruction.value.trim()
  if (!text) { replanError.value = t('plan.replan.emptyError'); return }
  if (text.length > MAX_REPLAN) { replanError.value = t('plan.replan.tooLongError'); return }
  window.scrollTo({ top: 0, behavior: 'smooth' })
  try {
    await op.replan(text)
    instruction.value = ''
  } catch (e) {
    replanError.value = (e as Error).message
  }
}
const stageIndex = computed(() => Math.max(0, STAGES.value.indexOf(op.job.stage === 'plan' && op.job.replan ? 'replan' : op.job.stage)))
const checks = computed(() => op.plan?.volunteer_checks ?? [])
const blocked = computed(() => new Set(checks.value.filter((v) => !v.can_be_assigned).map((v) => v.id)))
const crews = computed(() => op.plan?.crews ?? [])
const ready = computed(() => crews.value.filter((c) => c.status === 'ready').length)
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
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-2xl font-bold tracking-tight text-ink md:text-3xl">
            {{ $t('plan.hero.a', { ready, total: crews.length }) }} {{ $t('plan.hero.em') }}
          </h2>
          <p class="mt-1 text-sm text-muted">{{ $t('plan.by', { model: op.plan.model }) }}</p>
        </div>
        <button class="btn-ghost text-sm" @click="print">{{ $t('plan.print') }}</button>
      </div>

      <div class="grid grid-cols-2 gap-4 border-y border-line py-5 sm:grid-cols-4">
        <div>
          <strong class="block text-3xl font-bold tabular-nums text-ink" style="font-family: var(--font-display)">{{ ready }}</strong>
          <span class="text-sm text-muted">{{ $t('plan.tiles.ready') }}</span>
        </div>
        <div>
          <strong class="block text-3xl font-bold tabular-nums text-ink" style="font-family: var(--font-display)">{{ crews.length - ready }}</strong>
          <span class="text-sm text-muted">{{ $t('plan.tiles.notReady') }}</span>
        </div>
        <div>
          <strong class="block text-3xl font-bold tabular-nums text-ink" style="font-family: var(--font-display)">{{ op.houses.length }}</strong>
          <span class="text-sm text-muted">{{ $t('plan.tiles.houses') }}</span>
        </div>
        <div>
          <strong class="block text-3xl font-bold tabular-nums text-ink" style="font-family: var(--font-display)">{{ op.approved.length }}</strong>
          <span class="text-sm text-muted">{{ $t('plan.approvedN') }}</span>
        </div>
      </div>

      <div v-if="op.plan.fallback_reason" class="usa-alert">{{ $t('plan.fallback', { reason: op.plan.fallback_reason }) }}</div>
      <div v-if="op.plan.possible_duplicates.length" class="usa-alert" role="status">
        <p class="font-semibold">{{ $t('plan.duplicates', { list: op.plan.possible_duplicates.map((d) => d.join(' / ')).join(', ') }) }}</p>
      </div>
      <div v-if="op.plan.replan" class="rounded-md border-l-4 border-l-[var(--accent)] bg-accent-soft p-3.5 text-sm" role="status">
        <b>{{ $t('plan.replan.done', { n: op.plan.crews.filter((c) => c.changed).length }) }}</b> “{{ op.plan.replan.instruction }}”
        <span v-if="op.plan.replan.summary" class="block text-muted">{{ op.plan.replan.summary }}</span>
      </div>

      <div class="grid gap-5 md:grid-cols-2">
        <CrewCard
          v-for="(c, i) in op.plan.crews"
          :key="op.crewKey(c)"
          class="rise"
          :style="{ '--i': Math.min(i, 9) }"
          :crew="c"
          :blocked="blocked"
          :approved="op.approved.includes(op.crewKey(c))"
          @approve="op.toggleApprove(op.crewKey(c), $event)"
        />
      </div>

      <section v-if="op.plan.gaps.length" class="rounded-lg border border-line bg-surface p-5">
        <h3 class="font-bold">{{ $t('plan.gaps') }}</h3>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--ink-2)]">
          <li v-for="(g, i) in op.plan.gaps" :key="i"><b class="text-ink">{{ g.house_id }}:</b> {{ g.what_is_needed }}</li>
        </ul>
      </section>

      <section class="border-t border-line pt-6">
        <h3 class="text-lg font-bold">{{ $t('plan.replanOpen') }}</h3>
        <p class="mt-1 text-sm text-muted">{{ $t('plan.replan.hint') }}</p>
        <form class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="replan">
          <label class="flex-1">
            <span class="sr-only">{{ $t('plan.replan.title') }}</span>
            <input
              v-model="instruction"
              :placeholder="$t('plan.replan.placeholder')"
              class="min-h-11 w-full rounded-md border-[1.5px] border-[var(--line-strong)] bg-surface px-3.5 text-ink"
            />
          </label>
          <button class="btn-primary">{{ $t('plan.replan.go') }}</button>
        </form>
        <p v-if="replanError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ replanError }}</p>
      </section>

      <details class="fold border-t border-line pt-2">
        <summary class="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-bold text-accent-strong">
          <span>{{ $t('plan.volunteers', { n: checks.length }) }}</span>
          <span class="fold-toggle shrink-0" aria-hidden="true"><span class="when-closed">{{ $t('plan.view') }}</span><span class="when-open">{{ $t('inputs.hide') }}</span></span>
        </summary>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr class="border-b-2 border-ink text-xs font-semibold text-muted">
                <th class="py-2 pr-3">{{ $t('plan.colId') }}</th>
                <th class="pr-3">{{ $t('plan.colName') }}</th>
                <th class="pr-3">{{ $t('plan.colStatus') }}</th>
                <th class="pr-3">{{ $t('plan.colRoles') }}</th>
                <th>{{ $t('plan.colWhy') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="v in checks" :key="v.id" class="align-top">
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

      <div class="action-bar sm:justify-end">
        <button class="btn-ghost min-h-11 px-4" :aria-label="$t('plan.print')" @click="print">{{ $t('plan.print') }}</button>
        <span class="relative flex min-w-0 flex-1 sm:flex-none">
          <Transition name="pop">
            <span v-if="needApproval" role="alert" class="absolute bottom-full right-0 mb-3 w-max max-w-[min(18rem,80vw)] rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-canvas shadow-lg">
              {{ $t('plan.approveFirst') }}
            </span>
          </Transition>
          <button class="btn-primary w-full px-7 text-base" :class="{ 'opacity-70': !op.approvedCrews.length }" @click="toBrief">{{ $t('plan.toBrief', { n: op.approvedCrews.length }) }}</button>
        </span>
      </div>
      <PrintPlan />
    </template>
  </div>
</template>
