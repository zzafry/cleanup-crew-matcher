<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'

defineProps<{ entered: boolean }>()

const { tm, rt, locale } = useI18n()
type Msg = Parameters<typeof rt>[0]
const title = computed(() => (tm('landing.title') as Msg[]).map((x) => rt(x)))

const slides = computed(() => {
  const ms = locale.value === 'ms'
  return [
    { src: 'demo/real/R2.jpg', credit: ms ? 'Gambar: Ceball1923, Wikimedia Commons, CC BY-SA 4.0' : 'Photo: Ceball1923, Wikimedia Commons, CC BY-SA 4.0' },
    { src: 'demo/real/R1.jpg', credit: ms ? 'Gambar: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0' : 'Photo: Abdul Hanif Arromy, Wikimedia Commons, CC BY-SA 4.0' },
    { src: 'demo/ai/B3.jpg', credit: ms ? 'Gambar demo ilustrasi · web/public/demo/ai/B3.jpg' : 'Illustrative demo photo · web/public/demo/ai/B3.jpg' },
    { src: 'demo/real/R3.jpg', credit: ms ? 'Gambar: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0' : 'Photo: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0' },
  ]
})

const current = ref(0)
let timer = 0

function startLoop() {
  clearInterval(timer)
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  timer = window.setInterval(() => {
    if (!document.hidden) current.value = (current.value + 1) % slides.value.length
  }, 4800)
}

function goSlide(idx: number) {
  current.value = idx
  startLoop()
}

function scrollToDemo() {
  document.getElementById('walkthrough-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(startLoop)
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section class="hero-loop" :class="{ 'hero-entered': entered }">
    <div class="hero-bg" aria-hidden="true">
      <div
        v-for="(s, idx) in slides"
        :key="s.src"
        class="hero-bg-slide"
        :class="{ 'is-active': idx === current }"
      >
        <img :src="s.src" alt="" />
      </div>
    </div>
    <div class="hero-scrim" aria-hidden="true" />

    <div class="hero-inner">
      <div class="mx-auto max-w-[720px]">
        <h1 class="hero-title hero-anim" style="--d: 0ms;">
          {{ title[0] }} <span class="text-[#FF9580]">{{ title[1] }}</span>{{ title[2] === '.' ? '' : ' ' }}{{ title[2] }}
        </h1>
        <p class="hero-lead hero-anim" style="--d: 110ms;">
          {{ locale === 'ms'
            ? 'Tukarkan gambar rumah, senarai sukarelawan dan peraturan keselamatan kepada pasukan disemak dan taklimat WhatsApp.'
            : 'Turn house photos, your volunteer list, and safety rules into checked teams and WhatsApp briefings.' }}
        </p>
        <div class="hero-anim mt-7 flex flex-wrap items-center justify-center gap-3" style="--d: 210ms;">
          <RouterLink v-if="features.demo" to="/demo" class="btn-hero-main">
            {{ $t('tryDemo') }}
          </RouterLink>
          <button type="button" class="btn-hero-ghost" @click="scrollToDemo">
            {{ locale === 'ms' ? 'Tonton demo 27 saat' : 'Watch 27s demo' }}
          </button>
        </div>
      </div>
    </div>

    <div class="hero-foot">
      <span>{{ slides[current]?.credit }}</span>
      <div class="inline-flex items-center" role="tablist" aria-label="Background photo">
        <button
          v-for="(s, idx) in slides"
          :key="s.src"
          type="button"
          class="carousel-dot"
          :aria-label="`${idx + 1} / ${slides.length}`"
          :aria-current="idx === current ? 'true' : 'false'"
          @click="goSlide(idx)"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-loop {
  position: relative;
  min-height: calc(100vh - var(--topbar-h, 59px));
  min-height: calc(100svh - var(--topbar-h, 59px));
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  background: #140F0D;
  color: #FFFFFF;
}
.hero-bg { position: absolute; inset: 0; z-index: 0; }
.hero-bg-slide {
  position: absolute; inset: 0; opacity: 0;
  transition: opacity 1100ms ease;
}
.hero-bg-slide.is-active { opacity: 1; }
.hero-bg-slide img {
  width: 100%; height: 100%; object-fit: cover; object-position: center 45%;
  transform: scale(1.03);
  transition: transform 6500ms ease-out;
}
.hero-bg-slide.is-active img { transform: scale(1); }
.hero-scrim {
  position: absolute; inset: 0; z-index: 1;
  background: linear-gradient(180deg, rgba(16, 11, 9, 0.52) 0%, rgba(16, 11, 9, 0.72) 55%, rgba(16, 11, 9, 0.88) 100%);
}
.hero-inner {
  position: relative; z-index: 2; width: 100%; max-width: 1080px; margin: 0 auto;
  padding: 64px 16px 72px; text-align: center;
}
@media (min-width: 768px) { .hero-inner { padding: 88px 28px 92px; } }
.hero-title {
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 5.4vw, 3.85rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.032em;
  color: #FFFFFF;
  text-wrap: balance;
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.35);
}
.hero-lead {
  margin: 18px auto 0;
  font-size: clamp(1.0625rem, 1.8vw, 1.25rem);
  line-height: 1.5;
  color: rgba(255, 250, 247, 0.92);
  max-width: 46ch;
  text-wrap: balance;
  text-shadow: 0 1px 14px rgba(0, 0, 0, 0.4);
}
.btn-hero-main {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 46px; padding: 12px 26px; border-radius: 6px;
  border: 1.5px solid #F0705A; background: #F0705A; color: #1B0B08;
  font-family: var(--font-display); font-size: 0.95rem; font-weight: 700;
  text-decoration: none; cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
}
.btn-hero-main:hover { background: #FF9580; border-color: #FF9580; }
.btn-hero-main:active { transform: translateY(1px); }
.btn-hero-ghost {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 46px; padding: 10px 22px; border-radius: 6px;
  border: 1.5px solid rgba(255, 255, 255, 0.42); background: rgba(20, 15, 13, 0.45); color: #FFFFFF;
  font-family: var(--font-display); font-size: 0.95rem; font-weight: 700;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
}
.btn-hero-ghost:hover { background: rgba(20, 15, 13, 0.72); border-color: #FFFFFF; }
.hero-foot {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2;
  max-width: 1280px; margin: 0 auto; padding: 0 16px 12px;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 6px 16px; font-size: 0.76rem; color: rgba(255, 255, 255, 0.72);
}
@media (min-width: 768px) { .hero-foot { padding: 0 28px 14px; } }
.carousel-dot {
  min-width: 32px; min-height: 44px; padding: 0; border: 0;
  background: transparent; cursor: pointer; display: grid; place-items: center;
}
.carousel-dot::after {
  content: ""; width: 20px; height: 3px; border-radius: 2px;
  background: rgba(255, 255, 255, 0.35);
  transition: background-color 200ms ease, width 200ms ease;
}
.carousel-dot[aria-current="true"]::after { width: 28px; background: #FF9580; }
</style>
