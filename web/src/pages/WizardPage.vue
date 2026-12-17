<script setup lang="ts">
import Disclaimer from '../components/Disclaimer.vue'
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
import { toastError } from '../lib/toast'
import SaveDemoCard from '../components/wizard/SaveDemoCard.vue'
import { useOperation } from '../stores/operation'

const op = useOperation()
const { t, tm, rt } = useI18n()
const stepNames = computed(() => (tm('steps') as Parameters<typeof rt>[0][]).map((s) => rt(s)))
const stepHints = computed(() => (tm('stepHints') as Parameters<typeof rt>[0][]).map((s) => rt(s)))
const route = useRoute()
const router = useRouter()
const step = computed(() => Math.min(5, Math.max(1, Number(route.query.step) || 1)))
// A step opens only once the one before it is finished: assessed houses, then a plan,
// then at least one approved crew, then written briefings. The same rule as each step's own button.
const reachable = (n: number) => n === 1
  || (n === 2 && Object.keys(op.assessments).length > 0)
  || (n === 3 && (op.job.status !== 'idle' || !!op.plan))
  || (n === 4 && !!op.plan && op.approvedCrews.length > 0)
  || (n === 5 && op.briefings.length > 0)
const highestReachable = computed(() => { let n = 1; while (n < 5 && reachable(n + 1)) n++; return n })
// Save, then back to the Programs list; on a failed save stay here so the error stays visible
async function saveAndClose() {
  await op.save()
  if (op.saving.status !== 'error') router.push('/app/operations')
}
const go = (n: number) => { if (reachable(n)) router.push({ query: { step: n } }); window.scrollTo({ top: 0 }) }
// a step typed straight into the address bar, or one left behind by a reset, falls back to the last finished step
watch([step, highestReachable], ([s, max]) => { if (s > max) router.replace({ query: { ...route.query, step: max } }) }, { immediate: true })

const appMode = computed(() => route.path.startsWith('/app'))
// Figma: the step hint's first sentence is the coral page title, the rest is the line under it
const hint = computed(() => { const h = stepHints.value[step.value - 1] ?? ''; const i = h.indexOf('. '); return i < 0 ? [h, ''] : [h.slice(0, i + 1), h.slice(i + 2)] })
const done = (n: number) => n !== step.value && reachable(n + 1) && n < 5
const loadError = ref('')

const restored = ref(false)
function restoreDemo() {
  try {
    const saved = localStorage.getItem(DEMO_KEY)
    if (saved) { op.restore(JSON.parse(saved)); restored.value = op.houses.length > 0 }
  } catch {}
}
let timer = 0
watch(() => [op.houses, op.roster, op.rules, op.settings, op.assessments, op.plan, op.approved, op.briefings, op.sop], () => {
  if (appMode.value) return
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(op.snapshot(true))) } catch {
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(op.snapshot(false))) } catch { toastError(t('toast.demoNotKept')) }
    }
  }, 800)
}, { deep: true })

function startOver() {
  try { localStorage.removeItem(DEMO_KEY) } catch {}
  op.startNew()
  restored.value = false
  router.push({ query: { step: 1 } })
}

onMounted(async () => {
  if (!appMode.value) { if (op.opId) op.startNew(); if (!op.houses.length) restoreDemo(); return }
  try {
    if (route.params.id) {
      if (op.opId !== route.params.id) await op.open(String(route.params.id))
      if (!route.query.step) router.replace({ query: { step: { draft: 1, assessed: 2, planned: 3, approved: 3, briefed: 3 }[op.status] } })
    }
    else op.startNew()
  } catch (e) { loadError.value = (e as Error).message; toastError(loadError.value) }
})

watch(() => [op.status, op.approved.join(), op.briefings.length, op.plan, op.settings.date, op.settings.start, op.settings.end], () => {
  if (appMode.value && op.houses.length && !op.offlineAt) op.save().then(() => {
    if (!route.params.id && op.opId) router.replace({ path: `/app/operations/${op.opId}`, query: route.query })
  })
})
const savedAt = computed(() => (op.saving.at ? new Date(op.saving.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''))

// the work starts first: it marks the step as under way, so the guard above lets the page move on to it
async function assess() {
  const running = op.assessAll()
  router.push({ query: { step: 2 } })
  await running
}
async function plan() {
  const running = op.buildPlan()
  router.push({ query: { step: 3 } })
  await running
}
</script>

<template>
  <div>
    <SiteHeader v-if="!appMode" wide />
    <main class="mx-auto w-full max-w-[1200px] pb-20 pt-6" :class="appMode ? '' : 'px-4 sm:px-7'">
      <h1 v-if="!appMode" class="sr-only">{{ $t('wizardTitle') }}</h1>
      <div v-if="appMode" class="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <RouterLink to="/app/operations" class="eyebrow inline-flex min-h-10 items-center hover:text-ink">{{ $t('nav.operations') }}</RouterLink>
        <h1 class="order-first min-w-0 basis-full text-2xl font-medium leading-tight tracking-tight text-ink sm:order-none sm:flex-1 sm:basis-auto sm:truncate" style="font-family: var(--font-display)">{{ op.opName || $t('op.untitled') }}</h1>
        <span v-if="op.saving.status !== 'idle' || savedAt" class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold"
              :class="op.saving.status === 'error' ? 'text-bad' : 'text-ink'" role="status">
          <Icon v-if="op.saving.status !== 'error' && op.saving.status !== 'running'" name="check" :size="13" />
          {{ op.saving.status === 'running' ? $t('op.saving') : op.saving.status === 'error' ? op.saving.error : $t('op.savedAt', { time: savedAt }) }}
        </span>
        <button class="btn-ghost min-h-10" :disabled="!op.houses.length || op.saving.status === 'running'" @click="saveAndClose">{{ $t('op.save') }}</button>
      </div>

      <p v-if="!appMode && op.houses.length" class="mb-3 flex flex-wrap items-center gap-x-3 text-xs text-muted" role="status">
        <span>{{ restored ? $t('op.restored') : $t('op.demoNote') }}</span>
        <button class="inline-flex min-h-8 items-center gap-1 font-semibold text-accent-strong underline underline-offset-3" @click="startOver">
          <Icon name="refresh" :size="14" />{{ $t('op.startOver') }}
        </button>
      </p>
      <p v-if="op.offlineAt" class="usa-alert mb-4 text-sm font-semibold" role="status">
        {{ $t('offline.copy', { time: new Date(op.offlineAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }) }}
      </p>
      <p v-if="piiHidden" class="mb-4 flex items-center gap-2 rounded-md border-l-4 border-l-[var(--ok)] bg-ok-soft p-3 text-sm font-semibold text-ok" role="status">
        <Icon name="shield" :size="16" />{{ $t('op.piiHidden') }}
      </p>
      <p v-if="loadError" class="usa-alert usa-alert--error mb-4 font-semibold text-bad" role="alert">{{ loadError }}</p>

      <!-- Step tracker (Figma): done steps ticked, the current one a coral pill, lines between -->
      <nav class="glass mb-7 rounded-lg px-4 py-3 sm:px-6" :aria-label="$t('stepsLabel')">
        <ol class="flex items-center gap-2 sm:gap-3">
          <template v-for="(s, i) in stepNames" :key="i">
            <li class="shrink-0">
              <button
                type="button"
                class="inline-flex min-h-10 items-center gap-2 rounded-full text-sm transition-colors"
                :class="step === i + 1 ? 'bg-accent font-bold text-on-accent sm:px-3' : reachable(i + 1) ? 'font-medium text-ink hover:text-accent-strong' : 'cursor-not-allowed font-medium text-muted/60'"
                :aria-current="step === i + 1 ? 'step' : undefined"
                :aria-disabled="!reachable(i + 1)"
                @click="go(i + 1)"
              >
                <span class="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold"
                      :class="step === i + 1 ? 'bg-surface text-accent-strong' : done(i + 1) ? 'border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] text-accent-strong' : 'border border-line'">
                  <Icon v-if="done(i + 1)" name="check" :size="13" /><template v-else>{{ i + 1 }}</template>
                </span>
                <span :class="step === i + 1 ? 'hidden sm:inline' : 'hidden lg:inline'">{{ i + 1 }}. {{ s }}</span>
              </button>
            </li>
            <li v-if="i < stepNames.length - 1" class="h-px min-w-3 flex-1 bg-line" aria-hidden="true" />
          </template>
        </ol>
        <p class="mt-2 text-sm font-semibold text-ink sm:hidden">{{ $t('stepOf', { n: step, total: 5 }) }} · {{ stepNames[step - 1] }}</p>
      </nav>

      <div class="mb-6">
        <h2 class="page-title">{{ hint[0] }}</h2>
        <p v-if="hint[1]" class="mt-2 max-w-[62ch] text-[var(--ink-2)]">{{ hint[1] }}</p>
      </div>


      <Transition name="page" mode="out-in">
        <StepInputs v-if="step === 1" :app-mode="appMode" @assess="assess" />
        <StepAssess v-else-if="step === 2" @plan="plan" />
        <StepPlan v-else-if="step === 3" @next="go(4)" @retry="plan" />
        <StepBrief v-else-if="step === 4" />
        <StepAsk v-else />
      </Transition>

      <SaveDemoCard v-if="!appMode && step === 5 && op.plan" class="mt-14 md:mt-20" />

      <Disclaimer class="mt-10" />
    </main>
  </div>
</template>
