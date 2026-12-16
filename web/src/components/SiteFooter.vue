<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { features } from '../config/features'
import Logo from './Logo.vue'

// The drift only runs while the waterline is on screen, so an open tab parked
// elsewhere on the page is not animating a composited layer for nothing.
const footEl = ref<HTMLElement>()
const flowing = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!footEl.value || !('IntersectionObserver' in window)) return
  observer = new IntersectionObserver(
    (entries) => { for (const e of entries) flowing.value = e.isIntersecting },
    { threshold: 0 },
  )
  observer.observe(footEl.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <footer ref="footEl" class="site-foot" :class="{ 'is-flowing': flowing }">
    <!-- Waterline: the page's warm paper meets silty flood water. Paths are drawn two
         periods wider than the viewBox and shifted by exactly two periods, so
         the loop is seamless with no path morphing. -->
    <div class="foot-wave" aria-hidden="true">
      <svg viewBox="0 0 1440 160" preserveAspectRatio="none" role="presentation">
        <g class="wave-back">
          <path d="M0 56 Q180 94 360 56 T720 56 T1080 56 T1440 56 T1800 56 T2160 56 T2520 56 T2880 56 V160 H0 Z" />
        </g>
        <g class="wave-front">
          <path d="M0 74 Q180 38 360 74 T720 74 T1080 74 T1440 74 T1800 74 T2160 74 T2520 74 T2880 74 V160 H0 Z" />
          <path
            class="wave-crest"
            d="M0 74 Q180 38 360 74 T720 74 T1080 74 T1440 74 T1800 74 T2160 74 T2520 74 T2880 74"
            fill="none"
            vector-effect="non-scaling-stroke"
          />
        </g>
      </svg>
    </div>

    <div class="foot-body">
      <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
        <div class="grid gap-9 md:grid-cols-[1.4fr_0.8fr_1.1fr] md:gap-12">
          <div>
            <Logo class="foot-logo" />
            <p class="mt-3.5 max-w-[42ch] text-[0.93rem] leading-relaxed text-[var(--on-water-2)]">
              {{ $t('landing.foot.blurb') }}
            </p>
            <RouterLink v-if="features.demo" to="/demo" class="foot-cta mt-5">
              {{ $t('tryDemo') }}
            </RouterLink>
          </div>

          <nav aria-labelledby="foot-links-title">
            <h2 id="foot-links-title" class="foot-head">{{ $t('landing.foot.links') }}</h2>
            <ul class="mt-3 space-y-0.5">
              <li><RouterLink to="/" class="foot-link">{{ $t('shell.public.home') }}</RouterLink></li>
              <li v-if="features.demo"><RouterLink to="/demo" class="foot-link">{{ $t('shell.public.demo') }}</RouterLink></li>
              <li v-if="features.accounts"><RouterLink to="/login" class="foot-link">{{ $t('signIn') }}</RouterLink></li>
            </ul>
          </nav>

          <div>
            <aside class="foot-emergency" aria-labelledby="foot-emergency-title">
              <h2 id="foot-emergency-title" class="foot-emergency-title">{{ $t('landing.foot.emergencyTitle') }}</h2>
              <p>{{ $t('landing.foot.emergency') }}</p>
            </aside>
            <h2 class="foot-head mt-6">{{ $t('landing.foot.creditsTitle') }}</h2>
            <p class="mt-2 text-[0.82rem] leading-relaxed text-[var(--on-water-2)]">{{ $t('landing.foot.credits') }}</p>
          </div>
        </div>

        <div class="foot-rule">
          <span>{{ $t('landing.footer') }}</span>
          <span>{{ $t('landing.foot.privacy') }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-foot {
  position: relative;
  background: var(--canvas);
  /* The mark's navy house would vanish against the slab, so flip it to the
     on-water ink for this one block. */
  --logo-house: var(--on-water);
}
.foot-wave {
  position: relative;
  line-height: 0;
}
.foot-wave svg {
  display: block;
  width: 100%;
  height: 58px;
}
@media (min-width: 768px) { .foot-wave svg { height: 92px; } }
/* Higher than the navy it replaced: brown thinned over warm paper goes beige fast. */
.wave-back path { fill: var(--water-back); opacity: 0.7; }
.wave-front path { fill: var(--water); }
.wave-crest {
  stroke: var(--water-crest);
  stroke-width: 2;
  opacity: 0.5;
}
/* One shift = 1440 user units = two full wave periods. */
.is-flowing .wave-back { animation: wave-drift 27s linear infinite; }
.is-flowing .wave-front { animation: wave-drift 19s linear infinite; }
@keyframes wave-drift {
  from { transform: translateX(0); }
  to { transform: translateX(-1440px); }
}
.foot-body {
  background: linear-gradient(180deg, var(--water) 0%, var(--water-deep) 100%);
  color: var(--on-water);
  padding: 8px 0 28px;
}
@media (min-width: 768px) { .foot-body { padding: 16px 0 34px; } }
/* Beats the component's own text-ink utility: scoped attribute adds specificity. */
.foot-logo { color: var(--on-water); }
.foot-head {
  font-family: var(--font-display);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--on-water-2);
}
.foot-link {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  font-size: 0.93rem;
  color: var(--on-water);
  text-decoration-color: transparent;
  text-underline-offset: 4px;
  transition: text-decoration-color 160ms ease;
}
.foot-link:hover { text-decoration: underline; text-decoration-color: var(--water-crest); }
.foot-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px 22px;
  border-radius: 6px;
  border: 1.5px solid #F0705A;
  background: #F0705A;
  color: #1B0B08;
  font-family: var(--font-display);
  font-size: 0.93rem;
  font-weight: 700;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.foot-cta:hover { background: #FF9580; border-color: #FF9580; }
.foot-emergency {
  border-left: 4px solid #FCD34D;
  padding: 2px 0 2px 14px;
}
.foot-emergency-title {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.95rem;
  color: #FCD34D;
}
.foot-emergency p {
  margin-top: 3px;
  font-size: 0.87rem;
  line-height: 1.5;
  color: var(--on-water);
}
.foot-rule {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 20px;
  margin-top: 32px;
  padding-top: 18px;
  border-top: 1px solid rgb(255 255 255 / 0.14);
  font-size: 0.8rem;
  color: var(--on-water-2);
}
</style>
