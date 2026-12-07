<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import StepAsk from '../components/wizard/StepAsk.vue'
import StepAssess from '../components/wizard/StepAssess.vue'
import StepBrief from '../components/wizard/StepBrief.vue'
import StepInputs from '../components/wizard/StepInputs.vue'
import StepPlan from '../components/wizard/StepPlan.vue'
import { piiHidden } from '../lib/api'
import { DEMO_KEY } from '../lib/demoSave'
import SaveDemoCard from '../components/wizard/SaveDemoCard.vue'
import { useOperation } from '../stores/operation'

// M2 wizard. The step lives in the URL (?step=3) so the browser's Back button works.
// Under /app (M4) the operation is saved to the organisation; under /demo nothing is saved.
const op = useOperation()
const { tm, rt } = useI18n()
const stepNames = computed(() => (tm('steps') as Parameters<typeof rt>[0][]).map((s) => rt(s)))
const stepHints = computed(() => (tm('stepHints') as Parameters<typeof rt>[0][]).map((s) => rt(s)))
const route = useRoute()
const router = useRouter()
const step = computed(() => Math.min(5, Math.max(1, Number(route.query.step) || 1)))
const reachable = (n: number) => n === 1 || (n === 2 && Object.keys(op.assessments).length > 0) || (n === 3 && (op.job.status !== 'idle' || !!op.plan)) || (n >= 4 && !!op.plan)
const go = (n: number) => { if (reachable(n)) router.push({ query: { step: n } }); window.scrollTo({ top: 0 }) }

const appMode = computed(() => route.path.startsWith('/app'))
const loadError = ref('')

// M9: demo mode keeps the operation in this browser only, so a refresh does not lose it.
const restored = ref(false)
function restoreDemo() {
  try {
    const saved = localStorage.getItem(DEMO_KEY)
    if (saved) { op.restore(JSON.parse(saved)); restored.value = op.houses.length > 0 }
  } catch { /* storage blocked or old data: start empty */ }
}
let timer = 0
watch(() => [op.houses, op.roster, op.rules, op.settings, op.assessments, op.plan, op.approved, op.briefings, op.sop], () => {
  if (appMode.value) return
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(op.snapshot(true))) } catch {
      // shortcut: over the ~5 MB browser limit the photos are dropped; uploaded photos then need adding again after a refresh
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(op.snapshot(false))) } catch { /* storage blocked */ }
    }
  }, 800)
}, { deep: true })
function startOver() {
  try { localStorage.removeItem(DEMO_KEY) } catch { /* storage blocked */ }
  op.startNew()
  restored.value = false
  router.push({ query: { step: 1 } })
}

onMounted(async () => {
  if (!appMode.value) { if (op.opId) op.startNew(); if (!op.houses.length) restoreDemo(); return }
  try {
    if (route.params.id) {
      if (op.opId !== route.params.id) await op.open(String(route.params.id))
      // no step in the link: approved or finished opens the Team plan; anything else where it was left
      if (!route.query.step) router.replace({ query: { step: { draft: 1, assessed: 2, planned: 3, approved: 3, briefed: 3 }[op.status] } })
    }
    else op.startNew()
  } catch (e) { loadError.value = (e as Error).message }
})
// Save automatically after each milestone: assessed, planned or re-planned, approvals changed, briefings written.
watch(() => [op.status, op.approved.join(), op.briefings.length, op.plan, op.settings.date, op.settings.start, op.settings.end], () => {
  if (appMode.value && op.houses.length && !op.offlineAt) op.save().then(() => {
    if (!route.params.id && op.opId) router.replace({ path: `/app/operations/${op.opId}`, query: route.query })
  })
})
const savedAt = computed(() => (op.saving.at ? new Date(op.saving.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''))

async function assess() {
  router.push({ query: { step: 2 } })
  await op.assessAll()
}
async function plan() {
  router.push({ query: { step: 3 } })
  await op.buildPlan()
}
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader v-if="!appMode" />
  <main class="mx-auto max-w-6xl pb-20" :class="appMode ? '' : 'px-4'">
    <div v-if="appMode" class="glass mb-4 flex flex-wrap items-center gap-3 rounded-3xl p-3">
      <RouterLink to="/app/operations" class="btn-ghost min-h-9 px-3 text-sm"><Icon name="left" :size="16" />{{ $t('op.back') }}</RouterLink>
      <b class="min-w-0 flex-1 truncate">{{ op.opName || $t('op.untitled') }}</b>
      <span class="text-sm" :class="op.saving.status === 'error' ? 'font-semibold text-bad' : 'text-muted'" role="status">
        {{ op.saving.status === 'running' ? $t('op.saving') : op.saving.status === 'error' ? op.saving.error : savedAt ? $t('op.savedAt', { time: savedAt }) : '' }}
      </span>
      <button class="btn-primary min-h-10" :disabled="!op.houses.length || op.saving.status === 'running'" @click="op.save()">{{ $t('op.save') }}</button>
    </div>
    <p v-if="!appMode && op.houses.length" class="mb-3 flex flex-wrap items-center gap-x-2 px-1 text-xs text-muted" role="status">
      {{ restored ? $t('op.restored') : $t('op.demoNote') }}
      <button class="inline-flex min-h-8 items-center gap-1 font-semibold text-accent-strong underline" @click="startOver"><Icon name="refresh" :size="14" />{{ $t('op.startOver') }}</button>
    </p>
    <p v-if="op.offlineAt" class="mb-4 rounded-2xl bg-warn-soft p-3 text-sm font-semibold text-warn" role="status">
      {{ $t('offline.copy', { time: new Date(op.offlineAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }) }}
    </p>
    <p v-if="piiHidden" class="mb-4 flex items-center gap-2 rounded-2xl bg-ok-soft p-3 text-sm font-semibold text-ok" role="status">
      <Icon name="shield" :size="16" />{{ $t('op.piiHidden') }}
    </p>
    <p v-if="loadError" class="glass mb-4 rounded-2xl p-4 font-semibold text-bad" role="alert">{{ loadError }}</p>
    <nav class="sticky top-2 z-10 mb-3" :aria-label="$t('stepsLabel')">
      <!-- phone: where you are, with arrows; computer: every step -->
      <div class="flex items-center gap-2 rounded-full border border-line bg-surface-solid p-1.5 shadow-md sm:hidden">
        <button class="grid size-10 shrink-0 place-items-center rounded-full bg-canvas disabled:opacity-40" :disabled="step === 1" :aria-label="$t('back')" @click="go(step - 1)"><Icon name="left" :size="18" /></button>
        <div class="min-w-0 flex-1 text-center">
          <p class="truncate text-sm font-bold">{{ $t('stepOf', { n: step, total: 5 }) }} · {{ stepNames[step - 1] }}</p>
          <p class="mt-1 flex justify-center gap-1.5" aria-hidden="true">
            <span v-for="i in 5" :key="i" class="h-1.5 rounded-full transition-all" :class="i === step ? 'w-5 bg-accent' : i < step || reachable(i) ? 'w-1.5 bg-ink/50' : 'w-1.5 bg-line'" />
          </p>
        </div>
        <button class="grid size-10 shrink-0 place-items-center rounded-full bg-canvas disabled:opacity-40" :disabled="step === 5 || !reachable(step + 1)" :aria-label="$t('next')" @click="go(step + 1)"><Icon name="right" :size="18" /></button>
      </div>
      <ol class="hidden gap-1 rounded-full border border-line bg-surface-solid p-1.5 shadow-md sm:flex">
        <li v-for="(s, i) in stepNames" :key="i" class="flex-1">
          <button class="flex w-full min-w-max items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors"
                  :class="step === i + 1 ? 'bg-ink text-canvas' : reachable(i + 1) ? 'text-ink hover:bg-surface-solid' : 'cursor-not-allowed text-muted opacity-60'"
                  :aria-current="step === i + 1 ? 'step' : undefined" :aria-disabled="!reachable(i + 1)" @click="go(i + 1)">
            <span class="grid size-6 place-items-center rounded-full text-xs" :class="step === i + 1 ? 'bg-accent text-white' : 'bg-line'">{{ i + 1 }}</span>{{ s }}
          </button>
        </li>
      </ol>
    </nav>
    <p v-if="step > 1" class="mb-5 px-1 text-sm text-muted sm:text-base">{{ stepHints[step - 1] }}</p>
    <div v-else class="mb-3" />

    <Transition name="page" mode="out-in">
      <StepInputs v-if="step === 1" :app-mode="appMode" @assess="assess" />
      <StepAssess v-else-if="step === 2" @plan="plan" />
      <StepPlan v-else-if="step === 3" @next="go(4)" @retry="plan" />
      <StepBrief v-else-if="step === 4" />
      <StepAsk v-else />
    </Transition>
    <SaveDemoCard v-if="!appMode && step === 5 && op.plan" class="mt-14 md:mt-20" />

  </main>
  </div>
</template>
