<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { features } from '../config/features'

defineEmits<{ replaySplash: [] }>()

const { tm, rt, locale } = useI18n()
type Msg = Parameters<typeof rt>[0]
const stats = computed(() =>
  (tm('landing.stats') as Record<'v' | 'l', Msg>[]).map((s) => ({ v: rt(s.v), l: rt(s.l) })),
)

const VIDEO = 'demo/cleanup-crew-demo.mp4'
const POSTER = 'demo/cleanup-crew-demo-poster.jpg'
const videoEl = ref<HTMLVideoElement>()
const playing = ref(false)
const currentTime = ref('0:00')

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec || 0))
  return `0:${s < 10 ? '0' : ''}${s}`
}

function playVideo() {
  if (!videoEl.value) return
  videoEl.value.controls = true
  videoEl.value.play().catch(() => {})
}

function onTimeUpdate() {
  if (videoEl.value) currentTime.value = fmt(videoEl.value.currentTime)
}
</script>

<template>
  <!-- Proof Metrics Strip -->
  <div class="border-b border-line bg-canvas py-7">
    <div class="mx-auto grid max-w-[1080px] grid-cols-2 gap-x-7 gap-y-5 px-4 sm:px-7 md:grid-cols-4" :aria-label="$t('landing.statsTitle')">
      <div
        v-for="(s, idx) in stats"
        :key="s.l"
        class="reveal"
        :style="{ '--d': `${idx * 65}ms` }"
      >
        <strong
          class="block text-[clamp(1.55rem,2.8vw,2.1rem)] font-bold leading-tight tabular-nums text-ink"
          style="font-family: var(--font-display)"
          :data-stat="s.v"
        >{{ s.v }}</strong>
        <span class="mt-1 block text-sm text-muted">{{ s.l }}</span>
      </div>
    </div>
  </div>

  <!-- Dedicated 27-Second Demo Section -->
  <section id="walkthrough-section" class="scroll-mt-16 border-b border-line bg-surface py-14 md:py-18" aria-labelledby="h-demo">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="reveal mx-auto mb-6 flex max-w-[880px] flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="h-demo" class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">
            {{ locale === 'ms' ? 'Lihat demo 27 saat' : 'See the 27-second demo' }}
          </h2>
          <p class="mt-2 max-w-[56ch] text-base text-[var(--ink-2)]">
            {{ locale === 'ms'
              ? 'Daripada gambar banjir dan peraturan keselamatan kepada pasukan disemak kod dan taklimat WhatsApp.'
              : 'From flood photos and your safety rules to code-checked teams and WhatsApp briefings.' }}
          </p>
        </div>
        <RouterLink v-if="features.demo" to="/demo" class="inline-flex min-h-11 items-center font-bold text-accent-strong underline underline-offset-4" style="font-family: var(--font-display)">
          {{ $t('tryDemo') }}
        </RouterLink>
      </div>

      <div class="reveal mx-auto max-w-[880px]" style="--d: 90ms;">
        <div class="relative aspect-video overflow-hidden rounded-[10px] border border-line bg-[#140F0D] shadow-[0_20px_54px_rgba(28,22,20,0.14)]">
          <video
            ref="videoEl"
            class="size-full object-cover"
            :src="VIDEO"
            :poster="POSTER"
            :aria-label="$t('landing.video.label')"
            playsinline
            muted
            preload="metadata"
            @play="playing = true"
            @pause="playing = false"
            @timeupdate="onTimeUpdate"
          />
          <button
            type="button"
            class="play-overlay"
            :class="{ 'is-playing': playing }"
            :aria-label="$t('landing.video.label')"
            @click="playVideo"
          >
            <span class="play-cta">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2.5 14 8 3 13.5V2.5Z" /></svg>
              <span>{{ locale === 'ms' ? 'Mainkan panduan' : 'Play walkthrough' }}</span>
            </span>
            <span class="rounded bg-[#140F0D]/75 px-2 py-1 text-xs font-semibold tabular-nums text-[#E2D9D4]">{{ currentTime }} / 0:27</span>
          </button>
        </div>
        <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>{{ locale === 'ms' ? 'Panduan menggunakan data kampung contoh.' : 'Walkthrough using sample village data.' }}</span>
          <button type="button" class="min-h-9 font-semibold text-accent-strong underline underline-offset-3" @click="$emit('replaySplash')">
            {{ locale === 'ms' ? 'Main semula pembuka' : 'Replay splash' }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.play-overlay {
  position: absolute; inset: 0; border: 0;
  background: linear-gradient(180deg, transparent 66%, rgba(12, 9, 8, 0.72) 100%);
  display: flex; align-items: flex-end; justify-content: space-between;
  padding: 12px 14px; cursor: pointer; color: #FFFFFF;
  transition: opacity 200ms ease;
}
@media (min-width: 560px) { .play-overlay { padding: 16px 20px; } }
.play-overlay.is-playing { opacity: 0; pointer-events: none; }
.play-cta {
  display: inline-flex; align-items: center; gap: 8px;
  min-height: 36px; padding: 6px 14px; border-radius: 6px;
  background: rgba(20, 15, 13, 0.82); border: 1px solid rgba(255, 255, 255, 0.3);
  color: #FFFFFF; font-family: var(--font-display); font-size: 0.84rem; font-weight: 600;
}
@media (min-width: 560px) { .play-cta { min-height: 40px; padding: 8px 16px; font-size: 0.88rem; } }
.play-overlay:hover .play-cta { background: #140F0D; border-color: rgba(255, 255, 255, 0.65); }
</style>
