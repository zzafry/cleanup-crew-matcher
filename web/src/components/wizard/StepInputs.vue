<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { features } from '../../config/features'
import type { DemoSet } from '../../lib/demo'
import { IMAGE_ACCEPT } from '../../lib/image'
import { orgApi, type SavedSummary } from '../../lib/org'
import { readSop } from '../../lib/sop'
import { toastError } from '../../lib/toast'
import type { Sop } from '../../lib/types'
import { MAX_HOUSES, useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import PhotoViewer from '../PhotoViewer.vue'
import RosterEditor from '../RosterEditor.vue'
import StepPart from './StepPart.vue'
import { STATES } from '../../lib/mission'

const props = defineProps<{ appMode?: boolean }>()
const emit = defineEmits<{ assess: [] }>()
const op = useOperation()
const router = useRouter()
const { t, locale } = useI18n()
const loading = ref<DemoSet | null>(null)
const notice = ref('')
const ROLES = ['team leader', 'first aider', 'electrician'] as const
const viewing = ref<{ id: string; photoUrl: string; credit?: string } | null>(null) // photo shown full size
const newNeed = ref('')
function addNeed() {
  const x = newNeed.value.trim()
  if (!x) return
  op.settings.other_needs = [...(op.settings.other_needs ?? []), x]
  newNeed.value = ''
}
function clearRoster() { if (confirm(t('inputs.confirmClear', { what: t('inputs.rosterTitle') }))) op.roster = '' }
function clearRules() { if (confirm(t('inputs.confirmClear', { what: t('inputs.textRules') }))) op.rules = '' }

// M4: reuse the organisation's saved rosters and rule sets
const saved = ref<{ roster: SavedSummary[]; rules: SavedSummary[] }>({ roster: [], rules: [] })
async function loadSaved() {
  if (!props.appMode) return
  const [r, s] = await Promise.all([orgApi<{ items: SavedSummary[] }>('list', { kind: 'roster' }), orgApi<{ items: SavedSummary[] }>('list', { kind: 'rules' })])
  saved.value = { roster: r.items, rules: s.items }
  if (features.sop) { // M6: the organisation's latest SOP applies to every operation, unless switched off
    orgSopId.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'sop' })).items[0]?.id ?? ''
    if (orgSopId.value && !op.sop && !op.sopOff) await useOrgSop()
  }
}
const orgSopId = ref('')
const hasOrgSop = computed(() => !!orgSopId.value)
async function useOrgSop() {
  op.sopOff = false
  try { op.sop = (await orgApi<{ data: Sop }>('get', { kind: 'sop', id: orgSopId.value })).data } catch (e) { toastError((e as Error).message) }
}
function dontUseSop() {
  op.sop = null
  op.sopOff = true // stays off when coming back from the SOP page
}
// the SOP page opens with a way back to this operation; a new operation is saved first so nothing is lost
async function manageSop() {
  if (op.houses.length && !op.opId) await op.save()
  const back = op.opId ? `/app/operations/${op.opId}?step=1` : '/app/operations/new'
  router.push({ path: '/app/sop', query: { back } })
}

// M6: demo mode can use the sample SOP or read one without saving it
const sopBusy = ref(0)
const sopMsg = ref('')
const loadingRoster = ref(false)
const loadingRules = ref(false)
async function useDemoRules() {
  loadingRules.value = true
  try { op.rules = await (await fetch(import.meta.env.BASE_URL + 'demo/rules_sunday.txt')).text() }
  catch { toastError(t('toast.demoLoad')) }
  finally { loadingRules.value = false }
}
async function useDemoRoster() {
  loadingRoster.value = true
  try { op.roster = await (await fetch(import.meta.env.BASE_URL + 'demo/roster_B.csv')).text() }
  catch { toastError(t('toast.demoLoad')) }
  finally { loadingRoster.value = false }
}
// houses assessed before the SOP was added do not quote it: assess them again
function reassess() {
  op.resetResults()
  emit('assess')
}
async function useSampleSop() {
  try { op.sop = await (await fetch(import.meta.env.BASE_URL + 'demo/sop_sample.json')).json() } catch { toastError(t('toast.demoLoad')) }
}
async function onSop(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  sopMsg.value = ''
  sopBusy.value = 1
  try { op.sop = await readSop(f, (s) => (sopBusy.value = s)) } catch (err) { sopMsg.value = (err as Error).message; toastError(sopMsg.value) }
  sopBusy.value = 0
}
onMounted(() => loadSaved().catch((e) => toastError((e as Error).message)))
async function useSaved(kind: 'roster' | 'rules', id: string) {
  if (!id) return
  let item: { data: Record<string, any> }
  try { item = await orgApi<{ data: Record<string, any> }>('get', { kind, id }) } catch (e) { toastError((e as Error).message); return }
  if (kind === 'roster') op.roster = item.data.text ?? ''
  else { op.rules = item.data.rules ?? ''; if (item.data.settings) Object.assign(op.settings, item.data.settings) }
}
async function saveForReuse(kind: 'roster' | 'rules') {
  const name = prompt(t('saved.namePrompt', { kind: t(kind === 'roster' ? 'saved.rosterKind' : 'saved.rulesKind') }))
  if (!name) return
  const data = kind === 'roster' ? { text: op.roster } : { rules: op.rules, settings: { ...op.settings } }
  try { await orgApi('save', { kind, name, data }); notice.value = t('saved.saved'); await loadSaved() } catch (e) { notice.value = (e as Error).message; toastError(notice.value) }
}

async function demo(set: DemoSet) {
  loading.value = set
  notice.value = ''
  try { await op.loadDemo(set, props.appMode) } // signed in: keep the operation's own date
  catch { toastError(t('toast.demoLoad')) }
  finally { loading.value = null }
}

async function onPhotos(e: Event, fromCamera = false) {
  const input = e.target as HTMLInputElement
  notice.value = ''
  try {
    const left = await op.addPhotos([...(input.files ?? [])], fromCamera)
    if (left) notice.value = t('inputs.leftOut', { n: left, max: MAX_HOUSES })
  } catch {
    notice.value = t('inputs.badPhoto')
    toastError(notice.value)
  }
  input.value = ''
}

function rename(oldId: string, raw: string) {
  const id = raw.trim().slice(0, 20)
  const h = op.houses.find((x) => x.id === oldId)
  if (h && id && !op.houses.some((x) => x.id === id)) h.id = id
}

function toggleRole(role: string, on: boolean) {
  op.settings.required_roles = on ? [...op.settings.required_roles, role] : op.settings.required_roles.filter((r) => r !== role)
}

// folded summaries: "18 volunteers", "10 rules"
const volunteers = computed(() => Math.max(0, op.roster.trim().split('\n').filter((l) => l.trim()).length - 1))
const ruleCount = computed(() => op.rules.split('\n').filter((l) => /^\s*\d+[.)]/.test(l)).length || op.rules.split('\n').filter((l) => l.trim()).length)
const missing = computed(() => [!op.houses.length && t('inputs.fHouses'), !op.roster.trim() && t('inputs.fRoster'), !op.rules.trim() && t('inputs.fRules')].filter(Boolean))
// an operation is planned for today or later; a past date cannot be chosen or assessed
const today = new Date().toLocaleDateString('en-CA')
const pastDate = computed(() => !!op.settings.date && op.settings.date < today)
watch(() => op.settings.date, () => { if (notice.value === t('inputs.pastDate')) notice.value = '' }) // fixed date: drop the old warning
// The questions sit in folders along the top, left to right; one folder is open at a time.
const openPart = ref(0)
const tabsEl = ref<HTMLElement>()
const partStatus = computed(() => [
  op.settings.date && !pastDate.value && op.settings.start < op.settings.end ? 'done' : 'todo',
  op.houses.length ? 'done' : 'todo',
  volunteers.value ? 'done' : 'todo',
  op.rules.trim() ? 'done' : 'todo',
  op.sop ? 'done' : 'optional',
] as const)
const doneCount = computed(() => partStatus.value.slice(0, 4).filter((x) => x === 'done').length)
const dayLabel = computed(() => op.settings.date ? new Date(`${op.settings.date}T00:00:00`).toLocaleDateString(locale.value === 'ms' ? 'ms-MY' : 'en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '')
const summaries = computed(() => [
  pastDate.value ? t('inputs.pastDate') : [props.appMode && op.opName, dayLabel.value && `${dayLabel.value} · ${op.settings.start}–${op.settings.end}`].filter(Boolean).join(' · '),
  op.houses.length ? t('inputs.sum.houses', { n: op.houses.length }) : '',
  volunteers.value ? t('roster.count', { n: volunteers.value }) : '',
  op.rules.trim() ? t('inputs.sum.rules', { n: ruleCount.value, age: op.settings.min_age }) : '',
  op.sop ? t('sop.loaded', { n: op.sop.sections.length }) : t('inputs.sum.noSop'),
])
const showRuleSettings = ref(false)
const hardSummary = computed(() => [
  t('inputs.hs.age', { n: op.settings.min_age }),
  t('inputs.hs.needs', { roles: [...op.settings.required_roles, ...(op.settings.other_needs ?? [])].join(', ') || '–', max: op.settings.max_crew_size }),
])
// the folder tabs: short labels, in order
const lastPart = computed(() => (features.sop ? 4 : 3))
const tabs = computed(() => [t('inputs.tab.when'), t('inputs.tab.houses'), t('inputs.tab.people'), t('inputs.tab.rules'), t('inputs.tab.sop')].slice(0, lastPart.value + 1))
// The folders open in order: the first unfinished one is as far as the coordinator may go.
// Earlier, finished folders stay open for editing; later ones are locked until it is answered.
const firstUnfinished = computed(() => {
  const i = partStatus.value.slice(0, 4).findIndex((x) => x !== 'done')
  return i === -1 ? lastPart.value : i
})
const locked = (i: number) => i > firstUnfinished.value
function openFolder(i: number) {
  if (locked(i)) return hold() // tapping a locked folder reopens the one that still needs an answer
  openPart.value = i
}
// open the first unfinished folder and say what it still needs
function hold() {
  const i = firstUnfinished.value
  partMsg.value[i] = partNeeds()[i]
  openPart.value = i
}
// left and right arrows move along the folder tabs, as a tab strip should
function onTabKey(e: KeyboardEvent, i: number) {
  const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
  if (to < 0 || to > lastPart.value || locked(to)) return
  e.preventDefault()
  openPart.value = to
  nextTick(() => tabsEl.value?.querySelector<HTMLElement>(`#folder-tab-${to + 1}`)?.focus())
}
// Continue: open the next part and bring it into view
// Continue on an unfinished part says what is missing, right above the button, and stays put
const partMsg = ref<string[]>([])
watch(partStatus, (st) => { partMsg.value = partMsg.value.map((m, k) => (st[k] === 'done' ? '' : m)) })
const partNeeds = () => [
  pastDate.value ? t('inputs.pastDate') : t('inputs.fixTime'),
  t('inputs.missing', { list: t('inputs.fHouses') }),
  t('inputs.missing', { list: t('inputs.fRoster') }),
  t('inputs.missing', { list: t('inputs.fRules') }),
]
// Continue: open the folder to the right, once this one is answered
async function next(i: number) {
  const from = i - 1
  if (partStatus.value[from] !== 'done') { partMsg.value[from] = partNeeds()[from]; return }
  openPart.value = Math.min(i, lastPart.value)
  await nextTick()
  tabsEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
// a fresh start opens the first folder (the date is pre-filled, but it should still be seen); a resumed one opens where it was left
function openWhereLeft() {
  const fresh = !op.houses.length && !op.roster.trim() && !op.rules.trim()
  const todo = partStatus.value.findIndex((x) => x === 'todo')
  openPart.value = fresh || todo < 0 ? 0 : todo
}
// after the page has restored the demo (its onMounted runs after ours), and again when a saved operation finishes loading
onMounted(async () => { await nextTick(); openWhereLeft() })
watch(() => op.opId, openWhereLeft)
watch(() => !op.houses.length && !op.roster.trim() && !op.rules.trim(), (fresh) => { if (fresh) openPart.value = 0 }) // Start over
function submit() {
  const firstMissing = partStatus.value.findIndex((x) => x === 'todo')
  if (firstMissing >= 0) openPart.value = firstMissing // show the part that still needs filling in
  if (pastDate.value) notice.value = t('inputs.pastDate')
  else if (missing.value.length) notice.value = t('inputs.missing', { list: missing.value.join(', ') })
  else emit('assess')
}
</script>

<template>
  <div class="space-y-4">
    <!-- a short guide and how far along the coordinator is -->
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
      <p class="text-sm font-semibold">{{ $t('inputs.guide') }}</p>
      <div class="flex min-w-40 flex-1 items-center gap-2 text-sm text-muted">
        <span class="h-2 flex-1 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-accent transition-all duration-500" :style="{ width: `${(100 * doneCount) / 4}%` }" /></span>
        {{ $t('inputs.progress', { done: doneCount, total: 4 }) }}
      </div>
    </div>

    <!-- the questions as folders: tabs run left to right, each opening into the sheet below -->
    <div class="folder-flow">
    <div ref="tabsEl" class="folders" role="tablist" :aria-label="$t('inputs.guide')">
      <button
        v-for="(label, i) in tabs"
        :id="`folder-tab-${i + 1}`"
        :key="label"
        type="button"
        role="tab"
        class="folder-tab"
        :class="{ 'is-active': openPart === i, 'is-done': partStatus[i] === 'done', 'is-locked': locked(i) }"
        :aria-selected="openPart === i"
        :aria-controls="`folder-panel-${i + 1}`"
        :aria-disabled="locked(i) || undefined"
        :tabindex="openPart === i ? 0 : -1"
        :title="locked(i) ? $t('inputs.lockedHint') : summaries[i]"
        @click="openFolder(i)"
        @keydown="onTabKey($event, i)"
      >
        <span class="folder-no">
          <Icon v-if="partStatus[i] === 'done'" name="check" :size="13" />
          <Icon v-else-if="locked(i)" name="lock" :size="13" />
          <template v-else>{{ i + 1 }}</template>
        </span>
        <span class="truncate">{{ label }}</span>
        <span v-if="partStatus[i] === 'optional'" class="hidden text-xs font-normal text-muted sm:inline">{{ $t('inputs.optional') }}</span>
      </button>
    </div>

    <StepPart :n="1" :title="$t(appMode ? 'inputs.q.opApp' : 'inputs.q.op')" :why="$t('inputs.opHint')" :status="partStatus[0]" :open="openPart === 0">
      <label v-if="appMode" class="mb-3 block text-xs font-semibold text-muted">{{ $t('op.name') }}
        <input v-model="op.opName" maxlength="120" :placeholder="$t('inputs.opNamePlaceholder')" class="field mt-1 font-semibold" />
      </label>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label class="col-span-2 text-xs font-semibold text-muted">{{ $t('inputs.date') }}<input v-model="op.settings.date" type="date" :min="today" required class="field mt-1" :aria-invalid="pastDate" /></label>
        <p v-if="pastDate" class="col-span-2 text-xs font-semibold text-bad sm:col-span-4" role="alert">{{ $t('inputs.pastDate') }}</p>
        <label class="text-xs font-semibold text-muted">{{ $t('inputs.start') }}<input v-model="op.settings.start" type="time" class="field mt-1" /></label>
        <label class="text-xs font-semibold text-muted">{{ $t('inputs.end') }}<input v-model="op.settings.end" type="time" class="field mt-1" /></label>
        <label class="col-span-2 text-xs font-semibold text-muted">{{ $t('inputs.state') }}
          <select v-model="op.settings.state" class="field mt-1"><option :value="undefined">{{ $t('inputs.stateNone') }}</option><option v-for="x in STATES" :key="x">{{ x }}</option></select>
        </label>
        <label class="col-span-2 text-xs font-semibold text-muted">{{ $t('inputs.district') }}<input v-model="op.settings.district" maxlength="60" class="field mt-1" :placeholder="$t('inputs.districtPlaceholder')" /></label>
      </div>
        <p v-if="partMsg[0]" class="mt-5 text-right text-sm font-semibold text-bad" role="alert">{{ partMsg[0] }}</p>
        <div class="mt-5 flex justify-end" :class="{ '!mt-2': partMsg[0] }">
          <button type="button" class="btn-primary min-h-10 px-6 text-sm" @click="next(1)">{{ $t('inputs.continue') }}<Icon name="right" :size="16" /></button>
        </div>
    </StepPart>

    <StepPart :n="2" :title="$t('inputs.q.houses')" :why="$t('inputs.housesHint', { max: MAX_HOUSES })" :status="partStatus[1]" :open="openPart === 1">
        <div class="flex flex-wrap items-center gap-2">
          <!-- M8: phones open the back camera directly; on a computer this button is hidden -->
          <label class="btn-primary hidden cursor-pointer [@media(pointer:coarse)]:inline-flex" :class="{ 'pointer-events-none opacity-50': op.houses.length >= MAX_HOUSES }">
            <Icon name="camera" />{{ $t('inputs.takePhoto') }}
            <input class="sr-only" type="file" accept="image/*" capture="environment" :disabled="op.houses.length >= MAX_HOUSES" @change="onPhotos($event, true)" />
          </label>
          <label class="btn-ghost cursor-pointer" :class="{ 'pointer-events-none opacity-50': op.houses.length >= MAX_HOUSES }">
            <Icon name="upload" />{{ $t('inputs.addPhotos') }}
            <input class="sr-only" type="file" :accept="IMAGE_ACCEPT" multiple :disabled="op.houses.length >= MAX_HOUSES" @change="onPhotos" />
          </label>
          <!-- demo only: sample photos right next to the upload button -->
          <span v-if="features.demo" class="flex flex-wrap items-center gap-2 text-sm">
            <span class="flex items-center gap-1.5 text-muted"><Icon name="spark" :size="16" />{{ $t('inputs.demoTry') }}</span>
            <button class="btn-primary min-h-10 px-4 text-sm" :disabled="!!loading" @click="demo('real')">{{ loading === 'real' ? $t('inputs.loading') : $t('inputs.demoReal') }}</button>
          </span>
        </div>
      <div class="mt-4 grid gap-3 md:grid-cols-2 [&>*]:min-w-0">
        <article v-for="h in op.houses" :key="h.photoUrl" class="flex min-w-0 gap-3 rounded-2xl bg-surface-solid p-2.5 shadow-sm">
          <div class="relative w-24 shrink-0 sm:w-32">
            <button type="button" class="block w-full overflow-hidden rounded-xl" :aria-label="$t('photo.view', { id: h.id })" @click="viewing = h"><img :src="h.photoUrl" :alt="h.id" class="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105" :title="h.credit" /></button>
            <button class="glass absolute left-1 top-1 grid size-8 place-items-center rounded-full text-ink" :aria-label="$t('inputs.remove', { id: h.id })" @click="op.removeHouse(h.id)"><Icon name="trash" :size="14" /></button>
          </div>
          <div class="min-w-0 flex-1">
            <label class="flex items-center gap-2 text-xs font-semibold text-muted">{{ $t('inputs.houseId') }}
              <input :value="h.id" size="1" class="min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2 py-1 text-sm font-bold text-ink" @change="rename(h.id, ($event.target as HTMLInputElement).value)" />
            </label>
            <label class="mt-1.5 block text-xs font-semibold text-muted"><span class="sr-only">{{ $t('inputs.notes') }}</span>
              <textarea v-model="h.notes" rows="3" cols="1" :placeholder="$t('inputs.notesHint')" :aria-label="$t('inputs.notes')" class="w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-xs text-ink sm:text-sm" />
            </label>
            <p v-if="h.credit" class="truncate text-[10px] text-muted">{{ h.credit }}</p>
          </div>
        </article>
      </div>
        <p v-if="partMsg[1]" class="mt-5 text-right text-sm font-semibold text-bad" role="alert">{{ partMsg[1] }}</p>
        <div class="mt-5 flex justify-end" :class="{ '!mt-2': partMsg[1] }">
          <button type="button" class="btn-primary min-h-10 px-6 text-sm" @click="next(2)">{{ $t('inputs.continue') }}<Icon name="right" :size="16" /></button>
        </div>
    </StepPart>

    <StepPart :n="3" :title="$t('inputs.q.roster')" :why="$t('inputs.rosterHint')" :status="partStatus[2]" :open="openPart === 2">
        <div class="flex flex-wrap gap-2">
          <button v-if="op.roster.trim()" type="button" class="btn-ghost min-h-10 px-3 text-sm text-bad" @click="clearRoster"><Icon name="trash" :size="16" />{{ $t('inputs.clearRoster') }}</button>
          <template v-if="appMode">
            <select class="min-h-10 rounded-xl border border-line bg-canvas px-2 text-sm text-ink" :aria-label="$t('saved.load')" @change="useSaved('roster', ($event.target as HTMLSelectElement).value)">
              <option value="">{{ $t('saved.load') }}</option><option v-for="x in saved.roster" :key="x.id" :value="x.id">{{ x.name }}</option>
            </select>
            <button type="button" class="btn-ghost min-h-10 px-3 text-sm" :disabled="!op.roster.trim()" @click="saveForReuse('roster')">{{ $t('saved.saveAs') }}</button>
          </template>
        </div>
        <RosterEditor v-model="op.roster" class="mt-3">
          <button v-if="!appMode && !op.roster.trim()" type="button" class="btn-primary min-h-10 text-sm" :disabled="loadingRoster" @click="useDemoRoster">
            <Icon name="upload" :size="16" />{{ loadingRoster ? $t('inputs.loading') : $t('inputs.demoRoster') }}
          </button>
        </RosterEditor>
        <p v-if="partMsg[2]" class="mt-5 text-right text-sm font-semibold text-bad" role="alert">{{ partMsg[2] }}</p>
        <div class="mt-5 flex justify-end" :class="{ '!mt-2': partMsg[2] }">
          <button type="button" class="btn-primary min-h-10 px-6 text-sm" @click="next(3)">{{ $t('inputs.continue') }}<Icon name="right" :size="16" /></button>
        </div>
    </StepPart>

    <StepPart :n="4" :title="$t('inputs.q.rules')" :why="$t('inputs.rulesHint')" :status="partStatus[3]" :open="openPart === 3">
        <div class="flex flex-wrap gap-2">
          <button v-if="!appMode && !op.rules.trim()" type="button" class="btn-primary min-h-10 text-sm" :disabled="loadingRules" @click="useDemoRules">
            <Icon name="upload" :size="16" />{{ loadingRules ? $t('inputs.loading') : $t('inputs.demoRules') }}
          </button>
          <button v-if="op.rules.trim()" type="button" class="btn-ghost min-h-10 px-3 text-sm text-bad" @click="clearRules"><Icon name="trash" :size="16" />{{ $t('inputs.clearRules') }}</button>
          <template v-if="appMode">
            <select class="min-h-10 rounded-xl border border-line bg-canvas px-2 text-sm text-ink" :aria-label="$t('saved.load')" @change="useSaved('rules', ($event.target as HTMLSelectElement).value)">
              <option value="">{{ $t('saved.load') }}</option><option v-for="x in saved.rules" :key="x.id" :value="x.id">{{ x.name }}</option>
            </select>
            <button type="button" class="btn-ghost min-h-10 px-3 text-sm" :disabled="!op.rules.trim()" @click="saveForReuse('rules')">{{ $t('saved.saveAs') }}</button>
          </template>
        </div>
        <!-- the standard rules in one short list; the settings only on request -->
        <div class="mt-4 rounded-2xl bg-surface-solid p-4 text-sm shadow-sm">
          <p class="flex items-center gap-1.5 font-bold text-accent-strong"><Icon name="code" :size="16" />{{ $t('inputs.hardTitle') }}</p>
          <ul class="mt-2 space-y-1 text-ink/80">
            <li v-for="(x, i) in hardSummary" :key="i" class="flex gap-2"><Icon name="check" :size="14" class="mt-0.5 shrink-0 text-ok" />{{ x }}</li>
          </ul>
          <button type="button" class="mt-3 font-semibold text-accent-strong underline" :aria-expanded="showRuleSettings" @click="showRuleSettings = !showRuleSettings">{{ $t(showRuleSettings ? 'inputs.hideRuleSettings' : 'inputs.changeRules') }}</button>
        </div>
        <div v-if="showRuleSettings" class="part-body">
          <div class="mt-3 grid gap-3 md:grid-cols-2">
            <fieldset class="rounded-2xl bg-surface-solid p-4 shadow-sm">
              <legend class="sr-only">{{ $t('inputs.whoJoin') }}</legend>
              <p class="text-sm font-bold">{{ $t('inputs.whoJoin') }}</p>
              <label class="mt-2 block text-xs font-semibold text-muted">{{ $t('inputs.minAge') }}<input v-model.number="op.settings.min_age" type="number" min="0" max="99" class="field mt-1" /></label>
              <label class="mt-2 flex items-start gap-2 text-sm"><input v-model="op.settings.exact_age_required" type="checkbox" class="mt-0.5 size-4 accent-[var(--accent-strong)]" />{{ $t('inputs.exactAge') }}</label>
            </fieldset>
            <fieldset class="rounded-2xl bg-surface-solid p-4 shadow-sm">
              <legend class="sr-only">{{ $t('inputs.needs') }}</legend>
              <p class="text-sm font-bold">{{ $t('inputs.needs') }}</p>
              <div class="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                <label v-for="r in ROLES" :key="r" class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-[var(--accent-strong)]" :checked="op.settings.required_roles.includes(r)" @change="toggleRole(r, ($event.target as HTMLInputElement).checked)" />{{ r }}</label>
              </div>
              <ul v-if="op.settings.other_needs?.length" class="mt-2 flex flex-wrap gap-1.5">
                <li v-for="(x, i) in op.settings.other_needs" :key="i" class="flex items-center gap-1 rounded-full bg-accent-soft py-0.5 pl-2.5 pr-1 text-xs font-semibold text-accent-strong">
                  {{ x }}<button type="button" class="grid size-5 place-items-center rounded-full hover:bg-white/60" :aria-label="$t('inputs.removeNeed', { x })" @click="op.settings.other_needs = op.settings.other_needs!.filter((_, k) => k !== i)"><Icon name="x" :size="12" /></button>
                </li>
              </ul>
              <form class="mt-2 flex gap-1.5" @submit.prevent="addNeed">
                <input v-model="newNeed" maxlength="60" :placeholder="$t('inputs.otherNeed')" :aria-label="$t('inputs.otherNeed')" class="field min-w-0 flex-1" />
                <button class="btn-ghost min-h-9 shrink-0 px-3 text-sm" :disabled="!newNeed.trim()"><Icon name="plus" :size="16" />{{ $t('inputs.addNeed') }}</button>
              </form>
              <p class="mt-1 text-[11px] text-muted">{{ $t('inputs.otherNeedHint') }}</p>
              <label class="mt-2 block text-xs font-semibold text-muted">{{ $t('inputs.maxCrew') }}<input v-model.number="op.settings.max_crew_size" type="number" min="1" max="50" class="field mt-1" /></label>
            </fieldset>
          </div>
        </div>
        <label class="mt-4 flex flex-col text-sm font-semibold">{{ $t('inputs.textRules') }}
          <span class="text-xs font-normal text-muted">{{ $t('inputs.textRulesHint') }}</span>
          <textarea v-model="op.rules" rows="6" class="mt-1 w-full rounded-xl border border-line bg-canvas p-3 text-sm font-normal text-ink" />
        </label>
        <p v-if="partMsg[3] || (!features.sop && notice)" class="mt-5 text-right text-sm font-semibold text-bad" role="alert">{{ partMsg[3] || notice }}</p>
        <div class="mt-5 flex justify-end" :class="{ '!mt-2': partMsg[3] || (!features.sop && notice) }">
          <button v-if="features.sop" type="button" class="btn-primary min-h-10 px-6 text-sm" @click="next(4)">{{ $t('inputs.continue') }}<Icon name="right" :size="16" /></button>
          <!-- no safety rulebook folder: the rules folder is the last one, so it carries Assess -->
          <button v-else type="button" class="btn-primary px-7 text-base" @click="submit"><Icon name="spark" />{{ $t('inputs.assess', { n: op.houses.length }) }}</button>
        </div>
    </StepPart>

    <StepPart v-if="features.sop" :n="5" :title="$t('inputs.q.sop')" :why="$t('inputs.sopHint')" :status="partStatus[4]" :open="openPart === 4">
        <div class="rounded-2xl p-3 text-sm shadow-sm transition-colors" :class="op.sop ? 'bg-ok-soft' : 'bg-surface-solid'" role="status" aria-live="polite">
          <div class="flex flex-wrap items-center gap-2">
            <span class="grid size-8 shrink-0 place-items-center rounded-full" :class="op.sop ? 'bg-ok text-white' : 'bg-accent-soft text-accent-strong'"><Icon :name="op.sop ? 'check' : 'shield'" :size="16" /></span>
            <span v-if="op.sop" class="min-w-0 flex-1"><b class="text-ok">{{ $t('sop.loaded', { n: op.sop.sections.length }) }}</b><span class="block truncate text-muted">{{ op.sop.title }}</span></span>
            <span v-else-if="sopBusy" class="flex-1 text-muted">{{ $t('sop.reading', { s: sopBusy }) }}</span>
            <span v-else class="flex-1 text-muted">{{ $t('sop.none') }}</span>
            <template v-if="!op.sop">
              <button v-if="!appMode" type="button" class="btn-primary min-h-9 px-4 text-sm" :disabled="!!sopBusy" @click="useSampleSop">{{ $t('sop.sample') }}</button>
              <button v-else-if="hasOrgSop" type="button" class="btn-primary min-h-9 px-4 text-sm" @click="useOrgSop">{{ $t('sop.useSaved') }}</button>
              <label v-if="!appMode" class="btn-ghost min-h-9 cursor-pointer px-3 text-sm" :class="{ 'pointer-events-none opacity-60': sopBusy }">{{ $t('sop.upload') }}
                <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onSop" />
              </label>
            </template>
            <button v-else type="button" class="btn-ghost min-h-9 px-3 text-sm" @click="dontUseSop">{{ $t('sop.dontUse') }}</button>
            <button v-if="appMode" type="button" class="btn-ghost min-h-9 px-3 text-sm" @click="manageSop">{{ $t('sop.manage') }}</button>
          </div>
          <p v-if="op.sop" class="mt-2 text-xs text-muted">{{ $t('sop.what') }}</p>
          <p v-if="op.sop && Object.keys(op.assessments).length" class="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-warn-soft px-3 py-2 text-xs font-semibold text-warn">
            {{ $t('sop.reassess') }}
            <button type="button" class="underline" @click="reassess">{{ $t('sop.reassessGo') }}</button>
          </p>
          <p v-if="sopMsg" class="mt-2 text-bad" role="alert">{{ sopMsg }}</p>
        </div>
        <p v-if="notice" class="mt-5 text-right text-sm font-semibold text-bad" role="alert">{{ notice }}</p>
        <div class="mt-5 flex justify-end" :class="{ '!mt-2': notice }">
          <button type="button" class="btn-primary px-7 text-base" @click="submit"><Icon name="spark" />{{ $t('inputs.assess', { n: op.houses.length }) }}</button>
        </div>
    </StepPart>
    </div>

    <PhotoViewer :model-value="!!viewing" :src="viewing?.photoUrl ?? ''" :alt="viewing?.id ?? ''" :caption="viewing ? [viewing.id, viewing.credit].filter(Boolean).join(' · ') : ''" @update:model-value="viewing = null" />
  </div>
</template>
