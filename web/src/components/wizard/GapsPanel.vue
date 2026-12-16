<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import StatusIndicator from '../StatusIndicator.vue'

// One row per planned crew, in the same order as the cards beside it.
defineProps<{ rows: { anchor: string; title: string; ready: boolean; items: string[] }[]; count: number }>()

// The panel is pinned beside the cards on a wide screen and folds into a pinned strip below it,
// so the list of what is missing stays on screen while you read any house.
const mq = window.matchMedia('(min-width: 1024px)')
const wide = ref(mq.matches)
const open = ref(false)
const onChange = (e: MediaQueryListEvent) => (wide.value = e.matches)
mq.addEventListener('change', onChange)
onBeforeUnmount(() => mq.removeEventListener('change', onChange))

function jump(anchor: string) {
  const el = document.getElementById(anchor)
  if (!el) return
  el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
</script>

<template>
  <section
    class="sticky top-16 flex flex-col rounded-lg border border-line bg-surface"
    :class="wide ? 'max-h-[calc(100dvh-5rem)] self-start' : 'z-10 shadow-md'"
    :aria-label="$t('plan.gaps')"
  >
    <div class="flex shrink-0 items-center gap-2.5 rounded-t-lg bg-surface px-4" :class="wide ? 'py-3' : ''">
      <StatusIndicator :kind="count ? 'bad' : 'ok'" :label="$t('plan.gaps')" />
      <span class="rounded bg-surface-solid px-2 py-0.5 text-xs font-bold tabular-nums text-ink">{{ count }}</span>
      <button
        v-if="!wide"
        type="button"
        class="ml-auto min-h-11 font-semibold text-accent-strong underline underline-offset-3"
        :aria-expanded="open"
        aria-controls="gaps-list"
        @click="open = !open"
      >{{ open ? $t('inputs.hide') : $t('plan.view') }}</button>
    </div>

    <ol id="gaps-list" v-show="wide || open" class="min-h-0 flex-1 divide-y divide-line overflow-y-auto border-t border-line">
      <li v-for="r in rows" :key="r.anchor" class="px-4 py-3">
        <button
          type="button"
          class="flex w-full items-center gap-2 text-left text-sm font-bold text-ink hover:text-accent-strong"
          @click="jump(r.anchor)"
        >
          <span class="min-w-0 flex-1 truncate">{{ r.title }}</span>
          <span class="shrink-0 text-xs font-semibold text-muted">{{ r.ready ? $t('plan.ready') : $t('plan.notReady') }}</span>
        </button>
        <ul v-if="r.items.length" class="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[var(--ink-2)]">
          <li v-for="(item, i) in r.items" :key="i">{{ item }}</li>
        </ul>
        <p v-else class="mt-1 text-xs text-muted">{{ $t('plan.noGap') }}</p>
      </li>
    </ol>

    <!-- Fixing a gap starts right under the list of gaps: the form stays put while the list scrolls. -->
    <div v-if="$slots.default" v-show="wide || open" class="shrink-0 border-t border-line p-4">
      <slot />
    </div>
  </section>
</template>
