<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BeforeAfter from '../components/BeforeAfter.vue'
import { features } from '../config/features'

defineProps<{ entered: boolean }>()

const { tm, rt, locale } = useI18n()
type Msg = Parameters<typeof rt>[0]
const title = computed(() => (tm('landing.title') as Msg[]).map((x) => rt(x)))

function scrollToDemo() {
  document.getElementById('walkthrough-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <section class="hero-loop" :class="{ 'hero-entered': entered }">
    <BeforeAfter
      class="hero-ba"
      before-src="demo/ba/before-1280.jpg"
      before-srcset="demo/ba/before-1280.jpg 1280w, demo/ba/before-1920.jpg 1920w"
      after-src="demo/ba/after-1280.jpg"
      after-srcset="demo/ba/after-1280.jpg 1280w, demo/ba/after-1920.jpg 1920w"
      :before-alt="$t('landing.ba.beforeAlt')"
      :after-alt="$t('landing.ba.afterAlt')"
      :handle-label="$t('landing.ba.handle')"
      :start="50"
      :sway="28"
      :period="18"
      :play="entered"
    >
      <template #scrim>
        <div class="hero-scrim" aria-hidden="true" />
      </template>

      <template #default>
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
      </template>
    </BeforeAfter>
  </section>
</template>

<style scoped>
.hero-loop {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #140F0D;
  color: #FFFFFF;
}
.hero-ba {
  --ba-min-h: calc(100vh - var(--topbar-h, 59px));
  --ba-handle-top: 78%;
}
@supports (height: 100svh) {
  .hero-ba { --ba-min-h: calc(100svh - var(--topbar-h, 59px)); }
}
@media (min-width: 768px) { .hero-ba { --ba-handle-top: 74%; } }
.hero-scrim {
  width: 100%;
  height: 100%;
  background:
    radial-gradient(118% 68% at 50% 44%, rgba(16, 11, 9, 0.64) 0%, rgba(16, 11, 9, 0.2) 100%),
    linear-gradient(180deg, rgba(16, 11, 9, 0.5) 0%, rgba(16, 11, 9, 0.4) 46%, rgba(16, 11, 9, 0.8) 100%);
}
.hero-inner {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 56px 16px 104px;
  text-align: center;
}
@media (min-width: 768px) { .hero-inner { padding: 80px 28px 124px; } }
.hero-title {
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 5.4vw, 3.85rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.032em;
  color: #FFFFFF;
  text-wrap: balance;
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55);
}
.hero-lead {
  margin: 18px auto 0;
  font-size: clamp(1.0625rem, 1.8vw, 1.25rem);
  line-height: 1.5;
  color: rgba(255, 250, 247, 0.92);
  max-width: 46ch;
  text-wrap: balance;
  text-shadow: 0 1px 16px rgba(0, 0, 0, 0.6);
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
  border: 1px solid rgba(255, 255, 255, 0.45); background: rgba(255, 255, 255, 0.14); color: #FFFFFF;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 10px 24px -12px rgba(0, 0, 0, 0.5);
  -webkit-backdrop-filter: blur(12px) saturate(160%); backdrop-filter: blur(12px) saturate(160%);
  font-family: var(--font-display); font-size: 0.95rem; font-weight: 700;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
}
.btn-hero-ghost:hover { background: rgba(255, 255, 255, 0.24); border-color: #FFFFFF; }
</style>
