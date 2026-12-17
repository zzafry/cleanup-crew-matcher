<script setup lang="ts">
import { sectionLabel } from '../lib/briefing'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import { orgApi, type SavedSummary } from '../lib/org'
import { readSop } from '../lib/sop'
import { toastError } from '../lib/toast'
import type { Sop } from '../lib/types'
import { useOperation } from '../stores/operation'

// M6: the organisation's safety SOP, copied once into numbered sections. Hazards and chat cite it.
const { t, d } = useI18n()
const op = useOperation()
const back = String(useRoute().query.back ?? '').startsWith('/app/operations') ? String(useRoute().query.back) : '' // only our own pages
const saved = ref<(SavedSummary & { data?: Sop }) | null>(null)
const draft = ref<Sop | null>(null)
const draftFile = ref<File | null>(null) // the uploaded original, stored with the SOP when it is saved
const busy = ref(0)
const msg = ref('')

async function load() {
  const latest = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'sop' })).items[0]
  saved.value = latest ? { ...latest, data: (await orgApi<{ data: Sop }>('get', { kind: 'sop', id: latest.id })).data } : null
}
onMounted(() => load().catch((e) => toastError((msg.value = (e as Error).message))))

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  msg.value = ''
  busy.value = 1
  try { draft.value = await readSop(f, (s) => (busy.value = s)); draftFile.value = f } catch (err) { msg.value = (err as Error).message; toastError(msg.value) }
  busy.value = 0
}
// Keep the original file (Figma "Original PDF"): a presigned POST to the private bucket, limited by S3 to 10 MB
async function storeOriginal(f: File): Promise<Pick<Sop, 'fileKey' | 'fileName'>> {
  const ext = (f.name.split('.').pop() ?? '').toLowerCase().replace('jpeg', 'jpg')
  const up = await orgApi<{ key: string; url: string; fields: Record<string, string> }>('sop_file_upload', { ext })
  const form = new FormData()
  for (const [k, v] of Object.entries(up.fields)) form.append(k, v)
  form.append('file', f)
  const res = await fetch(up.url, { method: 'POST', body: form })
  if (!res.ok) throw new Error(t('sop.noOriginal'))
  return { fileKey: up.key, fileName: f.name }
}
async function save() {
  if (!draft.value) return
  try {
    if (draftFile.value) {
      msg.value = t('sop.fileSaving')
      try { Object.assign(draft.value, await storeOriginal(draftFile.value)) } catch (err) { toastError((err as Error).message) } // the sections still save
    }
    await orgApi('save', { kind: 'sop', id: saved.value?.id, name: draft.value.title, data: draft.value })
    op.sop = draft.value
    await load()
    draft.value = null
    draftFile.value = null
    msg.value = t('sop.saved')
  } catch (err) { msg.value = (err as Error).message; toastError(msg.value) }
}
async function remove() {
  if (!saved.value || !confirm(t('dash.confirmDelete', { name: saved.value.name }))) return
  try { await orgApi('delete', { kind: 'sop', id: saved.value.id }) } catch (err) { toastError((err as Error).message); return }
  op.sop = null
  await load()
}
const shown = () => draft.value ?? saved.value?.data ?? null
// Read view (Figma): chapters (1, 2.0 ...) carry a coral badge, clauses sit under them; "Find a clause" filters both
const tab = ref<'read' | 'original'>('read')
const q = ref('')
const isChapter = (id: string) => /^\d+(\.0)?$/.test(id.trim().replace(/^§\s*/, ''))
const matches = computed(() => {
  const sections = shown()?.sections ?? []
  const needle = q.value.trim().toLowerCase()
  return needle ? sections.filter((x) => `${x.id} ${x.title} ${x.text}`.toLowerCase().includes(needle)) : sections
})
const copiedId = ref('')
async function copyClause(x: { id: string; title: string; text: string }) {
  try { await navigator.clipboard.writeText(`SOP ${sectionLabel(x.id)} ${x.title}: ${x.text}`) } catch { toastError(t('toast.copyFailed')); return }
  copiedId.value = x.id
  setTimeout(() => { if (copiedId.value === x.id) copiedId.value = '' }, 1500)
}
const fileUrl = ref('')
async function openOriginal(download = false) {
  const d = saved.value?.data
  if (!d?.fileKey) return
  try {
    const { url } = await orgApi<{ url: string }>('sop_file_url', { key: d.fileKey, name: d.fileName, download })
    if (download) window.location.href = url
    else { fileUrl.value = url; tab.value = 'original' }
  } catch (err) { toastError((err as Error).message) }
}
const isPdf = computed(() => /\.pdf$/i.test(saved.value?.data?.fileKey ?? ''))
const isImage = computed(() => /\.(jpg|png)$/i.test(saved.value?.data?.fileKey ?? ''))
const jump = (id: string) => document.getElementById(`sop-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
</script>

<template>
  <section class="mx-auto max-w-6xl space-y-5">
    <header>
      <RouterLink v-if="back" :to="back" class="btn-ghost mb-3 min-h-10"><Icon name="left" :size="16" />{{ $t('sop.backToOp') }}</RouterLink>
      <h1 class="page-title !text-[clamp(1.9rem,3vw,2.4rem)]">{{ $t('sop.title') }}</h1>
      <p class="mt-2 max-w-[62ch] text-[var(--ink-2)]">{{ $t('sop.lead') }}</p>
    </header>

    <!-- one card: no SOP yet / checking a new copy / the SOP in use -->
    <div class="rounded-[20px] p-5" :class="draft ? 'glass ring-2 ring-[var(--accent)]' : saved ? 'border border-[color-mix(in_srgb,var(--ok)_25%,transparent)] bg-ok-soft' : 'glass'">
      <div class="flex flex-wrap items-center gap-4">
        <span class="grid size-11 shrink-0 place-items-center rounded-xl" :class="draft ? 'bg-accent-soft text-accent-strong' : saved ? 'bg-ok text-white' : 'bg-surface-solid text-muted'">
          <Icon :name="draft ? 'alert' : saved ? 'check' : 'upload'" :size="20" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="eyebrow" :class="draft ? '!text-accent-strong' : saved ? '!text-ok' : ''">{{ $t(draft ? 'sop.stateCheck' : saved ? 'sop.stateActive' : 'sop.stateNone') }}</p>
          <p class="font-bold text-ink">{{ draft ? draft.title : saved ? saved.name : $t('sop.addTitle') }}</p>
          <p class="text-sm text-[var(--ink-2)]">
            <template v-if="draft">{{ $t('sop.previewLead') }}</template>
            <template v-else-if="saved">{{ $t('sop.sections', { n: saved.data?.sections.length ?? 0 }) }} · {{ d(new Date(saved.updated * 1000), { dateStyle: 'medium' } as never) }} · {{ saved.updated_by }}</template>
            <template v-else>{{ $t('sop.uploadLead') }}</template>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="draft" class="btn-primary" @click="save"><Icon name="check" :size="16" />{{ $t('sop.save') }}</button>
          <button v-if="draft" class="btn-ghost" @click="draft = null; draftFile = null">{{ $t('sop.cancel') }}</button>
          <label v-if="!draft" class="cursor-pointer" :class="[saved ? 'btn-ghost' : 'btn-primary', { 'pointer-events-none opacity-60': busy }]">
            <Icon name="upload" :size="16" />{{ busy ? $t('sop.reading', { s: busy }) : saved ? $t('sop.replace') : $t('sop.upload') }}
            <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onFile" />
          </label>
          <button v-if="saved?.data?.fileKey && !draft" class="btn-ghost" @click="openOriginal(true)"><Icon name="upload" :size="16" class="rotate-180" />{{ $t('sop.download') }}</button>
          <button v-if="saved && !draft" class="btn-ghost text-bad" @click="remove"><Icon name="trash" :size="16" />{{ $t('saved.delete') }}</button>
        </div>
      </div>
      <p v-if="msg" class="mt-3 rounded-xl bg-surface px-3 py-2 text-sm" role="status">{{ msg }}</p>
    </div>

    <template v-if="shown()">
      <div v-if="saved && !draft" class="inline-flex gap-1 rounded-[16px] border border-line bg-surface p-1" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'read'" class="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold" :class="tab === 'read' ? 'bg-[var(--surface-solid)] text-ink' : 'text-muted hover:text-ink'" @click="tab = 'read'">
          <Icon name="file" :size="15" />{{ $t('sop.read') }} <span class="text-xs font-normal text-muted">{{ $t('sop.sections', { n: shown()!.sections.length }) }}</span>
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'original'" class="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold" :class="tab === 'original' ? 'bg-[var(--surface-solid)] text-ink' : 'text-muted hover:text-ink'" @click="openOriginal()">
          <Icon name="right" :size="15" />{{ $t('sop.original') }}
        </button>
      </div>

      <!-- Original file -->
      <div v-if="tab === 'original' && saved && !draft" class="glass overflow-hidden rounded-[20px]">
        <p v-if="!saved.data?.fileKey" class="p-6 text-sm text-muted">{{ $t('sop.noOriginal') }}</p>
        <iframe v-else-if="fileUrl && isPdf" :src="fileUrl" :title="saved.name" class="h-[75vh] w-full" />
        <img v-else-if="fileUrl && isImage" :src="fileUrl" :alt="saved.name" class="mx-auto max-h-[75vh]" />
        <div v-else-if="fileUrl" class="p-6"><a :href="fileUrl" target="_blank" rel="noopener" class="btn-primary">{{ $t('sop.download') }}</a></div>
      </div>

      <!-- Read view: contents with search, then the clauses -->
      <div v-else class="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] [&>*]:min-w-0">
        <nav class="glass h-max rounded-[20px] p-4 lg:sticky lg:top-4" :aria-label="$t('sop.contents')">
          <p class="eyebrow">{{ $t('sop.contents') }}</p>
          <label class="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3">
            <Icon name="list" :size="15" class="text-muted" /><span class="sr-only">{{ $t('sop.find') }}</span>
            <input v-model="q" type="search" :placeholder="$t('sop.find')" class="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none" />
          </label>
          <ol class="mt-3 max-h-72 space-y-0.5 overflow-auto text-sm lg:max-h-[60vh]">
            <li v-for="x in matches" :key="x.id + x.title">
              <a :href="`#sop-${x.id}`" class="flex gap-2 rounded-lg py-1.5 hover:bg-[var(--surface-solid)]" :class="isChapter(x.id) ? 'px-2 font-semibold text-ink' : 'pl-6 pr-2 text-[var(--ink-2)]'" @click.prevent="jump(x.id)">
                <b class="w-9 shrink-0 text-accent-strong">{{ sectionLabel(x.id) }}</b><span class="truncate">{{ x.title }}</span>
              </a>
            </li>
            <li v-if="!matches.length" class="px-2 py-1.5 text-muted">{{ $t('sop.noMatch', { q }) }}</li>
          </ol>
        </nav>
        <article class="glass rounded-[20px] p-5 sm:p-7">
          <h2 class="text-xl font-semibold text-ink">{{ shown()!.title }}</h2>
          <section v-for="x in matches" :id="`sop-${x.id}`" :key="x.id + x.title" class="scroll-mt-4"
                   :class="isChapter(x.id) ? 'mt-8 border-b-2 border-ink pb-2' : 'mt-4 border-b border-line pb-4'">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <h3 v-if="isChapter(x.id)" class="flex items-center gap-3 text-xl font-semibold text-ink"><span class="rounded-md bg-accent px-2 py-0.5 text-sm font-bold text-on-accent">{{ sectionLabel(x.id) }}</span>{{ x.title }}</h3>
              <h3 v-else class="flex gap-4 font-semibold text-ink"><span class="w-9 shrink-0 text-sm font-bold text-accent-strong">{{ sectionLabel(x.id) }}</span>{{ x.title }}</h3>
              <button type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-accent-strong hover:border-line-strong" @click="copyClause(x)">
                <Icon name="copy" :size="13" />{{ copiedId === x.id ? $t('copied') : $t('sop.copyClause', { id: sectionLabel(x.id) }) }}
              </button>
            </div>
            <p v-if="x.text" class="mt-2 whitespace-pre-line text-[var(--ink-2)]" :class="isChapter(x.id) ? '' : 'sm:pl-13'">{{ x.text }}</p>
          </section>
        </article>
      </div>
    </template>
  </section>
</template>
