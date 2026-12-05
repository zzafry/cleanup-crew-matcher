<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import StatTile from '../components/StatTile.vue'

const HOW_ICONS = ['camera', 'home', 'code', 'send']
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
</script>

<template>
  <SiteHeader cta />
  <main class="mx-auto max-w-6xl px-4 pb-16">
    <section class="relative py-14 md:py-24">
      <p class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-strong"><Icon name="spark" :size="16" />{{ $t('landing.eyebrow') }}</p>
      <h1 class="mt-5 max-w-[16ch] text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl">{{ $t('landing.title') }}</h1>
      <p class="mt-6 max-w-[62ch] text-lg text-muted">{{ $t('landing.lead') }}</p>
      <div class="mt-8 flex flex-wrap gap-3">
        <RouterLink v-if="features.demo" to="/demo" class="btn-primary px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
        <a href="#how" class="btn-ghost px-6 text-base">{{ $t('landing.cta2') }}</a>
      </div>
      <ul class="mt-8 flex flex-wrap gap-2">
        <li v-for="b in badges" :key="b" class="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"><Icon name="check" :size="14" class="text-ok" />{{ b }}</li>
      </ul>
    </section>

    <section aria-labelledby="h-stats">
      <h2 id="h-stats" class="mb-4 text-sm font-bold uppercase tracking-wide text-muted">{{ $t('landing.statsTitle') }}</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile v-for="(s, i) in stats" :key="i" :value="s.v" :label="s.l" :tone="(['ok', 'accent', undefined, 'ok'] as const)[i]" />
      </div>
    </section>

    <section class="mt-24" aria-labelledby="h-problem">
      <h2 id="h-problem" class="text-3xl font-bold tracking-tight md:text-4xl">{{ $t('landing.problemTitle') }}</h2>
      <p class="mt-3 max-w-[65ch] text-muted">{{ $t('landing.problemLead') }}</p>
      <div class="mt-8 grid gap-4 md:grid-cols-3">
        <div v-for="(p, i) in problems" :key="i" class="glass rounded-3xl p-6">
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
          <span class="text-5xl font-extrabold text-accent/25">{{ String(i + 1).padStart(2, '0') }}</span>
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

    <section class="mt-24 overflow-hidden rounded-[2rem] bg-ink p-10 text-canvas md:p-14">
      <h2 class="max-w-[20ch] text-3xl font-bold tracking-tight md:text-5xl">{{ $t('landing.ctaTitle') }}</h2>
      <p class="mt-3 opacity-80">{{ $t('landing.ctaLead') }}</p>
      <RouterLink v-if="features.demo" to="/demo" class="btn-primary mt-8 px-7 text-base">{{ $t('tryDemo') }}<Icon name="right" /></RouterLink>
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
</template>
