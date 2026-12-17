<script setup lang="ts">
// Step 4 (Figma "Operation 4 Approve & brief"): approved teams + send panel | WhatsApp preview | message checks.
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toastError } from '../../lib/toast'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'

const op = useOperation()
const { t } = useI18n()
const copied = ref('')
const picked = ref(0)
const brief = computed(() => op.briefings[Math.min(picked.value, op.briefings.length - 1)])
const crewOf = (b: { crew: string; house_id: string }) => op.approvedCrews.find((c) => c.crew === b.crew && c.house_id === b.house_id)
const crew = computed(() => (brief.value ? crewOf(brief.value) : undefined))
const card = computed(() => (brief.value ? op.assessments[brief.value.house_id]?.data : undefined))
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
const starting = ref(false)
const { locale } = useI18n()
const day = computed(() => op.settings.date ? new Date(`${op.settings.date}T00:00:00`).toLocaleDateString(locale.value === 'ms' ? 'ms-MY' : 'en-MY', { weekday: 'short', day: 'numeric', month: 'short' }) : '')

async function copy(key: string, text: string) {
  // the clipboard can be refused by the browser, and does not exist at all on an insecure origin
  try { await navigator.clipboard.writeText(text) } catch { toastError(t('toast.copyFailed')); return }
  copied.value = key
  setTimeout(() => (copied.value = ''), 1500)
}
async function startMission() {
  starting.value = true
  try { await op.startMission() } catch (e) { toastError((e as Error).message) }
  starting.value = false
}
</script>

<template>
  <div class="space-y-6">
    <p v-if="!op.approvedCrews.length" class="glass rounded-[20px] p-5 text-sm text-muted">{{ $t('brief.none') }}</p>

    <div v-else-if="!op.briefings.length" class="glass flex flex-wrap items-center justify-between gap-4 rounded-[20px] p-5">
      <p class="text-[var(--ink-2)]">{{ $t('brief.lead') }}</p>
      <p v-if="op.briefStatus.status === 'error'" class="w-full text-sm font-semibold text-bad" role="alert">{{ op.briefStatus.error }}</p>
      <button class="btn-primary" :disabled="op.briefStatus.status === 'running'" @click="op.writeBriefings()">
        {{ op.briefStatus.status === 'running' ? $t('chat.thinking') : $t('brief.write', { n: op.approvedCrews.length }) }}
      </button>
    </div>

    <div v-else-if="brief" class="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)_17rem] [&>*]:min-w-0">
      <!-- Approved teams and the send panel -->
      <div class="grid gap-4">
        <button v-for="(b, i) in op.briefings" :key="b.crew + b.house_id" type="button" class="rounded-[18px] border p-4 text-left transition-colors"
                :class="i === picked ? 'border-accent bg-accent-soft' : 'glass hover:border-line-strong'" :aria-pressed="i === picked" @click="picked = i">
          <span class="eyebrow !text-accent-strong">{{ $t('brief.approvedTeam') }}</span>
          <span class="mt-1 block text-lg font-medium text-ink" style="font-family: var(--font-display)">{{ op.crewTitle(b) }}</span>
          <span class="block text-sm text-muted">{{ day }} · {{ op.settings.start }}–{{ op.settings.end }}</span>
          <span v-if="crewOf(b)" class="mt-3 flex items-center justify-between gap-2">
            <span class="flex -space-x-1.5">
              <span v-for="m in crewOf(b)!.members.slice(0, 5)" :key="m.id" class="grid size-7 place-items-center rounded-full border-2 border-surface bg-accent-soft text-[0.6rem] font-bold text-accent-strong" aria-hidden="true">{{ initials(m.name) }}</span>
            </span>
            <span class="text-xs font-bold text-accent-strong">{{ $t('plan.nPeople', { n: crewOf(b)!.members.length }) }} · {{ $t('plan.ready') }}</span>
          </span>
        </button>

        <p class="glass flex items-start gap-2 rounded-[18px] p-4 text-sm text-[var(--ink-2)]"><Icon name="chat" :size="16" class="mt-0.5 shrink-0" />{{ $t('brief.waHint') }}</p>

        <section class="glass grid gap-2.5 rounded-[18px] p-4" aria-labelledby="h-send">
          <h3 id="h-send" class="flex items-center gap-2 font-semibold text-ink"><Icon name="send" :size="16" class="text-accent-strong" />{{ $t('brief.sendTitle') }}</h3>
          <a class="btn-primary" :href="`https://wa.me/?text=${encodeURIComponent(brief.message)}`" target="_blank" rel="noopener"><Icon name="send" :size="16" />{{ $t('brief.wa') }}</a>
          <button class="btn-ghost" @click="copy(brief.crew + brief.house_id, brief.message)"><Icon name="copy" :size="16" />{{ copied === brief.crew + brief.house_id ? $t('copied') : $t('copy') }}</button>
          <RouterLink :to="{ query: { step: 5 } }" class="btn inline-flex bg-accent-soft text-accent-strong hover:brightness-95"><Icon name="spark" :size="16" />{{ $t('brief.toAsk') }}</RouterLink>
        </section>

        <section class="glass rounded-[18px] p-4" aria-labelledby="h-mission">
          <h3 id="h-mission" class="font-semibold text-ink">{{ $t('mission.title') }}</h3>
          <template v-if="op.opId">
            <p class="mt-1 text-sm text-[var(--ink-2)]">{{ op.missionStarted ? $t('brief.missionDone') : $t('mission.lead') }}</p>
            <button v-if="!op.missionStarted" class="btn-primary mt-3 w-full" :disabled="starting" @click="startMission">{{ starting ? $t('mission.starting') : $t('mission.start') }}</button>
            <RouterLink v-else :to="`/app/operations/${op.opId}/mission`" class="btn-primary mt-3 w-full">{{ $t('brief.missionOpen') }}</RouterLink>
          </template>
          <p v-else class="mt-1 text-sm text-muted">{{ $t('brief.missionDemo') }}</p>
        </section>
      </div>

      <!-- WhatsApp preview -->
      <div class="overflow-hidden rounded-[24px] border border-line bg-accent-soft/50 p-3 sm:p-8">
        <article class="wa-phone mx-auto max-w-[24rem] rounded-[28px] shadow-lg">
          <div class="wa-phone-head">
            <div>
              <strong class="block text-sm" style="font-family: var(--font-display)">{{ op.crewTitle(brief) }}</strong>
              <span class="text-xs opacity-85">{{ $t('brief.preview') }}</span>
            </div>
            <span class="text-xs opacity-90">WhatsApp</span>
          </div>
          <div class="wa-chat-body">
            <div class="wa-bubble"><pre class="whitespace-pre-wrap font-sans text-sm leading-relaxed [overflow-wrap:anywhere]">{{ brief.message }}</pre></div>
          </div>
        </article>
      </div>

      <!-- Checks and summary, counted from the briefing and the plan -->
      <div class="grid gap-4">
        <section class="glass rounded-[18px] p-4" aria-labelledby="h-mchecks">
          <h3 id="h-mchecks" class="mb-2 flex items-center gap-2 font-semibold text-ink"><Icon name="shield" :size="16" class="text-accent-strong" />{{ $t('brief.checks') }}</h3>
          <ul class="divide-y divide-line text-sm">
            <li class="flex items-center gap-2 py-2"><Icon name="check" :size="14" class="text-accent-strong" /><span class="flex-1">{{ $t('brief.chkMembers') }}</span><b class="text-accent-strong">{{ crew?.members.length ?? 0 }}</b></li>
            <li class="flex items-center gap-2 py-2"><Icon name="check" :size="14" class="text-accent-strong" /><span class="flex-1">{{ $t('brief.chkTasks') }}</span><b class="text-accent-strong">{{ Math.min(5, card?.tasks.length ?? 0) }}</b></li>
            <li class="flex items-center gap-2 py-2"><Icon name="check" :size="14" class="text-accent-strong" /><span class="flex-1">{{ $t('brief.chkSop') }}</span><b class="text-accent-strong">{{ card?.hazards.filter((z) => z.sop_section).length ?? 0 }}</b></li>
            <li class="flex items-center gap-2 py-2"><Icon name="check" :size="14" class="text-accent-strong" /><span class="flex-1">{{ $t('plan.transport') }}</span><b class="truncate text-accent-strong">{{ crew?.transport || $t('plan.none') }}</b></li>
          </ul>
        </section>
        <section class="glass rounded-[18px] p-4" aria-labelledby="h-glance-b">
          <h3 id="h-glance-b" class="mb-2 flex items-center gap-2 font-semibold text-ink"><Icon name="file" :size="16" class="text-accent-strong" />{{ $t('brief.glance') }}</h3>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3"><dt class="text-muted">{{ $t('wa.house') }}</dt><dd class="font-semibold text-ink">{{ brief.house_id }}<span v-if="card"> · {{ $t(`assess.priority.${card.priority}`) }}</span></dd></div>
            <div class="flex justify-between gap-3"><dt class="text-muted">{{ $t('wa.crew') }}</dt><dd class="font-semibold text-ink">{{ $t('plan.nPeople', { n: crew?.members.length ?? 0 }) }}</dd></div>
            <div class="flex justify-between gap-3"><dt class="text-muted">{{ $t('assess.handOff') }}</dt><dd class="font-semibold text-ink">{{ card?.hazards.filter((z) => z.hand_off_to).length ?? 0 }}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  </div>
</template>
