<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'

// "How it works" as a sliding row: the step in the middle is big and in front, its neighbours smaller behind it.
// Arrows at the sides, dots below, swipe on phones and trackpads. No looping: the arrows stop at the first/last step.
const props = defineProps<{ steps: { t: string; d: string }[]; icons: string[] }>()
const at = ref(0)
const go = (i: number) => (at.value = Math.min(props.steps.length - 1, Math.max(0, i)))

// Swipes follow the fingers (trackpad or touch): the row moves by `drag` pixels while swiping, then snaps to
// the nearest step. Small trackpad signals are added up, so a normal-speed swipe works, not only a fast flick.
const view = ref<HTMLElement>()
const drag = ref(0)
const dragging = ref(false)
const stepPx = () => { const c = view.value?.querySelectorAll<HTMLElement>('.carousel-card'); return c && c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 300 }
// where the row is right now, in steps (fractional while swiping): each card's size and fade follow it live
let step = 300
const pos = computed(() => at.value - drag.value / step)
function cardStyle(i: number) {
  const d = Math.min(1, Math.abs(i - pos.value))
  return { transform: `scale(${1 - 0.16 * d})`, opacity: 1 - 0.55 * d }
}
function move(dx: number) {
  if (!dragging.value) step = stepPx()
  // hard stop at both ends: the row never moves before step 1 or past the last step
  drag.value = Math.min(at.value * step, Math.max(-(props.steps.length - 1 - at.value) * step, dx))
}
function settle() {
  const step = stepPx(), moved = -drag.value / step
  const by = Math.abs(drag.value) < 30 ? 0 : Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved)))
  dragging.value = false
  drag.value = 0
  go(at.value + by)
}

let wheelX = 0, wheelTimer = 0
function wheel(e: WheelEvent) {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return // up/down: let the page scroll
  e.preventDefault() // sideways: ours, so the browser's back/forward swipe does not start
  wheelX -= e.deltaX
  move(wheelX)
  dragging.value = true
  clearTimeout(wheelTimer)
  wheelTimer = window.setTimeout(() => { settle(); wheelX = 0 }, 120) // fingers lifted
}

let startX = 0, startY = 0, sideways: boolean | null = null
function touchStart(e: TouchEvent) { startX = e.touches[0].clientX; startY = e.touches[0].clientY; sideways = null }
function touchMove(e: TouchEvent) {
  const dx = e.touches[0].clientX - startX, dy = e.touches[0].clientY - startY
  if (sideways === null && Math.abs(dx) + Math.abs(dy) > 8) sideways = Math.abs(dx) > Math.abs(dy)
  if (sideways) { move(dx); dragging.value = true }
}
function touchEnd() { if (sideways) settle(); sideways = null }
</script>

<template>
  <div class="relative" role="group" aria-roledescription="carousel" :aria-label="$t('landing.howSteps')"
       @keydown.left.prevent="go(at - 1)" @keydown.right.prevent="go(at + 1)">
    <div ref="view" class="carousel py-4" @touchstart.passive="touchStart" @touchmove.passive="touchMove" @touchend.passive="touchEnd" @wheel="wheel">
      <ol class="carousel-track flex" :class="{ 'is-dragging': dragging }" :style="{ '--at': at, '--drag': `${drag}px` }">
        <li v-for="(s, i) in steps" :key="i" class="carousel-card" :class="{ 'is-on': i === at }" :style="cardStyle(i)" :aria-current="i === at ? 'step' : undefined"
            :aria-label="$t('landing.howStep', { n: i + 1, total: steps.length })" @click="go(i)">
          <div class="glass h-full rounded-3xl p-5 sm:p-6">
            <div class="flex items-center justify-between">
              <span class="font-serif text-4xl italic leading-none text-accent-strong sm:text-5xl">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Icon :name="icons[i]" :size="20" /></span>
            </div>
            <h3 class="mt-4 text-lg font-bold sm:text-xl">{{ s.t }}</h3>
            <p class="mt-1.5 text-sm text-muted sm:text-base">{{ s.d }}</p>
          </div>
        </li>
      </ol>
    </div>
    <button type="button" class="glass absolute left-0 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 sm:-left-2"
            :disabled="at === 0" :aria-label="$t('back')" @click="go(at - 1)"><Icon name="left" :size="20" /></button>
    <button type="button" class="glass absolute right-0 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 sm:-right-2"
            :disabled="at === steps.length - 1" :aria-label="$t('next')" @click="go(at + 1)"><Icon name="right" :size="20" /></button>
    <div class="mt-1 flex justify-center gap-2">
      <button v-for="i in steps.length" :key="i" type="button" class="grid h-6 place-items-center px-0.5" :aria-label="$t('landing.howStep', { n: i, total: steps.length })"
              :aria-current="i - 1 === at ? 'step' : undefined" @click="go(i - 1)">
        <span class="block h-2 rounded-full transition-all duration-300" :class="i - 1 === at ? 'w-6 bg-accent' : 'w-2 bg-ink/25'" />
      </button>
    </div>
  </div>
</template>
