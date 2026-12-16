<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

/**
 * Two photos of the same place with a wipe between them: "before" on the left,
 * "after" on the right. The wipe drifts left and right on its own until the
 * visitor grabs it, then it stays where they put it. Slot content (scrim, copy)
 * sits above the photos and above the wipe line.
 */
const props = withDefaults(
  defineProps<{
    beforeSrc: string
    afterSrc: string
    beforeAlt: string
    afterAlt: string
    /** Accessible name of the drag handle. */
    handleLabel: string
    beforeSrcset?: string
    afterSrcset?: string
    /** Middle of the drift, 0 = all after, 100 = all before. */
    start?: number
    /** How far either side of `start` the drift travels, in percent. */
    sway?: number
    /** Seconds for one full left-right-left pass. */
    period?: number
    /** Set true to start the drift (e.g. once the page intro is done). */
    play?: boolean
  }>(),
  { beforeSrcset: undefined, afterSrcset: undefined, start: 50, sway: 28, period: 18, play: false },
)

const root = ref<HTMLElement | null>(null)
const pos = ref(props.start)
const dragging = ref(false)
const drifting = ref(false)

let frame = 0
let lastFrame = 0
let elapsed = 0
let taken = false
let visible = true

function clamp(n: number): number {
  return Math.min(100, Math.max(0, n))
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

function stopDrift() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  lastFrame = 0
  drifting.value = false
}

function tick(now: number) {
  if (lastFrame) elapsed += now - lastFrame
  lastFrame = now

  const turn = (elapsed / (props.period * 1000)) * Math.PI * 2

  pos.value = clamp(props.start + props.sway * Math.sin(turn))
  frame = requestAnimationFrame(tick)
}

function startDrift() {
  if (taken || frame || !props.play || !visible) return

  if (reducedMotion()) {
    pos.value = props.start

    return
  }

  drifting.value = true
  frame = requestAnimationFrame(tick)
}

/** The visitor touched the wipe: it is theirs from now on. */
function takeOver() {
  taken = true
  stopDrift()
}

function moveTo(clientX: number) {
  const el = root.value

  if (!el) return

  const box = el.getBoundingClientRect()

  if (box.width <= 0) return

  pos.value = clamp(((clientX - box.left) / box.width) * 100)
}

/** Links and buttons in the slot keep their own clicks; the handle does not. */
function isSlotControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false

  const hit = target.closest('a[href], button, input, select, textarea')

  return hit !== null && !hit.classList.contains('ba-handle')
}

function onPointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' && event.button !== 0) return

  if (isSlotControl(event.target)) return

  takeOver()
  dragging.value = true
  root.value?.setPointerCapture(event.pointerId)
  moveTo(event.clientX)
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return
  moveTo(event.clientX)
}

function endDrag(event: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  root.value?.releasePointerCapture(event.pointerId)
}

function onKeydown(event: KeyboardEvent) {
  const step = event.shiftKey ? 10 : 2

  const next = {
    ArrowLeft: pos.value - step,
    ArrowDown: pos.value - step,
    ArrowRight: pos.value + step,
    ArrowUp: pos.value + step,
    PageDown: pos.value - 20,
    PageUp: pos.value + 20,
    Home: 0,
    End: 100,
  }[event.key]

  if (next === undefined) return

  event.preventDefault()
  takeOver()
  pos.value = clamp(next)
}

/** No point animating a hidden tab or a hero that has been scrolled past. */
function onVisibility() {
  if (document.hidden) {
    stopDrift()

    return
  }

  startDrift()
}

let watcher: IntersectionObserver | null = null

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibility)

  if ('IntersectionObserver' in window && root.value) {
    watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting

          if (visible) startDrift()
          else stopDrift()
        }
      },
      { threshold: 0.05 },
    )
    watcher.observe(root.value)
  }

  startDrift()
})

watch(() => props.play, startDrift)

onBeforeUnmount(() => {
  stopDrift()
  watcher?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <div
    ref="root"
    class="ba"
    :class="{ 'is-dragging': dragging, 'is-drifting': drifting }"
    :style="{ '--ba-pos': `${pos}%` }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="endDrag"
    @pointercancel="endDrag"
  >
    <img
      class="ba-img"
      :src="afterSrc"
      :srcset="afterSrcset"
      sizes="100vw"
      :alt="afterAlt"
      fetchpriority="high"
      draggable="false"
    />
    <div class="ba-clip">
      <img
        class="ba-img"
        :src="beforeSrc"
        :srcset="beforeSrcset"
        sizes="100vw"
        :alt="beforeAlt"
        fetchpriority="high"
        draggable="false"
      />
    </div>

    <div class="ba-scrim">
      <slot name="scrim" />
    </div>

    <div class="ba-line" aria-hidden="true" />

    <button
      type="button"
      class="ba-handle"
      role="slider"
      :aria-label="handleLabel"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(pos)"
      @keydown="onKeydown"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10.5 7.5 6 12l4.5 4.5M13.5 7.5 18 12l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <div class="ba-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ba {
  position: relative;
  z-index: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: var(--ba-min-h, 220px);
  overflow: hidden;
  background: #140F0D;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}
.ba-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 55%;
  pointer-events: none;
}
.ba-clip {
  position: absolute;
  inset: 0;
  clip-path: inset(0 calc(100% - var(--ba-pos)) 0 0);
  will-change: clip-path;
}
/* Full-bleed layer over both photos, e.g. a scrim that keeps copy readable. */
.ba-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.ba-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--ba-pos);
  z-index: 2;
  width: 2px;
  margin-left: -1px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.28), 0 0 22px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}
.ba-handle {
  position: absolute;
  top: var(--ba-handle-top, 50%);
  left: var(--ba-pos);
  z-index: 2;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  margin: -23px 0 0 -23px;
  padding: 0;
  border: 2px solid rgba(255, 255, 255, 0.92);
  border-radius: 50%;
  background: rgba(20, 15, 13, 0.62);
  color: #FFFFFF;
  cursor: ew-resize;
  touch-action: none;
  backdrop-filter: blur(3px);
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.45);
}
.ba-handle svg { width: 26px; height: 26px; }
.ba-handle:hover { background: rgba(240, 112, 90, 0.9); }
.ba-handle:focus-visible { outline: 3px solid #FF9580; outline-offset: 3px; }
.is-dragging .ba-handle { background: rgba(240, 112, 90, 0.92); transform: scale(1.04); }
/* Keyboard nudges glide; dragging and the drift are already frame by frame. */
.ba:not(.is-dragging):not(.is-drifting) .ba-clip { transition: clip-path 140ms ease-out; }
.ba-handle { transition: background-color 140ms ease, transform 120ms ease; }
.ba:not(.is-dragging):not(.is-drifting) .ba-line { transition: left 140ms ease-out; }
.ba:not(.is-dragging):not(.is-drifting) .ba-handle {
  transition: left 140ms ease-out, background-color 140ms ease, transform 120ms ease;
}
/* Copy sits above the wipe line so the line passes behind the words. */
.ba-content {
  position: relative;
  z-index: 3;
  width: 100%;
  touch-action: pan-y;
}
@media (prefers-reduced-motion: reduce) {
  .ba-clip,
  .ba-line,
  .ba-handle { transition: none !important; }
}
</style>
