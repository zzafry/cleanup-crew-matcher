<script setup lang="ts">
import { ref } from 'vue'

// The 30-second promo film (made with HyperFrames in promo-video/). It has music, so it plays with sound,
// only when the visitor presses play. The music licence (CC BY 4.0) requires the credit shown under the video.
const VIDEO = 'demo/cleanup-crew-promo.mp4'
const POSTER = 'demo/cleanup-crew-promo-poster.jpg'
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
  <section id="promo-section" class="section-flow scroll-mt-16 py-14 md:py-18" style="--seam: 120px;" aria-labelledby="h-promo">
    <div class="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="reveal mx-auto mb-6 max-w-[880px]">
        <h2 id="h-promo" class="text-[clamp(1.3rem,2.4vw,1.7rem)] font-bold leading-tight tracking-tight text-ink">{{ $t('landing.promo.title') }}</h2>
        <p class="mt-2 max-w-[56ch] text-base text-[var(--ink-2)]">{{ $t('landing.promo.lead') }}</p>
      </div>
      <div class="reveal mx-auto max-w-[880px]" style="--d: 90ms;">
        <div class="relative aspect-video overflow-hidden rounded-[10px] border border-line bg-black shadow-[0_20px_54px_rgba(28,22,20,0.14)]">
          <video
            ref="videoEl"
            class="size-full object-cover"
            :src="VIDEO"
            :poster="POSTER"
            :aria-label="$t('landing.promo.title')"
            playsinline
            preload="metadata"
            @play="playing = true"
            @pause="playing = false"
            @timeupdate="onTimeUpdate"
          />
          <button
            type="button"
            class="play-overlay"
            :class="{ 'is-playing': playing }"
            :aria-label="$t('landing.promo.play')"
            @click="playVideo"
          >
            <span class="play-cta">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2.5 14 8 3 13.5V2.5Z" /></svg>
              <span>{{ $t('landing.promo.play') }}</span>
            </span>
            <span class="rounded bg-black/75 px-2 py-1 text-xs font-semibold tabular-nums text-[#E2D9D4]">{{ currentTime }} / 0:30</span>
          </button>
        </div>
        <p class="mt-2.5 text-xs text-muted">
          {{ $t('landing.promo.caption') }}
          {{ $t('landing.promo.music') }}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" class="underline underline-offset-2">CC BY 4.0</a>.
        </p>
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
