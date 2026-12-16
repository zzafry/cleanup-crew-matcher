<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import StatusIndicator from '../components/StatusIndicator.vue'
import { features } from '../config/features'

const { tm, rt, locale } = useI18n()
type Msg = Parameters<typeof rt>[0]
const pairs = <K extends string>(key: string, a: K, b: K) =>
  computed(() => (tm(key) as Record<K, Msg>[]).map((x) => ({ [a]: rt(x[a]), [b]: rt(x[b]) }) as Record<K, string>))
const list = (key: string) => computed(() => (tm(key) as Msg[]).map((x) => rt(x)))

const problems = pairs('landing.problems', 't', 'd')
const how = pairs('landing.how', 't', 'd')
// Filter out the removed Sign-up QR / QR pendaftaran feature
const featureList = computed(() =>
  pairs('landing.features', 't', 'd').value.filter((f) => !/qr/i.test(f.t)),
)
const trust = list('landing.trust')

const fieldCases = computed(() => {
  const ms = locale.value === 'ms'
  return [
    {
      id: 'R1', src: 'demo/real/R1.jpg', title: 'Kg Contoh Seberang', kind: 'ok' as const,
      status: ms ? 'Sedia' : 'Ready',
      desc: ms ? 'Pasangan warga emas · lumpur & selut; PPE mengikut SOP 6.2.' : 'Elderly couple · mud & silt cleared; PPE per SOP 6.2.',
    },
    {
      id: 'B3', src: 'demo/ai/B3.jpg', title: 'Taman Contoh Permai', kind: 'handoff' as const,
      status: ms ? 'Diserahkan' : 'Handed off',
      desc: ms ? 'Papan suis dapur basah · serahan juruelektrik berlesen (SOP 3.1).' : 'Wet kitchen switchboard · licensed electrician hand-off (SOP 3.1).',
    },
    {
      id: 'R2', src: 'demo/real/R2.jpg', title: 'Kg Contoh Baru', kind: 'bad' as const,
      status: ms ? 'Belum sedia' : 'Not ready',
      desc: ms ? 'Keluarga anak kecil · sisa pukal perlu van/lori; semakan umur W15.' : 'Family with toddler · bulky debris needs van/lorry; W15 age check.',
    },
    {
      id: 'R3', src: 'demo/real/R3.jpg', title: 'Kg Contoh Air', kind: 'bad' as const,
      status: ms ? 'Disekat' : 'Blocked',
      desc: ms ? 'Papan titi longgar & atap rosak · rujuk JKR / Bomba (SOP 4.2).' : 'Loose stilt planks & roof damage · refer to JKR / Bomba (SOP 4.2).',
    },
  ]
})
</script>

<template>
  <!-- 4 Houses Assessed Strip -->
  <section class="border-b border-line bg-canvas py-14 md:py-18" aria-labelledby="h-cases">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="reveal mb-7 flex flex-wrap items-end justify-between gap-3">
        <h2 id="h-cases" class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">
          {{ locale === 'ms' ? '4 rumah dinilai, setiap bahaya dipetik SOP' : '4 houses assessed, every hazard cited' }}
        </h2>
        <RouterLink v-if="features.demo" to="/demo" class="inline-flex min-h-11 items-center font-bold text-accent-strong underline underline-offset-4" style="font-family: var(--font-display)">
          {{ $t('tryDemo') }}
        </RouterLink>
      </div>
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5.5">
        <RouterLink
          v-for="(cs, idx) in fieldCases"
          :key="cs.id"
          to="/demo"
          class="reveal group flex flex-col gap-2.5 text-left"
          :style="{ '--d': `${idx * 65}ms` }"
        >
          <div class="aspect-[4/3] overflow-hidden rounded-md border border-line bg-[#140F0D]">
            <img :src="cs.src" :alt="`${cs.id} — ${cs.title}`" class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.035]" />
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-bold tabular-nums text-accent-strong" style="font-family: var(--font-display)">{{ cs.id }}</span>
            <StatusIndicator :kind="cs.kind" :label="cs.status" />
          </div>
          <div class="font-bold text-ink" style="font-family: var(--font-display)">{{ cs.title }}</div>
          <p class="text-sm leading-snug text-[var(--ink-2)]">{{ cs.desc }}</p>
        </RouterLink>
      </div>
    </div>
  </section>

  <!-- Asymmetric Problem Section -->
  <section class="border-b border-line bg-surface py-14 md:py-18" aria-labelledby="h-problem">
    <div class="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-7 px-4 sm:px-7 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
      <div class="reveal">
        <h2 id="h-problem" class="text-[clamp(1.6rem,3vw,2.2rem)] font-bold leading-tight tracking-tight text-ink">{{ $t('landing.problemTitle') }}</h2>
        <p class="mt-3 max-w-[52ch] text-base text-[var(--ink-2)]">{{ $t('landing.problemLead') }}</p>
      </div>
      <ol class="border-t border-line">
        <li
          v-for="(p, idx) in problems"
          :key="p.t"
          class="reveal border-b border-line py-4.5"
          :style="{ '--d': `${idx * 70}ms` }"
        >
          <strong class="block text-[1.05rem] text-ink" style="font-family: var(--font-display)">{{ p.t }}</strong>
          <p class="mt-1 text-[0.95rem] text-[var(--ink-2)]">{{ p.d }}</p>
        </li>
      </ol>
    </div>
  </section>

  <!-- 5-Step Workflow Rail with Large Icons Above Each Bar -->
  <section id="how-it-works" class="border-b border-line bg-canvas py-14 md:py-18" aria-labelledby="h-how">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="reveal mb-7">
        <h2 id="h-how" class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">{{ $t('landing.howTitle') }}</h2>
      </div>
      <ol class="grid grid-cols-1 gap-7 lg:grid-cols-5 lg:gap-6">
        <li
          v-for="(h, idx) in how"
          :key="h.t"
          class="reveal group flex flex-col"
          :style="{ '--d': `${idx * 60}ms` }"
        >
          <!-- Large 58x58 single-glance two-tone architectural icon above each bar -->
          <svg v-if="idx === 0" class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 21v4a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-4" />
            <path class="ico-accent" d="M16 20V6" />
            <path class="ico-accent" d="m10.5 11.5 5.5-5.5 5.5 5.5" />
          </svg>
          <svg v-else-if="idx === 1" class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 14.5 16 5l12 9.5" />
            <path d="M7 12.5V26a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V12.5" />
            <path class="ico-accent" d="M16 14v5" />
            <circle class="ico-accent" cx="16" cy="22.5" r="0.8" fill="currentColor" />
          </svg>
          <svg v-else-if="idx === 2" class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="11" r="4" />
            <path d="M4.5 26c0-4.2 3.3-7 7.5-7 2.2 0 4.2.8 5.5 2.2" />
            <circle cx="21.5" cy="12" r="3" />
            <path class="ico-accent" d="m19.5 23.5 2.5 2.5 5.5-5.5" />
          </svg>
          <svg v-else-if="idx === 3" class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M27.5 4.5 16 16" />
            <path d="M27.5 4.5 21 24.5l-5-8.5-8.5-5 20-6.5Z" />
            <path class="ico-accent" d="M4.5 23.5l3 3 6-6" />
          </svg>
          <svg v-else class="how-step-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M25.5 13A10 10 0 0 0 8.2 9.2L5.5 12" />
            <path d="M5.5 7v5h5" />
            <path class="ico-accent" d="M6.5 19a10 10 0 0 0 17.3 3.8l2.7-2.8" />
            <path class="ico-accent" d="M26.5 25v-5h-5" />
          </svg>

          <div class="border-t-2 border-ink pt-4 transition-colors duration-200 group-hover:border-[var(--accent)]">
            <h3 class="text-base font-bold text-ink">{{ idx + 1 }}. {{ h.t }}</h3>
            <p class="mt-2 text-sm text-[var(--ink-2)]">{{ h.d }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>

  <!-- 7 Real Capabilities (Sign-up QR omitted) -->
  <section class="border-b border-line bg-surface py-14 md:py-18" aria-labelledby="h-features">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <h2 id="h-features" class="reveal mb-6 text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">
        {{ $t('landing.featuresTitle') }}
      </h2>
      <dl class="grid grid-cols-1 gap-x-10 border-t border-line md:grid-cols-2">
        <div
          v-for="(f, idx) in featureList"
          :key="f.t"
          class="reveal border-b border-line py-4.5"
          :style="{ '--d': `${(idx % 2) * 70}ms` }"
        >
          <dt class="font-bold text-ink" style="font-family: var(--font-display)">{{ f.t }}</dt>
          <dd class="mt-1 text-[0.92rem] text-[var(--ink-2)]">{{ f.d }}</dd>
        </div>
      </dl>
    </div>
  </section>

  <!-- Trust + AWS Malaysia + Mandatory Disclaimer & 999 + Footer -->
  <section class="bg-canvas py-14 md:py-18" aria-labelledby="h-trust">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="grid grid-cols-1 items-start gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-14">
        <div class="reveal">
          <h2 id="h-trust" class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">{{ $t('landing.trustTitle') }}</h2>
          <ul class="mt-3.5 grid list-disc gap-2.5 pl-5 text-[var(--ink-2)]">
            <li v-for="t in trust" :key="t">{{ t }}</li>
          </ul>
        </div>
        <div class="reveal" style="--d: 90ms;">
          <h2 class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">{{ $t('landing.awsTitle') }}</h2>
          <p class="mt-3 text-[var(--ink-2)]">{{ $t('landing.awsLead') }}</p>
          <div class="mt-6 flex flex-wrap gap-3">
            <RouterLink v-if="features.demo" to="/demo" class="btn-primary">{{ $t('tryDemo') }}</RouterLink>
            <RouterLink v-if="features.accounts" to="/login" class="btn-ghost">{{ $t('signIn') }}</RouterLink>
          </div>
        </div>
      </div>

      <aside class="usa-alert mt-10" aria-labelledby="h-disc-landing">
        <div id="h-disc-landing" class="usa-alert-title">{{ $t('landing.disclaimerTitle') }}</div>
        <p>{{ $t('landing.disclaimer') }}</p>
      </aside>

      <footer class="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm text-muted">
        <span>{{ $t('landing.footer') }}</span>
        <RouterLink v-if="features.demo" to="/demo" class="font-bold text-accent-strong underline underline-offset-4" style="font-family: var(--font-display)">{{ $t('tryDemo') }}</RouterLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.how-step-icon {
  width: 58px;
  height: 58px;
  margin-bottom: 16px;
  color: var(--ink);
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.how-step-icon .ico-accent { stroke: var(--accent); }
.group:hover .how-step-icon { transform: translateY(-2px); }
</style>
