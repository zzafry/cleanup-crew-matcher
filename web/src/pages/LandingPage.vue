<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import Ring from '../components/Ring.vue'
import StatTile from '../components/StatTile.vue'

const HOW_ICONS = ['camera', 'home', 'code', 'send']
const STAT_ICONS = ['shield', 'spark', 'home', 'check']
const FEATURE_ICONS = ['alert', 'refresh', 'upload', 'users', 'shield', 'cloud', 'print', 'camera']
const PROBLEM_ICONS = ['users', 'alert', 'home']
const AWS = ['Amazon CloudFront', 'Amazon S3', 'Amazon API Gateway', 'AWS Lambda', 'Amazon DynamoDB', 'Amazon Bedrock · Claude']
const credits = import.meta.env.BASE_URL + 'demo/real/CREDITS.md'

// Lists from the translation files, resolved for the current language.
const { tm, rt } = useI18n()
type Msg = Parameters<typeof rt>[0]
const list = (key: string) => computed(() => (tm(key) as Msg[]).map((x) => rt(x)))
const pairs = <K extends string>(key: string, a: K, b: K) =>
  computed(() => (tm(key) as Record<K, Msg>[]).map((x) => ({ [a]: rt(x[a]), [b]: rt(x[b]) }) as Record<K, string>))
const badges = list('landing.badges')
const trust = list('landing.trust')
const stats = pairs('landing.stats', 'v', 'l')
const problems = pairs('landing.problems', 't', 'd')
const how = pairs('landing.how', 't', 'd')
const features_ = pairs('landing.features', 't', 'd')
const title = list('landing.title')
const previewRows = list('landing.preview.rows')
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader cta />
  <main class="mx-auto max-w-6xl px-4 pb-16">
    <section class="grid items-center gap-10 py-12 md:py-20 lg:grid-cols-[1.15fr_1fr]">
      <div class="rise">
        <p class="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold text-accent-strong"><Icon name="spark" :size="16" />{{ $t('landing.eyebrow') }}</p>
        <h1 class="mt-5 max-w-[17ch] text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">
          {{ title[0] }} <em class="font-serif text-[1.12em] font-normal text-accent-strong">{{ title[1] }}</em>{{ title[2] === '.' ? '' : ' ' }}{{ title[2] }}
        </h1>
        <p class="mt-6 max-w-[58ch] text-lg text-ink/80">{{ $t('landing.lead') }}</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <RouterLink v-if="features.demo" to="/demo" class="btn-primary px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
          <a href="#how" class="btn-ghost px-6 text-base">{{ $t('landing.cta2') }}</a>
        </div>
        <ul class="mt-8 flex flex-wrap gap-2">
          <li v-for="b in badges" :key="b" class="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"><Icon name="check" :size="14" class="text-ok" />{{ b }}</li>
        </ul>
      </div>
      <!-- an example of the crew-plan summary, so visitors see the result before trying the demo -->
      <div class="card-accent lift rise rounded-[2rem] p-6 md:p-7" style="--i: 3" :aria-label="$t('landing.preview.chip')">
        <p class="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">{{ $t('landing.preview.chip') }}</p>
        <div class="mt-4 flex items-center justify-between gap-4">
          <div>
            <p class="text-3xl font-bold leading-tight tracking-tight">{{ $t('landing.preview.title') }} <em class="font-serif text-[1.15em] font-normal">{{ $t('landing.preview.em') }}</em></p>
            <p class="mt-2 text-sm text-white/90">{{ $t('landing.preview.lead') }}</p>
          </div>
          <Ring :value="0.75" text="75%" :caption="$t('landing.preview.ring')" :size="112" />
        </div>
        <ul class="mt-5 space-y-2">
          <li v-for="(r, i) in previewRows" :key="i" class="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm">
            <Icon :name="i < 2 ? 'check' : 'x'" :size="16" />{{ r }}
          </li>
        </ul>
      </div>
    </section>

    <section aria-labelledby="h-stats">
      <h2 id="h-stats" class="mb-4 text-sm font-bold uppercase tracking-wide text-muted">{{ $t('landing.statsTitle') }}</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile v-for="(s, i) in stats" :key="i" :value="s.v" :label="s.l" :icon="STAT_ICONS[i]" :highlight="i === 0" class="rise" :style="{ '--i': i + 5 }" />
      </div>
    </section>

    <section class="mt-24" aria-labelledby="h-features">
      <h2 id="h-features" class="max-w-[24ch] text-3xl font-bold tracking-tight md:text-4xl">{{ $t('landing.featuresTitle') }}</h2>
      <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="(f, i) in features_" :key="i" class="glass lift rounded-3xl p-6">
          <span class="grid size-11 place-items-center rounded-2xl bg-surface-solid text-accent-strong shadow-sm"><Icon :name="FEATURE_ICONS[i]" /></span>
          <h3 class="mt-4 font-bold">{{ f.t }}</h3>
          <p class="mt-2 text-sm text-muted">{{ f.d }}</p>
        </div>
      </div>
    </section>

    <section class="mt-24" aria-labelledby="h-problem">
      <h2 id="h-problem" class="text-3xl font-bold tracking-tight md:text-4xl">{{ $t('landing.problemTitle') }}</h2>
      <p class="mt-3 max-w-[65ch] text-muted">{{ $t('landing.problemLead') }}</p>
      <div class="mt-8 grid gap-4 md:grid-cols-3">
        <div v-for="(p, i) in problems" :key="i" class="glass lift rounded-3xl p-6">
          <span class="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Icon :name="PROBLEM_ICONS[i]" /></span>
          <h3 class="mt-4 text-lg font-bold">{{ p.t }}</h3>
          <p class="mt-2 text-sm text-muted">{{ p.d }}</p>
        </div>
      </div>
    </section>

    <section id="how" class="mt-24 scroll-mt-8" aria-labelledby="h-how">
      <h2 id="h-how" class="text-3xl font-bold tracking-tight md:text-4xl">{{ $t('landing.howTitle') }}</h2>
      <ol class="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <li v-for="(s, i) in how" :key="i" class="glass relative rounded-3xl p-6">
          <span class="font-serif text-5xl italic text-accent-strong">{{ String(i + 1).padStart(2, '0') }}</span>
          <h3 class="mt-2 flex items-center gap-2 text-lg font-bold"><Icon :name="HOW_ICONS[i]" class="text-accent-strong" />{{ s.t }}</h3>
          <p class="mt-2 text-sm text-muted">{{ s.d }}</p>
        </li>
      </ol>
    </section>

    <section class="mt-24 grid gap-6 lg:grid-cols-2">
      <div class="glass rounded-3xl p-7" aria-labelledby="h-trust">
        <h2 id="h-trust" class="text-2xl font-bold tracking-tight">{{ $t('landing.trustTitle') }}</h2>
        <ul class="mt-5 space-y-3">
          <li v-for="(x, i) in trust" :key="i" class="flex gap-3"><span class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ok-soft text-ok"><Icon name="check" :size="14" /></span><span>{{ x }}</span></li>
        </ul>
      </div>
      <div class="glass rounded-3xl p-7" aria-labelledby="h-aws">
        <h2 id="h-aws" class="text-2xl font-bold tracking-tight">{{ $t('landing.awsTitle') }}</h2>
        <p class="mt-2 text-muted">{{ $t('landing.awsLead') }}</p>
        <ol class="mt-5 flex flex-wrap items-center gap-2 text-sm font-semibold">
          <template v-for="(a, i) in AWS" :key="a">
            <li class="rounded-xl bg-surface-solid px-3 py-2 shadow-sm">{{ a }}</li>
            <li v-if="i < AWS.length - 1" aria-hidden="true" class="text-muted">→</li>
          </template>
        </ol>
      </div>
    </section>

    <section class="card-accent mt-24 overflow-hidden rounded-[2rem] p-10 md:p-14">
      <h2 class="max-w-[20ch] text-3xl font-bold tracking-tight md:text-5xl">{{ $t('landing.ctaTitle') }}</h2>
      <p class="mt-3 text-white/90">{{ $t('landing.ctaLead') }}</p>
      <RouterLink v-if="features.demo" to="/demo" class="btn-light mt-8 px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
    </section>

    <aside class="mt-12 rounded-2xl border-l-4 border-l-[var(--warn)] bg-warn-soft p-5 text-sm">
      <p class="flex items-center gap-2 font-bold text-warn"><Icon name="alert" :size="16" />Disclaimer</p>
      <p class="mt-1">{{ $t('landing.disclaimer') }}</p>
    </aside>
    <footer class="mt-8 flex flex-wrap justify-between gap-2 text-sm text-muted">
      <span>{{ $t('landing.footer') }}</span>
      <a :href="credits" class="underline">{{ $t('landing.credits') }}</a>
    </footer>
  </main>
  </div>
</template>
