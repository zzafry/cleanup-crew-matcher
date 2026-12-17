<script setup lang="ts">
// Mission Day team-leader page (/f/:token). Public: the private link is the only key (backend/lambda/org.py field_*).
// One column, big buttons, Bahasa Melayu first, for a phone held with muddy hands.
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import LangToggle from '../components/LangToggle.vue'
import StatusIndicator from '../components/StatusIndicator.vue'
import { api, ApiError, OfflineError } from '../lib/api'
import { roleLabel } from '../lib/briefing'
import { crewTitle } from '../lib/crew'
import { IMAGE_ACCEPT, toJpegBase64 } from '../lib/image'
import { toastError } from '../lib/toast'
import type { HazardCheck, LiveCrew, LiveStatus } from '../lib/types'

const { t, locale } = useI18n()
const token = String(useRoute().params.token || '')
const crew = ref<LiveCrew | null>(null)
const gone = ref(false)
const loadFailed = ref('') // the first load failed (no signal, server error, daily limit): shown on the page with Try again
const busy = ref('')
const note = ref('')
const photo = ref<{ name: string; data: string } | null>(null)
const result = ref<(HazardCheck & { warning?: string }) | null>(null)

const language = computed(() => (locale.value === 'ms' ? 'Malay' : 'English'))
const inside = computed(() => Object.values(crew.value?.people ?? {}).filter((p) => p.in && !p.out).length)
const isIn = (id: string) => { const p = crew.value?.people[id]; return !!p?.in && !p.out }
const kind = (s: LiveStatus) => ({ not_started: 'muted', on_site: 'warn', done: 'ok', need_help: 'bad' } as const)[s]
const time = (sec: number) => new Date(sec * 1000).toLocaleTimeString(locale.value === 'ms' ? 'ms-MY' : 'en-MY', { hour: 'numeric', minute: '2-digit' })

async function call<T>(task: string, body: Record<string, unknown> = {}): Promise<T | null> {
  try {
    return await api<T>(task, { token, ...body }, language.value)
  } catch (e) {
    if (e instanceof ApiError && e.message.startsWith('This link has expired')) gone.value = true // the backend's 404 text (org.LINK_GONE)
    else toastError(e instanceof OfflineError ? t('field.offline') : (e as Error).message)
    return null
  }
}

async function load() {
  busy.value = 'load'
  loadFailed.value = ''
  try {
    crew.value = await api<LiveCrew>('field_get', { token }, language.value)
  } catch (e) {
    if (e instanceof ApiError && e.message.startsWith('This link has expired')) gone.value = true // the backend's 404 text (org.LINK_GONE)
    else loadFailed.value = e instanceof OfflineError ? t('field.offline') : t('field.loadFailed')
  }
  busy.value = ''
}

async function update(body: Record<string, unknown>, label: string) {
  busy.value = label
  const out = await call<LiveCrew>('field_update', body)
  if (out) crew.value = out
  busy.value = ''
}

async function pickPhoto(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    photo.value = { name: file.name, data: await toJpegBase64(file) }
  } catch {
    toastError(t('field.photo'))
  }
}

async function report() {
  busy.value = 'hazard'
  const out = await call<LiveCrew & { check: HazardCheck; warning: string }>('field_hazard', { note: note.value, ...(photo.value ? { photo: photo.value.data } : {}) })
  if (out) {
    crew.value = out
    result.value = { ...out.check, warning: out.warning }
    note.value = ''
    photo.value = null
  }
  busy.value = ''
}

onMounted(async () => {
  let saved = null
  try { saved = localStorage.getItem('ccm-lang') } catch {}
  if (!saved) locale.value = 'ms' // team leaders get Bahasa Melayu first; the toggle switches
  await load()
})
</script>

<template>
  <div class="mx-auto min-h-dvh max-w-lg px-4 pb-16 pt-4">
    <header class="mb-4 flex items-center justify-between gap-3">
      <p class="text-sm font-bold text-muted">{{ $t('brand') }} · {{ $t('field.title') }}</p>
      <LangToggle />
    </header>

    <div v-if="gone" class="usa-alert usa-alert--error" role="alert">
      <p class="usa-alert-title">{{ $t('field.gone') }}</p>
    </div>
    <div v-else-if="loadFailed && !crew" class="usa-alert usa-alert--error" role="alert">
      <p class="usa-alert-title">{{ loadFailed }}</p>
      <button class="btn-primary mt-3 min-h-12 px-5 text-base" :disabled="!!busy" @click="load">
        <Icon name="refresh" :size="18" />{{ busy === 'load' ? $t('field.loading') : $t('field.retry') }}
      </button>
    </div>
    <p v-else-if="!crew" class="flex items-center gap-2 font-semibold" role="status"><span class="loading-bar w-16" />{{ $t('field.loading') }}</p>

    <template v-else>
      <section class="glass mb-4 rounded-2xl p-4">
        <h1 class="text-2xl font-bold leading-tight">{{ crewTitle(crew.snapshot, $t('wa.crew')) }}</h1>
        <p v-if="crew.snapshot.area" class="text-sm text-muted">{{ crew.snapshot.area }}</p>
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
          <StatusIndicator :kind="kind(crew.status)" :label="$t(`field.status.${crew.status}`)" />
          <span class="text-sm text-muted">{{ $t('field.insideCount', { n: inside }) }} · {{ $t('field.updated', { time: time(crew.updated) }) }}</span>
        </div>
      </section>

      <div class="mb-6 grid grid-cols-1 gap-2.5 [&_button:disabled]:opacity-50">
        <button class="btn-primary min-h-14 text-lg" :disabled="!!busy || crew.status === 'on_site'" @click="update({ status: 'on_site' }, 'on_site')">
          <Icon name="pin" :size="20" />{{ $t('field.arrived') }}
        </button>
        <button class="btn-ghost min-h-14 text-lg" :disabled="!!busy" @click="update({ status: 'need_help' }, 'need_help')">
          <Icon name="alert" :size="20" />{{ $t('field.needHelp') }}
        </button>
        <button class="btn-ghost min-h-14 text-lg" :disabled="!!busy || inside > 0 || crew.status === 'done'" @click="update({ status: 'done' }, 'done')">
          <Icon name="check" :size="20" />{{ $t('field.done') }}
        </button>
        <p v-if="inside > 0" class="text-sm text-muted">{{ $t('field.doneHint') }}</p>
      </div>

      <section class="mb-6" aria-labelledby="h-people">
        <h2 id="h-people" class="mb-2 text-lg font-bold">{{ $t('field.people') }}</h2>
        <ul class="glass divide-y divide-[var(--line)] rounded-2xl">
          <li v-for="m in crew.snapshot.members" :key="m.id" class="flex items-center justify-between gap-3 p-3">
            <div class="min-w-0">
              <p class="truncate font-bold">{{ m.name }}</p>
              <p class="text-sm text-muted">{{ m.id }} · {{ roleLabel(m.role, $t) }}</p>
              <StatusIndicator class="mt-1" :kind="isIn(m.id) ? 'warn' : 'muted'" :label="isIn(m.id) ? $t('field.isIn') : $t('field.isOut')" />
            </div>
            <button
              class="min-h-12 min-w-28 shrink-0" :class="isIn(m.id) ? 'btn-ghost' : 'btn-primary'" :disabled="!!busy"
              :aria-label="$t(isIn(m.id) ? 'field.markOut' : 'field.markIn', { name: m.name })"
              @click="update({ person: { id: m.id, state: isIn(m.id) ? 'out' : 'in' } }, m.id)"
            >{{ isIn(m.id) ? $t('field.out') : $t('field.in') }}</button>
          </li>
        </ul>
      </section>

      <section class="mb-6" aria-labelledby="h-hazard">
        <h2 id="h-hazard" class="text-lg font-bold">{{ $t('field.hazard') }}</h2>
        <p class="mb-2 text-sm text-muted">{{ $t('field.hazardLead') }}</p>
        <form class="glass grid gap-3 rounded-2xl p-4" @submit.prevent="report">
          <label class="grid gap-1 text-sm font-semibold">{{ $t('field.note') }}
            <textarea v-model="note" class="field min-h-24 text-base" maxlength="500" required :placeholder="$t('field.notePlaceholder')" />
          </label>
          <label class="btn-ghost cursor-pointer">
            <Icon name="camera" :size="18" />{{ photo ? $t('field.photoChange') : $t('field.photo') }}
            <input type="file" class="sr-only" :accept="IMAGE_ACCEPT" capture="environment" @change="pickPhoto" />
          </label>
          <p v-if="photo" class="truncate text-sm text-muted">{{ photo.name }}</p>
          <button class="btn-primary min-h-12" :disabled="!!busy || !note.trim()">
            <Icon name="send" :size="18" />{{ busy === 'hazard' ? $t('field.checking') : $t('field.send') }}
          </button>
        </form>

        <div v-if="result" class="usa-alert mt-3" :class="{ 'usa-alert--error': result.severity === 'stop_work' }" role="alert">
          <p class="usa-alert-title">{{ $t(`field.${result.severity}`) }}: {{ result.action }}</p>
          <p v-if="result.call">{{ $t('field.call') }}: {{ result.call }}</p>
          <p v-if="result.sop_section" class="sop-citation !ml-0">{{ $t('field.sop', { section: result.sop_section }) }}: “{{ result.sop_quote }}”</p>
          <p v-if="result.floor" class="mt-1">{{ $t('field.floor', { what: $t(`field.cat.${result.floor}`) }) }}</p>
          <p v-if="result.blocked" class="mt-1 font-semibold">{{ $t('field.blocked') }}</p>
          <p v-else-if="result.warning" class="mt-1 font-semibold">{{ result.warning }}</p>
          <p v-else-if="!result.by_ai" class="mt-1">{{ $t('field.aiOff') }}</p>
        </div>
      </section>

      <section v-if="crew.hazards.length" class="mb-6" aria-labelledby="h-reports">
        <h2 id="h-reports" class="mb-2 text-lg font-bold">{{ $t('field.reports') }}</h2>
        <ul class="grid gap-2">
          <li v-for="h in [...crew.hazards].reverse()" :key="h.at + h.note" class="glass rounded-xl p-3 text-sm">
            <StatusIndicator :kind="h.severity === 'stop_work' ? 'bad' : 'warn'" :label="$t(`field.${h.severity}`)" />
            <span class="ml-2 text-muted">{{ time(h.at) }}</span>
            <p class="mt-1">{{ h.note }}</p>
            <p class="mt-1 font-semibold">{{ h.action }}</p>
          </li>
        </ul>
      </section>

      <details class="fold glass rounded-2xl p-4">
        <summary class="cursor-pointer text-lg font-bold">{{ $t('field.house') }}</summary>
        <div class="mt-3 grid gap-3 text-sm">
          <div v-if="crew.snapshot.hazards.length">
            <p class="font-bold">{{ $t('field.knownHazards') }}</p>
            <ul class="list-disc pl-5">
              <li v-for="(h, i) in crew.snapshot.hazards" :key="i">{{ h.seen_or_reported }}<span v-if="h.hand_off_to">: {{ h.hand_off_to }}</span></li>
            </ul>
          </div>
          <div v-if="crew.snapshot.tasks.length">
            <p class="font-bold">{{ $t('field.tasks') }}</p>
            <ul class="list-disc pl-5"><li v-for="(x, i) in crew.snapshot.tasks" :key="i">{{ x }}</li></ul>
          </div>
          <p v-if="crew.snapshot.tools.length"><b>{{ $t('field.tools') }}:</b> {{ crew.snapshot.tools.join(', ') }}</p>
        </div>
      </details>

      <p class="mt-6 text-xs text-muted">{{ $t('field.notice') }}</p>
    </template>
  </div>
</template>
