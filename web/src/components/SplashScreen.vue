<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const emit = defineEmits<{ done: [] }>()
const { locale } = useI18n()

const visible = ref(false)
const animKey = ref(0)
let timer = 0

function hide() {
  clearTimeout(timer)
  visible.value = false
  emit('done')
}

function play() {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    visible.value = false
    emit('done')
    return
  }
  animKey.value += 1
  visible.value = true
  clearTimeout(timer)
  timer = window.setTimeout(hide, 3600)
}

onMounted(play)
onBeforeUnmount(() => clearTimeout(timer))
defineExpose({ play, hide })
</script>

<template>
  <div
    class="splash"
    :class="{ 'is-hidden': !visible }"
    role="dialog"
    aria-label="Cleanup Crew Matcher intro"
    @click="hide"
  >
    <div :key="animKey" class="splash-inner">
      <svg class="splash-logo" viewBox="0 0 200 200" aria-hidden="true">
        <path class="draw-arc" d="M100 22 A78 78 0 1 0 139 32.45" fill="none" stroke="#14B8A6" stroke-width="14" stroke-linecap="round" />
        <g class="lead-dot">
          <circle class="lead-dot-core" cx="100" cy="22" r="9" fill="#F97316" />
        </g>
        <path class="draw-house" d="M66 104 L100 72 L134 104" fill="none" stroke="#F8FAFC" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
        <path class="draw-house" d="M76 96 V132 H124 V96" fill="none" stroke="#F8FAFC" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
        <path class="draw-house" d="M88 114 L98 124 L114 106" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
        <path class="draw-wave" d="M42 150 Q56 138 70 150 T98 150 T126 150 T158 150" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" />
      </svg>
      <p class="splash-brand">{{ $t('brand') }}</p>
      <h1 v-if="locale === 'ms'" class="splash-headline">Selepas <span class="hl">banjir</span>, siapa ke mana?</h1>
      <h1 v-else class="splash-headline">After the <span class="hl">banjir</span>, who goes where?</h1>
    </div>
    <div class="splash-foot">{{ $t('landing.footer') }}</div>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 300;
  background: #140F0D;
  color: #F8FAFC;
  display: grid;
  place-items: center;
  padding: 24px;
  cursor: pointer;
  transition: opacity 480ms cubic-bezier(0.22, 1, 0.36, 1), visibility 480ms ease;
}
.splash.is-hidden { opacity: 0; visibility: hidden; pointer-events: none; }
.splash-inner {
  text-align: center;
  max-width: 820px;
  display: grid;
  justify-items: center;
  gap: 14px;
}
.splash-logo { width: 92px; height: 92px; }
/* Arc and dot share duration + easing so the dot stays glued to the stroke tip. */
.splash-logo .draw-arc { stroke-dasharray: 452; stroke-dashoffset: 452; animation: s-draw 1600ms cubic-bezier(0.45, 0.05, 0.25, 1) forwards; }
.splash-logo .lead-dot { transform-box: view-box; transform-origin: 100px 100px; animation: s-orbit 1600ms cubic-bezier(0.45, 0.05, 0.25, 1) forwards; }
.splash-logo .lead-dot-core { transform-box: fill-box; transform-origin: center; transform: scale(0.35); animation: s-dot-in 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.splash-logo .draw-house { stroke-dasharray: 260; stroke-dashoffset: 260; animation: s-draw 760ms 1500ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.splash-logo .draw-wave { stroke-dasharray: 180; stroke-dashoffset: 180; animation: s-draw 700ms 1750ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
@keyframes s-draw { to { stroke-dashoffset: 0; } }
@keyframes s-orbit { from { transform: rotate(0deg); } to { transform: rotate(-330deg); } }
@keyframes s-dot-in { to { transform: scale(1); } }
.splash-brand {
  font-family: var(--font-display);
  font-size: clamp(1rem, 2vw, 1.2rem);
  font-weight: 600;
  color: #A8B8C0;
  opacity: 0; transform: translateY(8px);
  animation: s-up 480ms 1900ms ease forwards;
}
.splash-headline {
  font-family: var(--font-display);
  font-size: clamp(2rem, 5.8vw, 4rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.028em;
  color: #FFFFFF;
  opacity: 0; transform: translateY(12px);
  animation: s-up 540ms 2150ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.splash-headline .hl { color: #F0705A; }
@keyframes s-up { to { opacity: 1; transform: translateY(0); } }
.splash-foot {
  position: absolute; right: 20px; bottom: 18px;
  font-size: 0.78rem; color: #7C909A;
}
@media (prefers-reduced-motion: reduce) {
  .splash { display: none !important; }
}
</style>
