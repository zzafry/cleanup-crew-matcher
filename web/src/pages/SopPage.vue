<script setup lang="ts">
import { groupSop, isProhibition, outlineClauses, splitLead, type SopClause } from '../lib/sopGroups'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import SopOutline from '../components/SopOutline.vue'
import SopPdfViewer from '../components/SopPdfViewer.vue'
import { readBase64 } from '../lib/image'
import { orgApi, type SavedSummary } from '../lib/org'
import { readSop } from '../lib/sop'
import { toastError } from '../lib/toast'
import type { Sop } from '../lib/types'
import { useOperation } from '../stores/operation'

// M6: the organisation's safety SOP, copied once into numbered sections. Hazards and chat cite it.
const { t, d } = useI18n()
const op = useOperation()
const back = String(useRoute().query.back ?? '').startsWith('/app/operations') ? String(useRoute().query.back) : '' // only our own pages
const saved = ref<(SavedSummary & { data?: Sop; pdfUrl?: string; pdfName?: string }) | null>(null)
const draft = ref<Sop | null>(null)
const draftPdf = ref<File | null>(null)
const draftPdfUrl = ref('')
const busy = ref(0)
const msg = ref('')
const viewMode = ref<'read' | 'pdf'>('read')
const activeId = ref<string | null>(null)
const showContents = ref(false)
const copiedId = ref('')

async function load() {
  const latest = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'sop' })).items[0]
  if (!latest) { saved.value = null; return }
  const full = await orgApi<{ data: Sop; pdfUrl?: string; pdfName?: string }>('get', { kind: 'sop', id: latest.id })
  saved.value = { ...latest, data: full.data, pdfUrl: full.pdfUrl, pdfName: full.pdfName }
}

let raf = 0
let copyTimer: ReturnType<typeof setTimeout> | undefined
const shown = () => draft.value ?? saved.value?.data ?? null
const chapters = computed(() => groupSop(shown()))
const clauseTotal = computed(() => chapters.value.reduce((n, ch) => n + outlineClauses(ch).length, 0))
const pdfUrl = computed(() => {
  if (draft.value) return draftPdfUrl.value
  if (saved.value?.pdfUrl) return saved.value.pdfUrl
  const rel = saved.value?.data?.pdfUrl
  if (!rel) return ''
  if (/^(https?:|blob:|data:)/.test(rel)) return rel
  return import.meta.env.BASE_URL + rel.replace(/^\/+/, '')
})
const pdfName = computed(() => draft.value
  ? draftPdf.value?.name || 'SOP.pdf'
  : saved.value?.pdfName || saved.value?.data?.pdfUrl?.split('/').pop() || 'SOP.pdf')
const activeChapter = computed(() => {
  const id = activeId.value
  const ch = id ? chapters.value.find((c) => c.heading?.id === id || c.clauses.some((x) => x.id === id)) : null
  return ch ?? chapters.value[0] ?? null
})

function clearDraftPdf() {
  if (draftPdfUrl.value) URL.revokeObjectURL(draftPdfUrl.value)
  draftPdfUrl.value = ''
  draftPdf.value = null
}
function cancelDraft() {
  draft.value = null
  clearDraftPdf()
  msg.value = ''
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  msg.value = ''
  busy.value = 1
  clearDraftPdf()
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    draftPdf.value = f
    draftPdfUrl.value = URL.createObjectURL(f)
  }
  try {
    draft.value = await readSop(f, (s) => (busy.value = s))
    viewMode.value = 'read'
    activeId.value = null
  } catch (err) {
    clearDraftPdf()
    msg.value = (err as Error).message
    toastError(msg.value)
  }
  busy.value = 0
}
async function save() {
  if (!draft.value) return
  try {
    const body: Record<string, unknown> = { kind: 'sop', id: saved.value?.id, name: draft.value.title, data: draft.value }
    if (draftPdf.value) {
      body.pdf = await readBase64(draftPdf.value)
      body.pdfName = draftPdf.value.name
    } else {
      body.pdfRemove = true
    }
    await orgApi('save', body)
    op.sop = draft.value
    await load()
    draft.value = null
    clearDraftPdf()
    msg.value = t('sop.saved')
  } catch (err) { msg.value = (err as Error).message; toastError(msg.value) }
}
async function remove() {
  if (!saved.value || !confirm(t('dash.confirmDelete', { name: saved.value.name }))) return
  try { await orgApi('delete', { kind: 'sop', id: saved.value.id }) } catch (err) { toastError((err as Error).message); return }
  op.sop = null
  await load()
}

function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => { raf = 0; updateActive() })
}
function sectionIds(): string[] {
  const out: string[] = []
  for (const ch of chapters.value) {
    if (ch.heading) out.push(ch.heading.id)
    for (const c of ch.clauses) out.push(c.id)
  }
  return out
}
function updateActive() {
  if (viewMode.value !== 'read' || !shown()) return
  const ids = sectionIds()
  if (!ids.length) return
  let found = ids[0]
  for (const id of ids) {
    const el = document.getElementById(`sop-${id}`)
    if (!el) continue
    if (el.getBoundingClientRect().top <= 140) found = id
    else break
  }
  activeId.value = found
}
async function jumpTo(id: string) {
  if (viewMode.value === 'pdf') { viewMode.value = 'read'; await nextTick() }
  showContents.value = false
  activeId.value = id
  await nextTick()
  document.getElementById(`sop-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
async function copyClause(c: SopClause) {
  try {
    await navigator.clipboard.writeText(`SOP §${c.label}`)
    copiedId.value = c.id
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { if (copiedId.value === c.id) copiedId.value = '' }, 1600)
  } catch {
    toastError(t('toast.copyFailed'))
  }
}
function onKey(e: KeyboardEvent) {
  if (!shown() || viewMode.value !== 'read') return
  const tgt = e.target as HTMLElement | null
  const typing = !!tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    ;(document.getElementById('sop-search-input') as HTMLInputElement | null)?.focus()
    return
  }
  if (typing || showContents.value || !/^[1-9]$/.test(e.key)) return
  const ch = chapters.value.find((c) => c.key === e.key || c.label.startsWith(`${e.key}.`))
  const id = ch?.heading?.id ?? ch?.clauses[0]?.id
  if (id) void jumpTo(id)
}

onMounted(() => {
  load().catch((e) => toastError((msg.value = (e as Error).message)))
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
  if (raf) cancelAnimationFrame(raf)
  if (copyTimer) clearTimeout(copyTimer)
  if (draftPdfUrl.value) URL.revokeObjectURL(draftPdfUrl.value)
})
watch([() => shown(), viewMode], async () => {
  await nextTick()
  if (viewMode.value === 'read') updateActive()
})
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-5">
    <header class="rise">
      <RouterLink v-if="back" :to="back" class="btn-ghost mb-3 min-h-10 text-sm"><Icon name="left" :size="16" />{{ $t('sop.backToOp') }}</RouterLink>
      <h1 class="text-3xl font-bold tracking-normal">{{ $t('sop.title') }}</h1>
      <p class="mt-2 max-w-[70ch] text-ink">{{ $t('sop.lead') }}</p>
    </header>

    <!-- one card: no SOP yet / checking a new copy / the SOP in use -->
    <div class="rise rounded-3xl p-5 shadow-sm" style="--i: 1" :class="draft ? 'glass ring-2 ring-[var(--accent)]' : saved ? 'bg-ok-soft' : 'glass'">
      <div class="flex flex-wrap items-center gap-3">
        <span class="grid size-11 shrink-0 place-items-center rounded-2xl" :class="draft ? 'bg-accent-soft text-accent-strong' : saved ? 'bg-ok text-white' : 'bg-surface-solid text-muted'">
          <Icon :name="draft ? 'alert' : saved ? 'check' : 'upload'" :size="20" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold uppercase tracking-wide" :class="draft ? 'text-accent-strong' : saved ? 'text-ok' : 'text-muted'">{{ $t(draft ? 'sop.stateCheck' : saved ? 'sop.stateActive' : 'sop.stateNone') }}</p>
          <p class="font-bold">{{ draft ? draft.title : saved ? saved.name : $t('sop.addTitle') }}</p>
          <p class="text-sm text-muted">
            <template v-if="draft">{{ $t('sop.previewLead') }}</template>
            <template v-else-if="saved">{{ $t('sop.summary', { c: chapters.length, n: clauseTotal }) }} · {{ d(new Date(saved.updated * 1000), { dateStyle: 'medium' } as never) }} · {{ saved.updated_by }}</template>
            <template v-else>{{ $t('sop.uploadLead') }}</template>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="draft" class="btn-primary" @click="save"><Icon name="check" :size="16" />{{ $t('sop.save') }}</button>
          <button v-if="draft" class="btn-ghost" @click="cancelDraft">{{ $t('sop.cancel') }}</button>
          <label v-if="!draft" class="cursor-pointer" :class="[saved ? 'btn-ghost' : 'btn-primary', { 'pointer-events-none opacity-60': busy }]">
            <Icon name="upload" :size="16" />{{ busy ? $t('sop.reading', { s: busy }) : saved ? $t('sop.replace') : $t('sop.upload') }}
            <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onFile" />
          </label>
          <a v-if="saved && !draft && pdfUrl" class="btn-ghost no-underline" :href="pdfUrl" :download="pdfName">
            <Icon name="download" :size="16" />{{ $t('sop.download') }}
          </a>
          <button v-if="saved && !draft" class="btn-ghost text-bad" @click="remove"><Icon name="trash" :size="16" />{{ $t('saved.delete') }}</button>
        </div>
      </div>
      <p v-if="msg" class="mt-3 rounded-xl bg-surface-solid px-3 py-2 text-sm" role="status">{{ msg }}</p>
    </div>

    <template v-if="shown() && chapters.length">
      <div class="rise inline-flex gap-1 rounded-[10px] border border-line bg-[var(--lg-tint-2)] p-[3px]" role="tablist" :aria-label="$t('sop.title')">
        <button type="button" role="tab" :aria-selected="viewMode === 'read'" class="inline-flex min-h-[38px] items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors" :class="viewMode === 'read' ? 'bg-surface text-ink shadow-[var(--shadow)]' : 'text-muted hover:text-ink'" style="font-family: var(--font-display)" @click="viewMode = 'read'">
          <Icon name="fileText" :size="15" />{{ $t('sop.read') }}
        </button>
        <button type="button" role="tab" :aria-selected="viewMode === 'pdf'" class="inline-flex min-h-[38px] items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors" :class="viewMode === 'pdf' ? 'bg-surface text-ink shadow-[var(--shadow)]' : 'text-muted hover:text-ink'" style="font-family: var(--font-display)" @click="viewMode = 'pdf'">
          <Icon name="fileText" :size="15" />{{ $t('sop.originalPdf') }}
        </button>
      </div>

      <!-- Read view -->
      <div v-if="viewMode === 'read'" class="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]" style="--i: 2">
        <nav class="glass hidden h-max rounded-3xl p-4 lg:sticky lg:top-4 lg:block" :aria-label="$t('sop.contents')">
          <SopOutline :chapters="chapters" :active-id="activeId" @jump="jumpTo" />
        </nav>
        <article class="glass rounded-3xl p-6">
          <div v-for="(ch, i) in chapters" :id="`sop-ch-${ch.key}`" :key="ch.key" class="scroll-mt-4" :class="i ? 'mt-6' : ''">
            <div class="flex items-center gap-2.5 border-b-2 border-ink pb-2.5">
              <span class="rounded-md bg-accent px-2 py-0.5 text-sm font-bold text-on-accent" style="font-family: var(--font-display); font-variant-numeric: tabular-nums">{{ ch.label }}</span>
              <h2 class="text-xl font-bold tracking-normal">{{ ch.title || $t('sop.chapter', { n: ch.key }) }}</h2>
              <span v-if="ch.clauses.length" class="ml-auto shrink-0 text-xs font-semibold text-muted">{{ $t('sop.clausesCount', { n: ch.clauses.length }) }}</span>
            </div>
            <!-- single-section chapter (1 Purpose, 7, 8): the heading is the clause -->
            <div v-if="ch.heading && !ch.clauses.length" :id="`sop-${ch.heading.id}`" class="scroll-mt-4 whitespace-pre-line py-3 text-sm leading-relaxed text-[var(--ink-2)]">{{ ch.heading.text }}</div>
            <p v-if="ch.heading && ch.clauses.length && ch.heading.text" class="whitespace-pre-line pt-3 text-sm text-[var(--ink-2)]">{{ ch.heading.text }}</p>
            <div
              v-for="c in ch.clauses"
              :id="`sop-${c.id}`"
              :key="c.id"
              class="scroll-mt-4 border-b border-line py-3.5 last:border-0"
              :class="isProhibition(c.text) ? 'my-2 rounded-md border-b-0 border-l-4 border-[var(--handoff)] bg-warn-soft px-3.5 py-3' : ''"
            >
              <div class="flex gap-3.5">
                <div class="w-9 shrink-0 pt-0.5 text-[13px] font-bold" :class="isProhibition(c.text) ? 'text-[var(--handoff)]' : 'text-accent-strong'" style="font-family: var(--font-display); font-variant-numeric: tabular-nums">{{ c.label }}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2.5">
                    <h3 class="text-base font-semibold">{{ c.title }}</h3>
                    <button type="button" class="ml-auto hidden min-h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-xs font-semibold text-[var(--ink-2)] transition-colors hover:bg-surface-solid sm:inline-flex" style="font-family: var(--font-display)" @click="copyClause(c)">
                      <Icon name="copy" :size="13" />{{ copiedId === c.id ? $t('sop.copied') : $t('sop.copyClause', { id: c.label }) }}
                    </button>
                  </div>
                  <p class="mt-1 whitespace-pre-line text-sm leading-relaxed" :class="isProhibition(c.text) ? 'text-[var(--warn-ink)]' : 'text-[var(--ink-2)]'">
                    <strong v-if="splitLead(c.text).lead" class="font-bold text-ink">{{ splitLead(c.text).lead }}</strong>{{ splitLead(c.text).rest }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- Original PDF view -->
      <div v-else class="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]" style="--i: 2">
        <nav class="glass hidden h-max rounded-3xl p-4 lg:sticky lg:top-4 lg:block" :aria-label="$t('sop.contents')">
          <SopOutline :chapters="chapters" :active-id="activeId" @jump="jumpTo" />
        </nav>
        <div class="min-w-0">
          <SopPdfViewer v-if="pdfUrl" :url="pdfUrl" :name="pdfName" />
          <div v-else class="glass rounded-3xl p-6">
            <span class="grid size-11 place-items-center rounded-2xl bg-surface-solid text-muted"><Icon name="fileText" :size="20" /></span>
            <h2 class="mt-3 text-lg font-bold">{{ $t('sop.pdfNone') }}</h2>
            <p class="mt-1 max-w-[60ch] text-sm text-muted">{{ $t('sop.pdfNoneHint') }}</p>
          </div>
          <p v-if="pdfUrl" class="mt-3 flex items-start gap-2 rounded-xl border border-line bg-[var(--lg-tint)] px-3.5 py-3 text-sm text-[var(--ink-2)]">
            <Icon name="alert" :size="16" class="mt-0.5" /><span>{{ $t('sop.readOnlyNote') }}</span>
          </p>
        </div>
      </div>

      <!-- phone: sticky Contents button + drawer -->
      <template v-if="viewMode === 'read'">
        <button type="button" class="sticky bottom-3 z-20 mt-4 flex w-full items-center gap-2 rounded-xl border border-line bg-[var(--lg-bar)] px-3.5 py-2.5 text-sm font-semibold text-ink shadow-[var(--lg-shadow)] lg:hidden" style="font-family: var(--font-display)" @click="showContents = true">
          <Icon name="list" :size="16" /><span>{{ $t('sop.contents') }}</span>
          <span class="ml-auto truncate text-xs font-normal text-muted">{{ activeChapter ? `${activeChapter.label} ${activeChapter.title || $t('sop.chapter', { n: activeChapter.key })}` : '' }}</span>
          <Icon name="chevron" :size="15" />
        </button>
        <div v-if="showContents" class="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" :aria-label="$t('sop.contents')">
          <button type="button" class="absolute inset-0 bg-ink/30" :aria-label="$t('sop.closeContents')" @click="showContents = false"></button>
          <div class="glass absolute inset-x-0 bottom-0 max-h-[82vh] overflow-auto rounded-t-3xl p-4 pb-6">
            <button type="button" class="absolute right-3 top-3 grid size-9 place-items-center rounded-md border border-line bg-surface text-ink" :aria-label="$t('sop.closeContents')" @click="showContents = false"><Icon name="x" :size="16" /></button>
            <SopOutline :chapters="chapters" :active-id="activeId" @jump="jumpTo" />
          </div>
        </div>
      </template>
    </template>
  </section>
</template>
