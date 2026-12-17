<script setup lang="ts">
// Mission Day board (/app/operations/:id/mission): every approved team live, the urgent ones first.
// Team leaders report through their private links (FieldPage); this page polls backend/lambda/org.py mission_board.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import StatusIndicator from '../components/StatusIndicator.vue'
import { crewTitle, fieldUrl } from '../lib/crew'
import { hoursCsv } from '../lib/mission'
import { orgApi } from '../lib/org'
import { toastError } from '../lib/toast'
import type { LiveCrew, LiveStatus, Settings } from '../lib/types'

const POLL_MS = 8000
const SILENT_SEC = 45 * 60

const { t, locale } = useI18n()
const id = String(useRoute().params.id)
const name = ref('')
const settings = ref<Partial<Settings>>({})
const crews = ref<LiveCrew[]>([])
const serverNow = ref(0)
const loaded = ref(false)
const starting = ref(false)
const visible = ref(true)
const copied = ref('')
let timer = 0

const title = (c: LiveCrew) => crewTitle(c.snapshot, t('wa.crew'))
const inside = (c: LiveCrew) => Object.values(c.people).filter((p) => p.in && !p.out).length
const stopWork = (c: LiveCrew) => c.hazards.some((h) => h.severity === 'stop_work')
const silent = (c: LiveCrew) => c.status === 'on_site' && serverNow.value - c.updated > SILENT_SEC
const urgent = (c: LiveCrew) => c.status === 'need_help' || stopWork(c) || silent(c)
const rank = (c: LiveCrew) => (urgent(c) ? 0 : ({ on_site: 1, not_started: 2, need_help: 0, done: 3 } as const)[c.status])
const sorted = computed(() => [...crews.value].sort((a, b) => rank(a) - rank(b) || b.updated - a.updated))
const kind = (s: LiveStatus) => ({ not_started: 'muted', on_site: 'warn', done: 'ok', need_help: 'bad' } as const)[s]
const time = (sec: number) => new Date(sec * 1000).toLocaleTimeString(locale.value === 'ms' ? 'ms-MY' : 'en-MY', { hour: 'numeric', minute: '2-digit' })
const link = (c: LiveCrew) => fieldUrl(c.token ?? '')

// End time of the operation (Malaysian time), to warn about anyone still inside after it
const endAt = computed(() => {
  const { date, end } = settings.value
  return date && end ? Date.parse(`${date}T${end}:00+08:00`) / 1000 : 0
})
const stillIn = computed(() => (endAt.value && serverNow.value > endAt.value ? crews.value.filter((c) => inside(c) > 0) : []))
const totals = computed(() => ({ done: crews.value.filter((c) => c.status === 'done').length, total: crews.value.length, inside: crews.value.reduce((n, c) => n + inside(c), 0) }))

async function refresh() {
  try {
    const out = await orgApi<{ crews: LiveCrew[]; now: number }>('mission_board', { id })
    crews.value = out.crews
    serverNow.value = out.now
  } catch (e) {
    toastError((e as Error).message)
  }
  loaded.value = true
}

async function start() {
  starting.value = true
  try {
    await orgApi('mission_start', { id })
    await refresh()
  } catch (e) {
    toastError((e as Error).message)
  }
  starting.value = false
}

async function copyLink(c: LiveCrew) {
  // the clipboard can be refused by the browser, and does not exist at all on an insecure origin
  try { await navigator.clipboard.writeText(link(c)) } catch { toastError(t('toast.copyFailed')); return }
  copied.value = c.crew_id
  setTimeout(() => { if (copied.value === c.crew_id) copied.value = '' }, 2000)
}
const waUrl = (c: LiveCrew) => `https://wa.me/?text=${encodeURIComponent(t('mission.waText', { team: title(c), url: link(c) }))}`

function exportHours() {
  const blob = new Blob(['\ufeff' + hoursCsv(crews.value, settings.value)], { type: 'text/csv;charset=utf-8' }) // BOM: Excel reads UTF-8 names
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `hours-${settings.value.date || 'mission'}.csv` })
  a.click()
  URL.revokeObjectURL(a.href)
}

function onVisibility() {
  visible.value = document.visibilityState === 'visible'
  if (visible.value) refresh()
}

onMounted(async () => {
  try {
    const op = await orgApi<{ name: string; data: { settings?: Partial<Settings> } }>('get', { kind: 'op', id })
    name.value = op.name
    settings.value = op.data.settings ?? {}
  } catch (e) {
    toastError((e as Error).message)
  }
  await refresh()
  timer = window.setInterval(() => { if (visible.value) refresh() }, POLL_MS)
  document.addEventListener('visibilitychange', onVisibility)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <div class="mx-auto max-w-5xl">
    <RouterLink :to="`/app/operations/${id}?step=4`" class="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
      <Icon name="left" :size="16" />{{ $t('mission.back') }}
    </RouterLink>
    <h1 class="text-3xl font-bold tracking-tight">{{ $t('mission.title') }}</h1>
    <p v-if="name" class="text-lg text-muted">{{ name }}</p>

    <p v-if="!loaded" class="mt-6 flex items-center gap-2 font-semibold" role="status"><span class="loading-bar w-16" /></p>

    <section v-else-if="!crews.length" class="glass mt-6 rounded-2xl p-5">
      <p class="mb-4 max-w-[60ch]">{{ $t('mission.lead') }}</p>
      <button class="btn-primary" :disabled="starting" @click="start">
        <Icon name="send" :size="18" />{{ starting ? $t('mission.starting') : $t('mission.start') }}
      </button>
      <p class="mt-3 text-sm text-muted">{{ $t('mission.notStarted') }}</p>
    </section>

    <template v-else>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p class="font-semibold">{{ $t('mission.summary', totals) }}</p>
        <p class="flex items-center gap-2 text-sm text-muted" role="status">
          <span class="size-2 rounded-full" :class="visible ? 'bg-[var(--ok)]' : 'bg-[var(--line-strong)]'" aria-hidden="true" />
          {{ visible ? $t('mission.live') : $t('mission.paused') }}
        </p>
      </div>

      <div v-for="c in stillIn" :key="'in' + c.crew_id" class="usa-alert usa-alert--error mt-3" role="alert">
        <p class="usa-alert-title">{{ $t('mission.stillIn', { n: inside(c), house: title(c), end: settings.end }) }}</p>
      </div>

      <ul class="mt-4 grid gap-3 md:grid-cols-2">
        <li v-for="c in sorted" :key="c.crew_id" class="glass rounded-2xl p-4" :class="urgent(c) ? 'border-l-[6px] !border-l-[var(--bad)]' : ''">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-lg font-bold leading-tight">{{ title(c) }}</h2>
              <p v-if="c.snapshot.area" class="truncate text-sm text-muted">{{ c.snapshot.area }}</p>
            </div>
            <StatusIndicator :kind="kind(c.status)" :label="$t(`field.status.${c.status}`)" />
          </div>

          <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>{{ $t('mission.inside', { n: inside(c) }) }} / {{ c.snapshot.members.length }}</span>
            <span class="text-muted">{{ $t('mission.lastUpdate', { time: time(c.updated) }) }}</span>
            <StatusIndicator v-if="silent(c)" kind="warn" :label="$t('mission.silent')" />
          </div>

          <div v-for="h in c.hazards.slice(-1)" :key="h.at" class="mt-3 rounded-lg p-3 text-sm" :class="stopWork(c) ? 'bg-[var(--bad-soft)]' : 'bg-[var(--warn-soft)]'">
            <StatusIndicator :kind="h.severity === 'stop_work' ? 'bad' : 'warn'" :label="$t(`field.${h.severity}`)" />
            <span class="ml-2 text-muted">{{ time(h.at) }} · {{ $t('mission.hazards', { n: c.hazards.length }) }}</span>
            <p class="mt-1">{{ h.note }}</p>
            <p class="mt-1 font-semibold">{{ h.action }}<span v-if="h.call"> · {{ $t('field.call') }}: {{ h.call }}</span></p>
            <p v-if="h.sop_section" class="mt-1 text-muted">{{ $t('field.sop', { section: h.sop_section }) }}: “{{ h.sop_quote }}”</p>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <button class="btn-ghost min-h-10 text-sm" @click="copyLink(c)">
              <Icon name="copy" :size="16" />{{ copied === c.crew_id ? $t('copied') : $t('mission.copyLink') }}
            </button>
            <a class="btn-ghost min-h-10 text-sm" :href="waUrl(c)" target="_blank" rel="noopener"><Icon name="chat" :size="16" />{{ $t('mission.shareWa') }}</a>
          </div>
        </li>
      </ul>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button class="btn-ghost" @click="exportHours"><Icon name="upload" :size="18" class="rotate-180" />{{ $t('mission.export') }}</button>
        <p class="text-sm text-muted">{{ $t('mission.exportHint') }}</p>
      </div>
      <p class="mt-4 text-sm text-muted">{{ $t('mission.expires', { time: new Date(crews[0].expires * 1000).toLocaleString(locale === 'ms' ? 'ms-MY' : 'en-MY') }) }}</p>
    </template>
  </div>
</template>
