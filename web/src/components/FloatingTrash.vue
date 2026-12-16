<script setup lang="ts">
// Decorative flood-debris silhouettes that drift in the empty side gutters of a
// section. Purely ornamental: aria-hidden, pointer-events none, hidden by a
// container query when the gutter is too narrow to hold it, and frozen by the
// global prefers-reduced-motion rule in style.css.
//
// Usage: place inside a `position: relative` section and set `--trash-keepout`
// to the width of that section's content column so the art stays clear of text.
//
// Glyphs are solid fills on a 32x32 grid. Inner sub-paths (bottle label, can
// band, box seam, tyre hub) are punched out by the even-odd fill rule.

const GLYPHS = {
  bottle: [
    'M13.4 2.6h5.2v3.4h-5.2z',
    'M13.6 6.4h4.8v1.9c0 1.6 3.2 2.7 3.2 5.8v12a3 3 0 0 1-3 3h-5.2a3 3 0 0 1-3-3v-12c0-3.1 3.2-4.2 3.2-5.8zm-2.2 9.9v4.4h9.2v-4.4z',
  ],
  can: [
    'M11.2 4.2h9.6v3h-9.6z',
    'M9.6 7.8h12.8v17.6a3.2 3.2 0 0 1-3.2 3.2h-6.4a3.2 3.2 0 0 1-3.2-3.2zm1.2 5.6v3.6h10.4v-3.6z',
  ],
  bag: [
    'M16 2.8a5.1 5.1 0 0 1 5.1 5.1v1.5h-2.7V7.9a2.4 2.4 0 0 0-4.8 0v1.5h-2.7V7.9A5.1 5.1 0 0 1 16 2.8z',
    'M6.4 10.4h19.2l-1.7 14.4c-.3 2.6-2.3 4.4-4.9 4.4h-6c-2.6 0-4.6-1.8-4.9-4.4z',
  ],
  box: [
    'M8.8 5.4h14.4l4.4 6.4H4.4z',
    'M4.4 12.8h23.2v13.6a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2zm10.8 0v15.8h1.6V12.8z',
  ],
  paper: [
    'm15.4 2.6 5.4 2.8 4.9 1.2-1.4 4.8 2.5 4.3-4.4 2.6-2.4 4.6-5-1.1-4.8 1.6-.5-5.2-3.9-3.1 3.3-3.8.3-5.3 5.1 1z',
  ],
  tyre: [
    'M16 3.2a12.8 12.8 0 1 0 0 25.6 12.8 12.8 0 0 0 0-25.6zm0 7.4a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8z',
  ],
  cup: [
    'M20.9 1.6h2.3l-1.6 4h-2.3z',
    'M7.2 5.4h17.6l-1 4.2H8.2z',
    'M9.3 10.8h13.4l-2 16a2.8 2.8 0 0 1-2.8 2.5h-3.8a2.8 2.8 0 0 1-2.8-2.5zm1.2 4.8.5 3.8h10l.5-3.8z',
  ],
  plank: [
    'm3.2 18.2 20.4-8.5 2.3 2.7 2.9 2.2-20.4 8.5z',
  ],
} as const

type Slot = {
  glyph: keyof typeof GLYPHS
  top: string
  inset: string
  size: number
  duration: number
  delay: number
  spin: number
  accent?: boolean
}

const LEFT: Slot[] = [
  { glyph: 'bottle', top: '8%', inset: '12%', size: 64, duration: 9.5, delay: 0, spin: -7 },
  { glyph: 'bag', top: '29%', inset: '50%', size: 60, duration: 11, delay: -2.4, spin: 6, accent: true },
  { glyph: 'tyre', top: '53%', inset: '14%', size: 62, duration: 13, delay: -1.2, spin: -5 },
  { glyph: 'paper', top: '75%', inset: '52%', size: 52, duration: 8.5, delay: -3.6, spin: 9 },
]

const RIGHT: Slot[] = [
  { glyph: 'can', top: '11%', inset: '46%', size: 54, duration: 10.5, delay: -1.8, spin: 8 },
  { glyph: 'box', top: '31%', inset: '11%', size: 68, duration: 12.5, delay: -3, spin: -6 },
  { glyph: 'cup', top: '57%', inset: '50%', size: 56, duration: 9, delay: -0.6, spin: 7, accent: true },
  { glyph: 'plank', top: '79%', inset: '12%', size: 66, duration: 11.5, delay: -4.2, spin: -8 },
]

function style(slot: Slot) {
  return {
    top: slot.top,
    left: slot.inset,
    '--size': `${slot.size}px`,
    '--dur': `${slot.duration}s`,
    '--delay': `${slot.delay}s`,
    '--spin': `${slot.spin}deg`,
  }
}
</script>

<template>
  <div class="trash-layer" aria-hidden="true">
    <div
      v-for="col in ([{ side: 'left', slots: LEFT }, { side: 'right', slots: RIGHT }] as const)"
      :key="col.side"
      class="trash-col"
      :class="`trash-col--${col.side}`"
    >
      <div class="trash-items">
        <div
          v-for="(slot, idx) in col.slots"
          :key="`${col.side}-${idx}`"
          class="trash"
          :class="{ 'is-accent': slot.accent }"
          :style="style(slot)"
        >
          <svg viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd">
            <path v-for="d in GLYPHS[slot.glyph]" :key="d" :d="d" />
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.trash-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}
/* Each column is the gutter left over beside the section's content column. */
.trash-col {
  container-type: inline-size;
  position: absolute;
  top: 0;
  bottom: 0;
  width: max(0px, calc((100% - var(--trash-keepout, 960px)) / 2 - 16px));
}
.trash-col--left { left: 0; }
.trash-col--right { right: 0; }
.trash-items {
  position: absolute;
  inset: 0;
  display: none;
}
/* Nothing is drawn until the gutter is wide enough to hold it clear of text. */
@container (min-width: 96px) {
  .trash-items { display: block; }
}
.trash {
  position: absolute;
  /* Capped at 44% of the gutter so a glyph at the innermost slot (52%) still
     ends inside the gutter on narrower screens. */
  width: min(var(--size), 44cqw);
  aspect-ratio: 1;
  color: var(--trash-ink, color-mix(in oklab, var(--ink) 42%, transparent));
  animation: trash-bob var(--dur) ease-in-out var(--delay) infinite alternate;
}
.trash.is-accent { color: var(--trash-ink-accent, color-mix(in oklab, var(--accent) 60%, transparent)); }
.trash svg {
  width: 100%;
  height: 100%;
  animation: trash-spin calc(var(--dur) * 1.6) ease-in-out var(--delay) infinite alternate;
}
@keyframes trash-bob {
  from { transform: translate3d(0, -11px, 0); }
  to { transform: translate3d(6px, 13px, 0); }
}
@keyframes trash-spin {
  from { transform: rotate(calc(var(--spin) * -1)); }
  to { transform: rotate(var(--spin)); }
}
@media (prefers-reduced-motion: reduce) {
  .trash-layer { display: none; }
}
</style>
