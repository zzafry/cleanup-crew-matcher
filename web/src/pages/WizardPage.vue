<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import StepAsk from '../components/wizard/StepAsk.vue'
import StepAssess from '../components/wizard/StepAssess.vue'
import StepBrief from '../components/wizard/StepBrief.vue'
import StepInputs from '../components/wizard/StepInputs.vue'
import StepPlan from '../components/wizard/StepPlan.vue'
import { useOperation } from '../stores/operation'

// M2 wizard. The step lives in the URL (?step=3) so the browser's Back button works.
const op = useOperation()
const { tm, rt } = useI18n()
const stepNames = computed(() => (tm('steps') as Parameters<typeof rt>[0][]).map((s) => rt(s)))
const route = useRoute()
const router = useRouter()
const step = computed(() => Math.min(5, Math.max(1, Number(route.query.step) || 1)))
const reachable = (n: number) => n === 1 || (n === 2 && Object.keys(op.assessments).length > 0) || (n === 3 && (op.job.status !== 'idle' || !!op.plan)) || (n >= 4 && !!op.plan)
const go = (n: number) => { if (reachable(n)) router.push({ query: { step: n } }); window.scrollTo({ top: 0 }) }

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
  <SiteHeader />
  <main class="mx-auto max-w-6xl px-4 pb-20">
    <nav class="sticky top-2 z-10 mb-6" aria-label="Steps">
      <ol class="flex gap-1 overflow-x-auto rounded-full border border-line bg-surface-solid p-1.5 shadow-md">
        <li v-for="(s, i) in stepNames" :key="i" class="flex-1">
          <button class="flex w-full min-w-max items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors"
                  :class="step === i + 1 ? 'bg-ink text-canvas' : reachable(i + 1) ? 'text-ink hover:bg-surface-solid' : 'cursor-not-allowed text-muted opacity-60'"
                  :aria-current="step === i + 1 ? 'step' : undefined" :aria-disabled="!reachable(i + 1)" @click="go(i + 1)">
            <span class="grid size-6 place-items-center rounded-full text-xs" :class="step === i + 1 ? 'bg-accent text-white' : 'bg-line'">{{ i + 1 }}</span>{{ s }}
          </button>
        </li>
      </ol>
    </nav>

    <StepInputs v-if="step === 1" @assess="assess" />
    <StepAssess v-else-if="step === 2" @plan="plan" />
    <StepPlan v-else-if="step === 3" @next="go(4)" @retry="plan" />
    <StepBrief v-else-if="step === 4" />
    <StepAsk v-else />

    <div class="mt-8 flex justify-between">
      <button v-if="step > 1" class="btn-ghost" @click="go(step - 1)"><Icon name="left" />{{ $t('back') }}</button><span v-else />
      <button v-if="step < 5" class="btn-ghost" :disabled="!reachable(step + 1)" @click="go(step + 1)">{{ $t('next') }}<Icon name="right" /></button>
    </div>
  </main>
</template>
