<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import * as pdfjs from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import Icon from './Icon.vue'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

const props = defineProps<{ url: string; name?: string }>()
const { t } = useI18n()
const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const page = ref(1)
const numPages = ref(0)
const scale = ref(1)
const loading = ref(true)
const failed = ref('')
const fullscreen = ref(false)

let doc: pdfjs.PDFDocumentProxy | null = null
let task: pdfjs.RenderTask | null = null
let run = 0

async function closeDoc() {
  if (task) { try { task.cancel() } catch { /* already finished */ } task = null }
  if (doc) { try { await doc.destroy() } catch { /* already gone */ } doc = null }
}

async function draw(token: number) {
  if (!doc || !canvas.value) return
  if (task) { try { task.cancel() } catch { /* already finished */ } task = null }
  const pg = await doc.getPage(page.value)
  if (token !== run) return
  const base = pg.getViewport({ scale: 1 })
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const vp = pg.getViewport({ scale: scale.value * dpr })
  const c = canvas.value
  c.width = Math.floor(vp.width)
  c.height = Math.floor(vp.height)
  c.style.width = `${Math.floor(base.width * scale.value)}px`
  c.style.height = `${Math.floor(base.height * scale.value)}px`
  const ctx = c.getContext('2d')
  if (!ctx) return
  task = pg.render({ canvasContext: ctx, viewport: vp })
  try { await task.promise } catch (e) {
    if ((e as { name?: string })?.name !== 'RenderingCancelledException') throw e
  }
}

async function open(url: string) {
  const token = ++run
  loading.value = true
  failed.value = ''
  numPages.value = 0
  page.value = 1
  await closeDoc()
  try {
    // disableRange/disableStream: one plain GET, so the photo bucket needs no Range header in CORS
    const d = await pdfjs.getDocument({ url, disableRange: true, disableStream: true }).promise
    if (token !== run) { await d.destroy(); return }
    doc = d
    numPages.value = d.numPages
    const p1 = await d.getPage(1)
    const base = p1.getViewport({ scale: 1 })
    const width = stage.value?.clientWidth ?? 720
    scale.value = Math.max(0.5, Math.min(1.15, (width - 40) / base.width))
    await draw(token)
  } catch (e) {
    if (token === run) failed.value = (e as Error)?.message || ''
  } finally {
    if (token === run) loading.value = false
  }
}

async function go(delta: number) {
  const next = Math.min(numPages.value, Math.max(1, page.value + delta))
  if (next === page.value) return
  page.value = next
  const token = run
  try { await draw(token) } catch (e) { failed.value = (e as Error)?.message || '' }
}
async function zoom(direction: 1 | -1) {
  const next = Math.min(3, Math.max(0.5, scale.value * (direction === 1 ? 1.15 : 1 / 1.15)))
  if (Math.abs(next - scale.value) < 0.001) return
  scale.value = next
  const token = run
  try { await draw(token) } catch (e) { failed.value = (e as Error)?.message || '' }
}

onMounted(() => open(props.url))
watch(() => props.url, (url) => open(url))
onBeforeUnmount(() => { run++; void closeDoc() })
</script>

<template>
  <section ref="root" :class="fullscreen ? 'fixed inset-0 z-50 flex flex-col bg-canvas p-3 sm:p-5' : 'glass overflow-hidden rounded-3xl'">
    <div class="flex flex-wrap items-center gap-2 border-b border-line bg-[var(--lg-tint-2)] px-3 py-2.5">
      <div class="flex items-center gap-1.5">
        <button type="button" class="grid size-9 place-items-center rounded-md border border-line bg-surface text-[var(--ink-2)] disabled:opacity-40" :aria-label="t('sop.prevPage')" :disabled="loading || page <= 1" @click="go(-1)"><Icon name="left" :size="15" /></button>
        <span class="px-1 text-[13px] font-semibold text-[var(--ink-2)]" style="font-variant-numeric: tabular-nums">{{ page }} <span class="font-normal text-muted">/ {{ numPages || '…' }}</span></span>
        <button type="button" class="grid size-9 place-items-center rounded-md border border-line bg-surface text-[var(--ink-2)] disabled:opacity-40" :aria-label="t('sop.nextPage')" :disabled="loading || page >= numPages" @click="go(1)"><Icon name="right" :size="15" /></button>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" class="grid size-9 place-items-center rounded-md border border-line bg-surface text-[var(--ink-2)] disabled:opacity-40" :aria-label="t('sop.zoomOut')" :disabled="loading || scale <= 0.5" @click="zoom(-1)"><Icon name="zoomOut" :size="15" /></button>
        <span class="px-1 text-[13px] font-semibold text-[var(--ink-2)]" style="font-variant-numeric: tabular-nums">{{ Math.round(scale * 100) }}%</span>
        <button type="button" class="grid size-9 place-items-center rounded-md border border-line bg-surface text-[var(--ink-2)] disabled:opacity-40" :aria-label="t('sop.zoomIn')" :disabled="loading || scale >= 3" @click="zoom(1)"><Icon name="zoomIn" :size="15" /></button>
      </div>
      <div class="ml-auto flex flex-wrap items-center justify-end gap-1.5">
        <a :href="url" target="_blank" rel="noopener" class="btn-ghost min-h-9 px-3 text-xs no-underline"><Icon name="external" :size="14" />{{ t('sop.newTab') }}</a>
        <a :href="url" :download="name || 'sop.pdf'" class="btn-ghost min-h-9 px-3 text-xs no-underline"><Icon name="download" :size="14" />{{ t('sop.download') }}</a>
        <button type="button" class="grid size-9 place-items-center rounded-md border border-line bg-surface text-[var(--ink-2)]" :aria-label="t(fullscreen ? 'sop.expandExit' : 'sop.expand')" :aria-pressed="fullscreen" @click="fullscreen = !fullscreen"><Icon name="expand" :size="15" /></button>
      </div>
    </div>
    <div ref="stage" class="flex justify-center overflow-auto bg-surface-solid p-4 sm:p-5" :class="fullscreen ? 'flex-1 items-start' : 'min-h-[420px]'">
      <div v-if="failed" class="my-auto max-w-sm text-center text-sm text-bad" role="alert">
        {{ t('sop.pdfFailed') }}
        <span class="mt-1 block break-words text-muted">{{ failed }}</span>
      </div>
      <div v-else-if="loading" class="my-auto flex items-center gap-2 text-sm text-muted" role="status"><span class="loading-bar w-16"></span>{{ t('sop.pdfLoading') }}</div>
      <canvas v-show="!loading && !failed" ref="canvas" class="block rounded-md border border-line bg-white shadow-[0_14px_30px_-20px_rgb(28_22_20_/_0.45)]" :aria-label="name || 'SOP PDF'"></canvas>
    </div>
    <div class="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2.5 text-xs text-muted">
      <span class="min-w-0 truncate">{{ name || 'SOP.pdf' }}</span>
      <span class="shrink-0">{{ t('sop.pdfPages', { n: numPages || 0 }) }}</span>
    </div>
  </section>
</template>
