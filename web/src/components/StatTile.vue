<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import Icon from './Icon.vue'

const props = defineProps<{ value: string | number; label: string; tone?: 'ok' | 'bad' | 'warn' | 'accent'; icon?: string; note?: string; highlight?: boolean }>()
const shown = ref<string | number>(props.value)
function countUp() {
  const end = props.value
  if (typeof end !== 'number' || end <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = end; return }
  const t0 = performance.now()
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / 720)
    shown.value = Math.round(end * (1 - (1 - k) ** 3))
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
onMounted(countUp)
watch(() => props.value, countUp)
</script>

<template>
  <div class="rounded-lg border border-line bg-surface p-5" :class="highlight ? 'border-t-[3px] border-t-[var(--accent)]' : ''">
    <div v-if="icon || note" class="mb-3 flex items-center justify-between gap-2">
      <Icon v-if="icon" :name="icon" :size="18" class="text-muted" />
      <span v-if="note" class="rounded bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">{{ note }}</span>
    </div>
    <p
      class="text-3xl font-bold tracking-tight tabular-nums"
      style="font-family: var(--font-display)"
      :class="{
        'text-ok': tone === 'ok',
        'text-bad': tone === 'bad',
        'text-warn': tone === 'warn',
        'text-accent-strong': tone === 'accent',
      }"
    >
      {{ shown }}
    </p>
    <p class="mt-1 text-sm text-muted">{{ label }}</p>
  </div>
</template>
