<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { features } from '../config/features'
import LangToggle from './LangToggle.vue'
import Logo from './Logo.vue'
import ThemeToggle from './ThemeToggle.vue'

const props = defineProps<{ progress?: boolean, wide?: boolean }>()
const headerEl = ref<HTMLElement>()
const scrollPct = ref(0)
const scrollActive = ref(false)
let raf = 0

function syncHeight() {
  if (headerEl.value) {
    document.documentElement.style.setProperty('--topbar-h', `${headerEl.value.offsetHeight}px`)
  }
}

function updateProgress() {
  raf = 0
  if (!props.progress) return
  const max = document.documentElement.scrollHeight - window.innerHeight
  scrollActive.value = window.scrollY > 40
  scrollPct.value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

function onScroll() {
  if (!raf) raf = requestAnimationFrame(updateProgress)
}

onMounted(() => {
  syncHeight()
  window.addEventListener('resize', syncHeight)
  if (props.progress) window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', syncHeight)
  window.removeEventListener('scroll', onScroll)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <header ref="headerEl" class="glass-bar sticky top-0 z-50 border-b border-line transition-colors">
    <div class="mx-auto flex flex-nowrap items-center justify-between gap-2 px-3.5 sm:gap-5 sm:px-7" :class="wide ? 'max-w-none' : 'max-w-[1280px]'">
      <div class="flex min-h-[58px] min-w-0 items-center">
        <Logo shrink />
      </div>
      <div class="flex shrink-0 items-center gap-1 sm:gap-2">
        <RouterLink
          v-if="features.accounts && $route.path !== '/login'"
          to="/login"
          class="inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-solid sm:min-h-11 sm:rounded-md sm:border-0 sm:px-3 sm:text-ink/80"
        >{{ $t('signIn') }}</RouterLink>
        <LangToggle />
        <span class="hidden select-none text-line sm:inline" aria-hidden="true">·</span>
        <ThemeToggle />
      </div>
    </div>
    <div
      v-if="progress"
      class="scroll-progress"
      :class="{ 'is-active': scrollActive }"
      :style="{ transform: `scaleX(${scrollPct.toFixed(4)})` }"
      aria-hidden="true"
    />
  </header>
</template>
