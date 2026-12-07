<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'
import { api } from '../lib/api'
import { appendRows, COLUMNS, parseCsv, toCsv } from '../lib/csv'
import { IMAGE_ACCEPT, isImageFile, readBase64, toJpegBase64 } from '../lib/image'
import Icon from './Icon.vue'

// M5: the roster as an editable table, filled from any file or a photo of a paper list. Stored as CSV text.
defineProps<{ sample?: boolean }>()
const text = defineModel<string>({ required: true })
const { t, te, locale } = useI18n()

const rows = ref<string[][]>([])
const unclear = ref(new Set<number>())
const asText = ref(false)
// Re-read the table whenever the roster differs from what the table shows. (Comparing with the last value this
// editor wrote missed outside changes: "Clear" after "Upload demo roster" left the old rows on screen.)
const shown = () => (rows.value.length ? toCsv(rows.value) : '')
watch(text, (v) => {
  if (v === shown()) return
  rows.value = parseCsv(v)
  unclear.value = new Set()
  asText.value = !!v.trim() && (rows.value[0]?.length ?? 0) < 3 // not a table: show it as text
}, { immediate: true })
function commit() { text.value = shown() }

const header = computed(() => rows.value[0] ?? COLUMNS)
const label = (h: string) => (te(`roster.col.${h}`) ? t(`roster.col.${h}`) : h)
function addRow() {
  rows.value = appendRows(rows.value, [[]])
  commit()
}
function removeRow(i: number) {
  rows.value.splice(i + 1, 1)
  unclear.value = new Set([...unclear.value].filter((n) => n !== i).map((n) => (n > i ? n - 1 : n)))
  commit()
}

const busy = ref(false)
const msg = ref('')
const DOCS: Record<string, string> = { csv: 'csv', txt: 'txt', md: 'md', xlsx: 'xlsx', xls: 'xls', pdf: 'pdf', docx: 'docx', doc: 'doc', html: 'html', htm: 'html' }

async function importFile(f: File) {
  msg.value = ''
  const ext = f.name.split('.').pop()!.toLowerCase()
  if ((ext === 'csv' || ext === 'txt') && /^\s*id\s*,\s*name/i.test(await f.text())) { // already our columns: no AI needed
    const r = parseCsv(await f.text())
    rows.value = appendRows(rows.value, r.slice(1).map((x) => COLUMNS.map((c) => x[r[0].indexOf(c)] ?? '')))
    asText.value = false
    return commit()
  }
  const isImage = isImageFile(f)
  if (!isImage && !DOCS[ext]) { msg.value = t('roster.badType'); return }
  busy.value = true
  try {
    const file = isImage ? { format: 'jpeg', data: await toJpegBase64(f, 2000) } : { format: DOCS[ext], data: await readBase64(f) }
    const out = await api<{ rows: string[][]; unclear_rows: number[] }>('roster_import', { file }, locale.value === 'ms' ? 'Malay' : 'English')
    const before = Math.max(0, rows.value.length - 1)
    rows.value = appendRows(rows.value, out.rows)
    unclear.value = new Set([...unclear.value, ...out.unclear_rows.map((n) => before + n - 1)])
    asText.value = false
    commit()
    msg.value = t('roster.imported', { n: out.rows.length }) + (out.unclear_rows.length ? ' ' + t('roster.checkUnclear', { n: out.unclear_rows.length }) : '')
  } catch (e) {
    msg.value = isImage && e instanceof DOMException ? t('inputs.badPhoto') : (e as Error).message
  } finally {
    busy.value = false
  }
}
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (f) await importFile(f)
}
async function trySample() {
  const blob = await (await fetch(import.meta.env.BASE_URL + 'demo/paper_list.jpg')).blob()
  await importFile(new File([blob], 'paper_list.jpg', { type: 'image/jpeg' }))
}
const WIDTH: Record<string, string> = { id: 'min-w-20', age: 'min-w-16', free_seats: 'min-w-16', role_or_skills: 'min-w-60', certificate_or_licence: 'min-w-56', available: 'min-w-40' }
const input = 'w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm text-ink hover:border-line focus:border-accent-strong focus:bg-canvas'
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-2">
      <label class="btn-ghost min-h-10 cursor-pointer px-3 text-sm" :class="{ 'pointer-events-none opacity-60': busy }">
        <Icon name="upload" :size="16" />{{ busy ? $t('roster.reading') : features.rosterImport ? $t('roster.import') : $t('roster.upload') }}
        <input type="file" class="sr-only" :disabled="busy" :accept="features.rosterImport ? '.csv,.txt,.xlsx,.xls,.pdf,.docx,.doc,.md,' + IMAGE_ACCEPT : '.csv,.txt'" @change="onFile" />
      </label>
      <button v-if="sample && features.rosterImport" type="button" class="btn-ghost min-h-10 px-3 text-sm" :disabled="busy" @click="trySample"><Icon name="camera" :size="16" />{{ $t('roster.sample') }}</button>
      <span class="ml-auto inline-flex rounded-full bg-surface-solid p-1 text-sm shadow-sm" role="group" :aria-label="$t('roster.view')">
        <button type="button" class="rounded-full px-3 py-1" :class="!asText ? 'bg-ink text-canvas' : 'text-muted'" :aria-pressed="!asText" @click="asText = false">{{ $t('roster.table') }}</button>
        <button type="button" class="rounded-full px-3 py-1" :class="asText ? 'bg-ink text-canvas' : 'text-muted'" :aria-pressed="asText" @click="asText = true">{{ $t('roster.text') }}</button>
      </span>
    </div>
    <p v-if="features.rosterImport" class="mt-2 text-xs text-muted">{{ $t('roster.importHint') }}</p>
    <p v-if="msg" class="mt-2 rounded-xl bg-accent-soft px-3 py-2 text-sm" role="status">{{ msg }}</p>

    <textarea v-if="asText" v-model="text" rows="12" class="mt-3 w-full rounded-xl border border-line bg-canvas p-3 font-mono text-xs text-ink" :aria-label="$t('inputs.rosterTitle')" :placeholder="COLUMNS.join(',')" />
    <div v-else class="mt-3 max-h-[420px] overflow-auto rounded-xl border border-line bg-canvas">
      <table class="w-full min-w-[1180px] text-left">
        <thead class="sticky top-0 z-10 bg-surface-solid text-xs uppercase tracking-wide text-muted">
          <tr><th v-for="h in header" :key="h" class="px-2 py-2 font-semibold">{{ label(h) }}</th><th class="w-10"><span class="sr-only">{{ $t('roster.remove') }}</span></th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in rows.slice(1)" :key="i" class="border-t border-line" :class="{ 'bg-warn-soft': unclear.has(i) }">
            <td v-for="(h, c) in header" :key="h" class="p-0.5" :class="WIDTH[h] ?? 'min-w-36'">
              <input v-model="r[c]" :class="input" :title="r[c]" :aria-label="`${label(h)} ${r[1] || i + 1}`" @change="commit" />
            </td>
            <td class="pr-1 text-center">
              <button type="button" class="grid size-8 place-items-center rounded-full text-muted hover:bg-bad-soft hover:text-bad" :aria-label="`${$t('roster.remove')} ${r[1] || r[0]}`" @click="removeRow(i)"><Icon name="trash" :size="15" /></button>
            </td>
          </tr>
          <tr v-if="rows.length < 2"><td :colspan="header.length + 1" class="p-4 text-center text-sm text-muted">{{ $t('roster.empty') }}</td></tr>
        </tbody>
      </table>
    </div>
    <div v-if="!asText" class="mt-2 flex items-center gap-3 text-sm">
      <button type="button" class="inline-flex items-center gap-1 font-semibold text-accent-strong hover:underline" @click="addRow"><Icon name="plus" :size="16" />{{ $t('roster.add') }}</button>
      <span v-if="unclear.size" class="text-warn">{{ $t('roster.unclearNote') }}</span>
      <span class="ml-auto text-muted">{{ $t('roster.count', { n: Math.max(0, rows.length - 1) }) }}</span>
    </div>
  </div>
</template>
