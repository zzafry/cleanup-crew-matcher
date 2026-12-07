<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import Ring from '../components/Ring.vue'


// Lists from the translation files, resolved for the current language.
const { tm, rt } = useI18n()
type Msg = Parameters<typeof rt>[0]
const list = (key: string) => computed(() => (tm(key) as Msg[]).map((x) => rt(x)))
const pairs = <K extends string>(key: string, a: K, b: K) =>
  computed(() => (tm(key) as Record<K, Msg>[]).map((x) => ({ [a]: rt(x[a]), [b]: rt(x[b]) }) as Record<K, string>))
const how = pairs('landing.how', 't', 'd')
const title = list('landing.title')
const highlight = list('landing.highlight')
const previewRows = list('landing.preview.rows')
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader cta />
  <main class="mx-auto max-w-6xl px-4 pb-28 sm:pb-16">
    <section class="grid items-center gap-6 py-5 sm:gap-10 sm:py-12 md:py-20 lg:grid-cols-[1.15fr_1fr]">
      <div class="rise">
        <!-- who it is for: plain bold text with an icon, "volunteer coordinators" marked like a highlighter -->
        <p class="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold sm:mb-5 sm:text-lg">
          <Icon name="users" :size="20" class="text-accent-strong" />{{ highlight[0] }}
          <mark class="rounded-md bg-accent-soft px-1.5 py-0.5 text-accent-strong">{{ highlight[1] }}</mark>
        </p>
        <h1 class="max-w-[19ch] text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
          {{ title[0] }} <span class="text-accent-strong">{{ title[1] }}</span>{{ title[2] === '.' ? '' : ' ' }}{{ title[2] }}
        </h1>
        <i18n-t keypath="landing.lead" tag="p" class="mt-4 max-w-[58ch] text-base text-ink/80 sm:mt-6 sm:text-lg" scope="global">
          <template #planner><b class="font-bold text-ink">{{ $t('landing.planner') }}</b></template>
        </i18n-t>
        <div class="mt-6 flex flex-wrap gap-3 sm:mt-8">
          <RouterLink v-if="features.demo" to="/demo" class="btn-primary px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
          <a href="#how" class="btn-ghost px-6 text-base">{{ $t('landing.cta2') }}</a>
        </div>
      </div>
      <!-- an example of the crew-plan summary, so visitors see the result before trying the demo -->
      <div class="card-accent lift rise rounded-[2rem] p-5 sm:p-6 md:p-7" style="--i: 3" :aria-label="$t('landing.preview.chip')">
        <p class="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">{{ $t('landing.preview.chip') }}</p>
        <div class="mt-4 flex items-center justify-between gap-4">
          <div>
            <p class="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{{ $t('landing.preview.title') }} <em class="font-serif text-[1.15em] font-normal">{{ $t('landing.preview.em') }}</em></p>
            <p class="mt-2 text-sm text-white/90">{{ $t('landing.preview.lead') }}</p>
          </div>
          <Ring :value="0.75" text="3/4" :caption="$t('landing.preview.ring')" :size="112" />
        </div>
        <ul class="mt-5 space-y-2">
          <li v-for="(r, i) in previewRows" :key="i" class="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm">
            <Icon :name="i < 2 ? 'check' : 'x'" :size="16" />{{ r }}
          </li>
        </ul>
      </div>
    </section>

    <section id="how" class="glass mt-4 scroll-mt-8 rounded-[2rem] p-5 sm:p-8" aria-labelledby="h-how">
      <h2 id="h-how" class="text-2xl font-bold tracking-tight sm:text-3xl">{{ $t('landing.howTitle') }}</h2>
      <ol class="mt-5 grid gap-4 md:grid-cols-4">
        <li v-for="(st, i) in how" :key="i" class="flex gap-3 md:block">
          <span class="font-serif text-3xl italic leading-none text-accent-strong md:text-5xl">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="md:mt-2 md:block"><b class="block">{{ st.t }}</b><span class="text-sm text-muted">{{ st.d }}</span></span>
        </li>
      </ol>
    </section>


    <!-- the problem and how it works, one card each -->

    <section class="card-accent mt-14 overflow-hidden rounded-[2rem] p-6 sm:mt-24 sm:p-10 md:p-14">
      <h2 class="max-w-[20ch] text-2xl font-bold tracking-tight sm:text-3xl md:text-5xl">{{ $t('landing.ctaTitle') }}</h2>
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
