<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SiteFooter from '../components/SiteFooter.vue'
import SiteHeader from '../components/SiteHeader.vue'
import { features } from '../config/features'
import LandingDemo from '../sections/LandingDemo.vue'
import LandingHero from '../sections/LandingHero.vue'
import LandingOverview from '../sections/LandingOverview.vue'

const heroEntered = ref(false)
let observer: IntersectionObserver | null = null
// Sticky "Try the demo": shown once the hero (and its own button) has scrolled away
const pastHero = ref(false)
let heroWatch: IntersectionObserver | null = null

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
  requestAnimationFrame(() => { heroEntered.value = true })
  const hero = document.querySelector('.hero-loop')
  if (hero && 'IntersectionObserver' in window) {
    heroWatch = new IntersectionObserver(([e]) => { pastHero.value = !e.isIntersecting }, { threshold: 0.15 })
    heroWatch.observe(hero)
  } else pastHero.value = true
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

onBeforeUnmount(() => { observer?.disconnect(); heroWatch?.disconnect() })
</script>

<template>
  <div>
    <SiteHeader progress wide />
    <main id="main-content">
      <LandingHero :entered="heroEntered" />
      <LandingDemo />
      <LandingOverview />
    </main>
    <SiteFooter />
    <Transition name="pop">
      <div v-if="features.demo && pastHero" class="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <RouterLink to="/demo" class="btn-primary pointer-events-auto min-h-12 px-8 text-base shadow-[0_10px_30px_-8px_rgb(194_62_43/0.55)]">{{ $t('tryDemo') }}</RouterLink>
      </div>
    </Transition>
  </div>
</template>
