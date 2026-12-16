<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'
import HowCarousel from '../components/HowCarousel.vue'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'


// Lists from the translation files, resolved for the current language.
const { tm, rt } = useI18n()
type Msg = Parameters<typeof rt>[0]
const list = (key: string) => computed(() => (tm(key) as Msg[]).map((x) => rt(x)))
const pairs = <K extends string>(key: string, a: K, b: K) =>
  computed(() => (tm(key) as Record<K, Msg>[]).map((x) => ({ [a]: rt(x[a]), [b]: rt(x[b]) }) as Record<K, string>))
const how = pairs('landing.how', 't', 'd')
const HOW_ICONS = ['upload', 'home', 'users', 'send', 'refresh']
const title = list('landing.title')
const highlight = list('landing.highlight')
// the demo video plays by itself only when the device allows motion
// bound as strings, so the template compiler does not try to import them (they live in public/demo/)
const VIDEO = 'demo/cleanup-crew-demo.mp4', POSTER = 'demo/cleanup-crew-demo-poster.jpg'
const autoplay = typeof window !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader cta />
  <main class="mx-auto max-w-6xl px-4 pb-28 sm:pb-16">
    <section class="py-5 sm:py-12 md:py-20">
      <div class="rise">
        <!-- who it is for: plain bold text with an icon, "volunteer coordinators" marked like a highlighter -->
        <p class="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-base font-bold sm:mb-5 sm:text-lg">
          <Icon name="users" :size="20" class="text-accent-strong" />{{ highlight[0] }}
          <mark class="rounded-md bg-accent-soft px-1.5 py-0.5 text-accent-strong">{{ highlight[1] }}</mark>
        </p>
        <h1 class="max-w-[19ch] text-4xl font-extrabold leading-[1.05] tracking-normal sm:text-5xl md:text-6xl">
          {{ title[0] }} <span class="whitespace-nowrap text-accent-strong">{{ title[1] }}</span>{{ title[2] === '.' ? '' : ' ' }}{{ title[2] }}
        </h1>
        <i18n-t keypath="landing.lead" tag="p" class="mt-4 max-w-[58ch] text-base text-ink/80 sm:mt-6 sm:text-lg" scope="global">
          <template #planner><b class="font-bold text-ink">{{ $t('landing.planner') }}</b></template>
        </i18n-t>
        <div class="mt-6 flex flex-wrap gap-3 sm:mt-8 sm:gap-4">
          <RouterLink v-if="features.demo" to="/demo" class="btn-primary px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
        </div>
      </div>
    </section>

    <!-- 27 s animated walkthrough (sample data). Not in the offline cache: MP4s are left out of the PWA globPatterns. -->
    <figure class="rise mt-2 sm:mt-4">
      <video class="block aspect-video w-full rounded-3xl border border-line bg-surface-solid shadow-[var(--shadow)]"
             :src="VIDEO" :poster="POSTER" :aria-label="$t('landing.video.label')"
             :autoplay="autoplay" muted loop playsinline controls preload="metadata" />
      <figcaption class="mt-2 text-center text-sm text-muted">{{ $t('landing.video.caption') }}</figcaption>
    </figure>

    <section id="how" class="mt-6 scroll-mt-8 sm:mt-10" aria-labelledby="h-how"><!-- no panel behind: the step cards stand on their own -->
      <!-- coral underline as wide as the title -->
      <h2 id="h-how" class="inline-block border-b-[6px] border-accent pb-2 text-3xl font-extrabold tracking-normal sm:text-4xl">{{ $t('landing.howTitle') }}</h2>
      <HowCarousel class="mt-4" :steps="how" :icons="HOW_ICONS" />
    </section>


    <!-- the problem and how it works, one card each -->

    <section class="card-accent mt-14 overflow-hidden rounded-[2rem] p-6 sm:mt-24 sm:p-10 md:p-14">
      <h2 class="max-w-[20ch] text-2xl font-bold tracking-normal sm:text-3xl md:text-5xl">{{ $t('landing.ctaTitle') }}</h2>
      <p class="mt-3 text-white/90">{{ $t('landing.ctaLead') }}</p>
      <RouterLink v-if="features.demo" to="/demo" class="btn-light mt-6 px-7 text-base sm:mt-8">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
    </section>


    <footer class="mt-8 flex flex-wrap justify-center gap-2 text-center text-sm text-muted">
      <span>{{ $t('landing.footer') }}</span>
    </footer>
  </main>
  <!-- phone: the next step is always one tap away -->
  <div v-if="features.demo" class="fixed inset-x-3 bottom-3 z-30 sm:hidden">
    <RouterLink to="/demo" class="btn-primary w-full flex-col gap-0 py-2 text-base leading-tight">
      <span class="flex items-center gap-2">{{ $t('tryDemo') }}<Icon name="right" :size="18" /></span>
      <span class="text-xs font-medium opacity-90">{{ $t('landing.ctaSub') }}</span>
    </RouterLink>
  </div>
  </div>
</template>
