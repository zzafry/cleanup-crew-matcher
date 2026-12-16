<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SiteHeader from '../components/SiteHeader.vue'
import SplashScreen from '../components/SplashScreen.vue'
import LandingDemo from '../sections/LandingDemo.vue'
import LandingHero from '../sections/LandingHero.vue'
import LandingOverview from '../sections/LandingOverview.vue'

const splashRef = ref<InstanceType<typeof SplashScreen>>()
const heroEntered = ref(false)
let observer: IntersectionObserver | null = null

function onSplashDone() {
  setTimeout(() => { heroEntered.value = true }, 40)
}

function replaySplash() {
  heroEntered.value = false
  splashRef.value?.play()
}

function animateStat(el: HTMLElement) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced || el.dataset.counted) return
  const raw = el.dataset.stat || ''
  const match = raw.match(/^(\d+)(%?)$/)
  if (!match) return
  const target = Number(match[1])
  const suffix = match[2]
  if (target <= 0) return
  el.dataset.counted = '1'
  const start = performance.now()
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / 720)
    el.textContent = `${Math.round(target * (1 - (1 - t) ** 3))}${suffix}`
    if (t < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

onMounted(() => {
  const els = document.querySelectorAll<HTMLElement>('.reveal')
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'))
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const node = entry.target as HTMLElement
        node.classList.add('is-visible')
        const stat = node.querySelector<HTMLElement>('[data-stat]')
        if (stat) animateStat(stat)
        observer?.unobserve(node)
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
  )
  els.forEach((el) => observer?.observe(el))
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div>
    <SplashScreen ref="splashRef" @done="onSplashDone" />
    <SiteHeader progress />
    <main id="main-content">
      <LandingHero :entered="heroEntered" />
      <LandingDemo @replay-splash="replaySplash" />
      <LandingOverview />
    </main>
  </div>
</template>
