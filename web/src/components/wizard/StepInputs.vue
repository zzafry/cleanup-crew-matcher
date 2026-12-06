<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../../config/features'
import type { DemoSet } from '../../lib/demo'
import { IMAGE_ACCEPT } from '../../lib/image'
import { orgApi, type SavedSummary } from '../../lib/org'
import { readSop } from '../../lib/sop'
import type { Sop } from '../../lib/types'
import { MAX_HOUSES, useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import RosterEditor from '../RosterEditor.vue'

const props = defineProps<{ appMode?: boolean }>()
const emit = defineEmits<{ assess: [] }>()
const op = useOperation()
const { t } = useI18n()
const loading = ref<DemoSet | null>(null)
const notice = ref('')
const ROLES = ['team leader', 'first aider', 'electrician'] as const

// M4: reuse the organisation's saved rosters and rule sets
const saved = ref<{ roster: SavedSummary[]; rules: SavedSummary[] }>({ roster: [], rules: [] })
async function loadSaved() {
  if (!props.appMode) return
  const [r, s] = await Promise.all([orgApi<{ items: SavedSummary[] }>('list', { kind: 'roster' }), orgApi<{ items: SavedSummary[] }>('list', { kind: 'rules' })])
  saved.value = { roster: r.items, rules: s.items }
  if (features.sop && !op.sop) { // M6: the organisation's latest SOP applies to every operation
    const latest = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'sop' })).items[0]
    if (latest) op.sop = (await orgApi<{ data: Sop }>('get', { kind: 'sop', id: latest.id })).data
  }
}

// M6: demo mode can use the sample SOP or read one without saving it
const sopBusy = ref(0)
const sopMsg = ref('')
async function useSampleSop() { op.sop = await (await fetch(import.meta.env.BASE_URL + 'demo/sop_sample.json')).json() }
async function onSop(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  sopMsg.value = ''
  sopBusy.value = 1
  try { op.sop = await readSop(f, (s) => (sopBusy.value = s)) } catch (err) { sopMsg.value = (err as Error).message }
  sopBusy.value = 0
}
onMounted(() => loadSaved().catch(() => {}))
async function useSaved(kind: 'roster' | 'rules', id: string) {
  if (!id) return
  const item = await orgApi<{ data: Record<string, any> }>('get', { kind, id })
  if (kind === 'roster') op.roster = item.data.text ?? ''
  else { op.rules = item.data.rules ?? ''; if (item.data.settings) Object.assign(op.settings, item.data.settings) }
}
async function saveForReuse(kind: 'roster' | 'rules') {
  const name = prompt(t('saved.namePrompt', { kind: t(kind === 'roster' ? 'saved.rosterKind' : 'saved.rulesKind') }))
  if (!name) return
  const data = kind === 'roster' ? { text: op.roster } : { rules: op.rules, settings: { ...op.settings } }
  try { await orgApi('save', { kind, name, data }); notice.value = t('saved.saved'); await loadSaved() } catch (e) { notice.value = (e as Error).message }
}

async function demo(set: DemoSet) {
  loading.value = set
  notice.value = ''
  try { await op.loadDemo(set) } finally { loading.value = null }
}

async function onPhotos(e: Event, fromCamera = false) {
  const input = e.target as HTMLInputElement
  notice.value = ''
  try {
    const left = await op.addPhotos([...(input.files ?? [])], fromCamera)
    if (left) notice.value = t('inputs.leftOut', { n: left, max: MAX_HOUSES })
  } catch {
    notice.value = t('inputs.badPhoto')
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

const missing = computed(() => [!op.houses.length && t('inputs.fHouses'), !op.roster.trim() && t('inputs.fRoster'), !op.rules.trim() && t('inputs.fRules')].filter(Boolean))
function submit() {
  if (missing.value.length) notice.value = t('inputs.missing', { list: missing.value.join(', ') })
  else emit('assess')
}
</script>

<template>
  <div class="space-y-5">
    <section v-if="features.demo" class="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
      <div>
        <h2 class="flex items-center gap-2 text-lg font-bold"><Icon name="spark" />{{ $t('inputs.demoTitle') }}</h2>
        <p class="text-sm text-muted">{{ $t('inputs.demoLead') }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-primary" :disabled="!!loading" @click="demo('kampung')">{{ loading === 'kampung' ? $t('inputs.loading') : $t('inputs.demoKampung') }}</button>
        <button class="btn-ghost" :disabled="!!loading" @click="demo('real')">{{ loading === 'real' ? $t('inputs.loading') : $t('inputs.demoReal') }}</button>
      </div>
    </section>

    <section class="glass rounded-3xl p-5" aria-labelledby="h-houses">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="h-houses" class="flex items-center gap-2 text-lg font-bold"><Icon name="camera" />{{ $t('inputs.housesTitle') }} <span class="text-muted">{{ op.houses.length }}/{{ MAX_HOUSES }}</span></h2>
          <p class="text-sm text-muted">{{ $t('inputs.housesHint', { max: MAX_HOUSES }) }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <!-- M8: phones open the back camera directly; on a computer this button is hidden -->
          <label class="btn-primary hidden cursor-pointer [@media(pointer:coarse)]:inline-flex" :class="{ 'pointer-events-none opacity-50': op.houses.length >= MAX_HOUSES }">
            <Icon name="camera" />{{ $t('inputs.takePhoto') }}
            <input class="sr-only" type="file" accept="image/*" capture="environment" :disabled="op.houses.length >= MAX_HOUSES" @change="onPhotos($event, true)" />
          </label>
          <label class="btn-ghost cursor-pointer" :class="{ 'pointer-events-none opacity-50': op.houses.length >= MAX_HOUSES }">
            <Icon name="upload" />{{ $t('inputs.addPhotos') }}
            <input class="sr-only" type="file" :accept="IMAGE_ACCEPT" multiple :disabled="op.houses.length >= MAX_HOUSES" @change="onPhotos" />
          </label>
        </div>
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article v-for="h in op.houses" :key="h.photoUrl" class="rounded-2xl bg-surface-solid p-3 shadow-sm">
          <div class="relative">
            <img :src="h.photoUrl" :alt="h.id" class="aspect-video w-full rounded-xl object-cover" />
            <button class="glass absolute right-2 top-2 grid size-9 place-items-center rounded-full text-ink" :aria-label="$t('inputs.remove', { id: h.id })" @click="op.removeHouse(h.id)"><Icon name="trash" :size="16" /></button>
          </div>
          <p v-if="h.credit" class="mt-1 text-[11px] text-muted">{{ h.credit }}</p>
          <label class="mt-2 block text-xs font-semibold text-muted">{{ $t('inputs.houseId') }}
            <input :value="h.id" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" @change="rename(h.id, ($event.target as HTMLInputElement).value)" />
          </label>
          <label class="mt-2 block text-xs font-semibold text-muted">{{ $t('inputs.notes') }}
            <textarea v-model="h.notes" rows="3" :placeholder="$t('inputs.notesHint')" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" />
          </label>
        </article>
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
      <section class="glass rounded-3xl p-5 lg:col-span-2" aria-labelledby="h-roster">
        <h2 id="h-roster" class="flex items-center gap-2 text-lg font-bold"><Icon name="users" />{{ $t('inputs.rosterTitle') }}</h2>
        <p class="text-sm text-muted">{{ $t('inputs.rosterHint') }}</p>
        <div v-if="appMode" class="mt-3 flex flex-wrap gap-2">
          <select class="min-h-10 rounded-xl border border-line bg-canvas px-2 text-sm text-ink" :aria-label="$t('saved.load')" @change="useSaved('roster', ($event.target as HTMLSelectElement).value)">
            <option value="">{{ $t('saved.load') }}</option><option v-for="s in saved.roster" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
          <button type="button" class="btn-ghost min-h-10 px-3 text-sm" :disabled="!op.roster.trim()" @click="saveForReuse('roster')">{{ $t('saved.saveAs') }}</button>
        </div>
        <RosterEditor v-model="op.roster" :sample="!appMode" class="mt-3" />
      </section>

      <section class="glass rounded-3xl p-5 lg:col-span-2" aria-labelledby="h-rules">
        <h2 id="h-rules" class="flex items-center gap-2 text-lg font-bold"><Icon name="shield" />{{ $t('inputs.rulesTitle') }}</h2>
        <div v-if="appMode" class="mt-3 flex flex-wrap gap-2">
          <select class="min-h-10 rounded-xl border border-line bg-canvas px-2 text-sm text-ink" :aria-label="$t('saved.load')" @change="useSaved('rules', ($event.target as HTMLSelectElement).value)">
            <option value="">{{ $t('saved.load') }}</option><option v-for="s in saved.rules" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
          <button type="button" class="btn-ghost min-h-10 px-3 text-sm" :disabled="!op.rules.trim()" @click="saveForReuse('rules')">{{ $t('saved.saveAs') }}</button>
        </div>
        <div class="mt-3 grid gap-4 lg:grid-cols-2">
        <fieldset class="rounded-2xl bg-surface-solid p-4 shadow-sm">
          <legend class="flex items-center gap-1.5 px-1 text-sm font-bold text-accent-strong"><Icon name="code" :size="16" />{{ $t('inputs.hardTitle') }}</legend>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label class="col-span-2 text-xs font-semibold text-muted">{{ $t('inputs.date') }}<input v-model="op.settings.date" type="date" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" /></label>
            <label class="text-xs font-semibold text-muted">{{ $t('inputs.start') }}<input v-model="op.settings.start" type="time" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" /></label>
            <label class="text-xs font-semibold text-muted">{{ $t('inputs.end') }}<input v-model="op.settings.end" type="time" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" /></label>
            <label class="col-span-1 text-xs font-semibold text-muted">{{ $t('inputs.minAge') }}<input v-model.number="op.settings.min_age" type="number" min="0" max="99" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" /></label>
            <label class="col-span-1 text-xs font-semibold text-muted">{{ $t('inputs.maxCrew') }}<input v-model.number="op.settings.max_crew_size" type="number" min="1" max="50" class="mt-1 w-full rounded-lg border border-line bg-canvas px-2 py-1.5 text-sm text-ink" /></label>
          </div>
          <p class="mt-3 text-xs font-semibold text-muted">{{ $t('inputs.needs') }}</p>
          <div class="mt-1 flex flex-wrap gap-3 text-sm">
            <label v-for="r in ROLES" :key="r" class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-[var(--accent-strong)]" :checked="op.settings.required_roles.includes(r)" @change="toggleRole(r, ($event.target as HTMLInputElement).checked)" />{{ r }}</label>
          </div>
          <div class="mt-3 space-y-1.5 text-sm">
            <label class="flex items-start gap-2"><input v-model="op.settings.exact_age_required" type="checkbox" class="mt-0.5 size-4 accent-[var(--accent-strong)]" />{{ $t('inputs.exactAge') }}</label>
            <label class="flex items-start gap-2"><input v-model="op.settings.structural_not_ready" type="checkbox" class="mt-0.5 size-4 accent-[var(--accent-strong)]" />{{ $t('inputs.structural') }}</label>
            <label class="flex items-start gap-2"><input v-model="op.settings.electrical_needs_electrician" type="checkbox" class="mt-0.5 size-4 accent-[var(--accent-strong)]" />{{ $t('inputs.electrical') }}</label>
            <label class="flex items-start gap-2"><input v-model="op.settings.bulky_needs_vehicle" type="checkbox" class="mt-0.5 size-4 accent-[var(--accent-strong)]" />{{ $t('inputs.bulky') }}</label>
          </div>
        </fieldset>
        <label class="flex flex-col text-sm font-semibold">{{ $t('inputs.textRules') }}
          <textarea v-model="op.rules" rows="7" class="mt-1 w-full flex-1 rounded-xl border border-line bg-canvas p-3 text-sm font-normal text-ink" />
        </label>
        </div>
        <div v-if="features.sop" class="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-surface-solid p-3 text-sm shadow-sm">
          <Icon name="shield" :size="18" class="text-accent-strong" />
          <span v-if="op.sop" class="min-w-0 flex-1"><b>{{ $t('sop.using') }}</b> {{ op.sop.title }} · {{ $t('sop.sections', { n: op.sop.sections.length }) }}</span>
          <span v-else-if="sopBusy" class="flex-1 text-muted" role="status">{{ $t('sop.reading', { s: sopBusy }) }}</span>
          <span v-else class="flex-1 text-muted">{{ $t('sop.none') }}</span>
          <template v-if="!appMode">
            <button type="button" class="btn-ghost min-h-9 px-3" :disabled="!!sopBusy" @click="useSampleSop">{{ $t('sop.sample') }}</button>
            <label class="btn-ghost min-h-9 cursor-pointer px-3" :class="{ 'pointer-events-none opacity-60': sopBusy }">{{ $t('sop.upload') }}
              <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onSop" />
            </label>
          </template>
          <RouterLink v-else to="/app/sop" class="btn-ghost min-h-9 px-3">{{ $t('sop.manage') }}</RouterLink>
          <button v-if="op.sop" type="button" class="btn-ghost min-h-9 px-3" @click="op.sop = null">{{ $t('sop.dontUse') }}</button>
          <p v-if="sopMsg" class="w-full text-bad" role="alert">{{ sopMsg }}</p>
        </div>
      </section>
    </div>

    <div class="flex flex-wrap items-center gap-4">
      <button class="btn-primary px-7 text-base" @click="submit"><Icon name="spark" />{{ $t('inputs.assess', { n: op.houses.length }) }}</button>
      <p class="text-sm font-semibold text-bad" role="status" aria-live="polite">{{ notice }}</p>
    </div>
  </div>
</template>
