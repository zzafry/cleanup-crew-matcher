<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOperation } from '../../stores/operation'
import Chip from '../Chip.vue'
import Icon from '../Icon.vue'
import Ring from '../Ring.vue'
import StatTile from '../StatTile.vue'
import CrewCard from './CrewCard.vue'
import PrintPlan from './PrintPlan.vue'

const emit = defineEmits<{ next: []; retry: [] }>()
const op = useOperation()
// a re-plan reuses the roster checks, so it has two steps; "queued" already shows the first step working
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
  window.scrollTo({ top: 0, behavior: 'smooth' }) // the progress card is at the top of the step
  try {
    await op.replan(instruction.value.trim())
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
const hazards = computed(() => op.assessedList.reduce((n, a) => n + a.hazards.length, 0))
const tiles = computed(() => [
  { v: op.houses.length, l: 'houses', icon: 'home' },
  { v: checks.value.filter((v) => !v.can_be_assigned && !v.needs_question).length, l: 'held', tone: 'warn' as const, icon: 'users' },
  { v: checks.value.filter((v) => v.needs_question).length, l: 'ask', tone: 'accent' as const, icon: 'chat' },
  { v: hazards.value, l: 'hazards', icon: 'alert', highlight: true },
])
</script>

<template>
  <div class="space-y-5">
    <section v-if="op.job.status === 'running'" class="glass rounded-3xl p-6" aria-busy="true">
      <p v-if="op.job.replan" class="mb-4 rounded-2xl bg-accent-soft px-4 py-2.5 text-sm"><b>{{ $t('plan.replanning') }}</b> “{{ op.job.replan }}”</p>
      <div class="loading-bar mb-5" aria-hidden="true" />
      <ol class="space-y-3">
        <li v-for="(s, i) in STAGES" :key="s" class="flex items-center gap-3">
          <span class="grid size-8 place-items-center rounded-full text-sm font-bold"
                :class="i < stageIndex ? 'bg-ok text-canvas' : i === stageIndex ? 'animate-pulse bg-accent text-white' : 'bg-line text-muted'">
            <Icon v-if="i < stageIndex" name="check" :size="16" /><template v-else>{{ i + 1 }}</template>
          </span>
          <span :class="i <= stageIndex ? 'font-semibold' : 'text-muted'">{{ $t(`plan.stages.${s}`) }}</span>
        </li>
      </ol>
      <p class="mt-4 text-sm text-muted" role="status" aria-live="polite">{{ $t(`plan.stages.${STAGES[stageIndex]}`) }} · {{ $t(op.job.replan ? 'plan.replanHint' : 'plan.stageHint') }}</p>
    </section>

    <section v-else-if="op.job.status === 'error'" class="glass rounded-3xl p-6">
      <p class="font-semibold text-bad">{{ op.job.error }}</p>
      <button class="btn-ghost mt-3" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
    </section>

    <template v-else-if="op.plan">
      <section class="card-accent rise flex flex-col gap-6 rounded-[2rem] p-6 sm:flex-row sm:items-center md:p-8">
        <div class="min-w-0 flex-1">
          <p class="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold"><Icon name="shield" :size="14" />{{ $t('plan.by', { model: op.plan.model }) }}</p>
          <h2 class="mt-4 text-3xl font-bold leading-tight tracking-tight md:text-4xl">
            {{ $t('plan.hero.a', { ready, total: crews.length }) }} <em class="font-serif text-[1.15em] font-normal">{{ $t('plan.hero.em') }}</em>
          </h2>
          <p class="mt-2 text-white/90">{{ $t('plan.hero.lead', { hazards, s: op.plan.seconds }) }}</p>
          <dl class="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <div><dt class="text-xs text-white/80">{{ $t('plan.tiles.ready') }}</dt><dd class="text-2xl font-bold">{{ ready }}</dd></div>
            <div><dt class="text-xs text-white/80">{{ $t('plan.tiles.notReady') }}</dt><dd class="text-2xl font-bold">{{ crews.length - ready }}</dd></div>
            <div><dt class="text-xs text-white/80">{{ $t('plan.approvedN') }}</dt><dd class="text-2xl font-bold">{{ op.approved.length }}</dd></div>
          </dl>
        </div>
        <Ring :value="crews.length ? ready / crews.length : 0" :text="`${ready}/${crews.length}`" :caption="$t('plan.hero.ring')" />
      </section>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile v-for="(t, i) in tiles" :key="t.l" :value="t.v" :label="$t(`plan.tiles.${t.l}`)" :tone="t.tone" :icon="t.icon" :highlight="t.highlight" class="rise" :style="{ '--i': i + 1 }" />
      </div>
      <p v-if="op.plan.fallback_reason"><Chip tone="warn">{{ $t('plan.fallback', { reason: op.plan.fallback_reason }) }}</Chip></p>
      <div v-if="op.plan.possible_duplicates.length" class="rounded-2xl bg-warn-soft p-4 text-sm font-semibold text-warn">
        <Icon name="alert" :size="16" class="mr-1 inline" />{{ $t('plan.duplicates', { list: op.plan.possible_duplicates.map((d) => d.join(' / ')).join(', ') }) }}
      </div>

      <div v-if="op.plan.replan" class="rounded-2xl bg-accent-soft p-3 text-sm" role="status">
        <b>{{ $t('plan.replan.done', { n: op.plan.crews.filter((c) => c.changed).length }) }}</b> “{{ op.plan.replan.instruction }}”
        <span v-if="op.plan.replan.summary" class="block text-muted">{{ op.plan.replan.summary }}</span>
      </div>

      <div class="grid gap-5 md:grid-cols-2 lg:gap-6">
        <CrewCard v-for="(c, i) in op.plan.crews" :key="op.crewKey(c)" class="rise" :style="{ '--i': Math.min(i, 9) + 5 }" :crew="c" :blocked="blocked"
                  :approved="op.approved.includes(op.crewKey(c))" @approve="op.toggleApprove(op.crewKey(c), $event)" />
      </div>

      <section v-if="op.plan.gaps.length" class="glass rounded-3xl p-5">
        <h3 class="font-bold">{{ $t('plan.gaps') }}</h3>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm"><li v-for="(g, i) in op.plan.gaps" :key="i"><b>{{ g.house_id }}:</b> {{ g.what_is_needed }}</li></ul>
      </section>

      <!-- after looking at the crews: change the plan in one sentence -->
      <details class="glass fold rounded-3xl p-5" :open="!!replanError || undefined">
        <summary class="flex cursor-pointer items-center gap-2 font-bold"><Icon name="refresh" :size="18" />{{ $t('plan.replanOpen') }}</summary>
        <form class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="replan">
          <label class="flex-1">
            <span class="block text-sm text-muted">{{ $t('plan.replan.hint') }}</span>
            <input v-model="instruction" maxlength="500" required :placeholder="$t('plan.replan.placeholder')" :aria-label="$t('plan.replan.title')"
                   class="mt-2 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 text-ink" />
          </label>
          <button class="btn-primary" :disabled="!instruction.trim()"><Icon name="refresh" />{{ $t('plan.replan.go') }}</button>
        </form>
        <p v-if="replanError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ replanError }}</p>
      </details>

      <details class="glass rounded-3xl p-5">
        <summary class="cursor-pointer font-bold">{{ $t('plan.volunteers', { n: checks.length }) }}</summary>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[640px] text-left text-sm">
            <thead class="text-xs uppercase tracking-wide text-muted">
              <tr><th class="py-2 pr-3">{{ $t('plan.colId') }}</th><th class="pr-3">{{ $t('plan.colName') }}</th><th class="pr-3">{{ $t('plan.colStatus') }}</th><th class="pr-3">{{ $t('plan.colRoles') }}</th><th>{{ $t('plan.colWhy') }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="v in checks" :key="v.id" class="border-t border-line align-top">
                <td class="py-2 pr-3 font-bold">{{ v.id }}</td><td class="pr-3">{{ v.name }}</td>
                <td class="pr-3"><Chip :tone="v.can_be_assigned ? 'ok' : v.needs_question ? 'accent' : 'bad'">{{ v.can_be_assigned ? $t('plan.ok') : v.needs_question ? $t('plan.askQ') : $t('plan.blocked') }}</Chip></td>
                <td class="pr-3">{{ v.counts_as.join(', ') || '–' }}</td>
                <td class="py-2 text-muted">{{ v.reasons.join('; ') }}<span v-if="v.needs_question" class="block font-semibold text-ink">“{{ v.needs_question }}”</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <div class="action-bar sm:justify-end">
        <button class="btn-ghost min-h-11 px-4" :aria-label="$t('plan.print')" @click="print"><Icon name="print" /><span class="hidden sm:inline">{{ $t('plan.print') }}</span></button>
        <span class="relative flex min-w-0 flex-1 sm:flex-none">
          <!-- nothing approved yet: say what to do, just above the button -->
          <Transition name="pop">
            <span v-if="needApproval" role="alert" class="absolute bottom-full right-0 mb-3 w-max max-w-[min(18rem,80vw)] rounded-2xl bg-ink px-4 py-2.5 text-sm font-semibold text-canvas shadow-lg">
              {{ $t('plan.approveFirst') }}
              <span class="absolute -bottom-1.5 right-8 size-3 rotate-45 bg-ink" aria-hidden="true" />
            </span>
          </Transition>
          <button class="btn-primary w-full px-7 text-base" :class="{ 'opacity-70': !op.approvedCrews.length }" @click="toBrief"><Icon name="send" />{{ $t('plan.toBrief', { n: op.approvedCrews.length }) }}</button>
        </span>
      </div>
      <PrintPlan />
    </template>
  </div>
</template>
