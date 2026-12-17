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
const go = (n: number) => { if (reachable(n)) router.push({ query: { step: n } }); window.scrollTo({ top: 0 }) }
// a step typed straight into the address bar, or one left behind by a reset, falls back to the last finished step
watch([step, highestReachable], ([s, max]) => { if (s > max) router.replace({ query: { ...route.query, step: max } }) }, { immediate: true })

const appMode = computed(() => route.path.startsWith('/app'))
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
    <main class="w-full pb-20 pt-6" :class="appMode ? '' : 'px-4 sm:px-7'">
      <h1 class="sr-only">{{ appMode ? (op.opName || $t('op.untitled')) : $t('wizardTitle') }}</h1>
      <div v-if="appMode" class="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-3.5">
        <RouterLink to="/app/operations" class="btn-ghost min-h-10 px-3 text-sm"><Icon name="left" :size="16" />{{ $t('op.back') }}</RouterLink>
        <b class="min-w-0 flex-1 truncate">{{ op.opName || $t('op.untitled') }}</b>
        <span class="text-sm" :class="op.saving.status === 'error' ? 'font-semibold text-bad' : 'text-muted'" role="status">
          {{ op.saving.status === 'running' ? $t('op.saving') : op.saving.status === 'error' ? op.saving.error : savedAt ? $t('op.savedAt', { time: savedAt }) : '' }}
        </span>
        <button class="btn-primary min-h-10" :disabled="!op.houses.length || op.saving.status === 'running'" @click="op.save()">{{ $t('op.save') }}</button>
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

      <!-- Clean underline step trail -->
      <nav class="mb-5 border-b border-line pb-2" :aria-label="$t('stepsLabel')">
        <!-- Wraps instead of scrolling: on a phone every step stays visible (no hidden scrollbar) -->
        <ol class="flex flex-wrap gap-x-5 gap-y-1">
          <li v-for="(s, i) in stepNames" :key="i">
            <button
              type="button"
              class="min-h-11 whitespace-nowrap border-0 bg-transparent px-0 text-sm transition-colors"
              :class="step === i + 1
                ? 'font-bold text-ink underline decoration-[var(--accent)] decoration-2 underline-offset-8'
                : reachable(i + 1)
                  ? 'cursor-pointer font-medium text-muted hover:text-ink'
                  : 'cursor-not-allowed text-muted/50'"
              :aria-current="step === i + 1 ? 'step' : undefined"
              :aria-disabled="!reachable(i + 1)"
              @click="go(i + 1)"
            >
              {{ i + 1 }}. {{ s }}
            </button>
          </li>
        </ol>
      </nav>

      <p v-if="step > 1" class="mb-6 text-sm text-[var(--ink-2)] sm:text-base">{{ stepHints[step - 1] }}</p>

      <Transition name="page" mode="out-in">
        <StepInputs v-if="step === 1" :app-mode="appMode" @assess="assess" />
        <StepAssess v-else-if="step === 2" @plan="plan" />
        <StepPlan v-else-if="step === 3" @next="go(4)" @retry="plan" />
        <StepBrief v-else-if="step === 4" />
        <StepAsk v-else />
      </Transition>

      <SaveDemoCard v-if="!appMode && step === 5 && op.plan" class="mt-14 md:mt-20" />

      <aside class="usa-alert mt-10">
        <div class="usa-alert-title">{{ $t('landing.disclaimerTitle') }}</div>
        <p>{{ $t('landing.disclaimer') }}</p>
      </aside>
    </main>
  </div>
</template>
