<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import Icon from './Icon.vue'

// One number with its label. highlight = the coral card; numbers count up (not when the device asks for less motion).
const props = defineProps<{ value: string | number; label: string; tone?: 'ok' | 'bad' | 'warn' | 'accent'; icon?: string; note?: string; highlight?: boolean }>()
const shown = ref<string | number>(props.value)
function countUp() {
  const end = props.value
  if (typeof end !== 'number' || end <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = end; return }
  const t0 = performance.now()
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / 1000)
    shown.value = Math.round(end * (1 - (1 - k) ** 3))
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
onMounted(countUp)
watch(() => props.value, countUp)
</script>

<template>
  <div class="lift rounded-3xl p-5" :class="highlight ? 'card-accent' : 'glass'">
    <div class="flex items-start justify-between gap-2">
      <span v-if="icon" class="grid size-10 place-items-center rounded-2xl" :class="highlight ? 'bg-white/20' : 'bg-surface-solid shadow-sm'"><Icon :name="icon" :size="18" /></span>
      <span v-if="note" class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="highlight ? 'bg-white/20' : 'bg-ok-soft text-ok'">{{ note }}</span>
    </div>
    <p class="text-4xl font-bold tracking-normal" :class="[icon ? 'mt-4' : '', highlight ? '' : { 'text-ok': tone === 'ok', 'text-bad': tone === 'bad', 'text-warn': tone === 'warn', 'text-accent-strong': tone === 'accent' }]">
      {{ shown }}
    </p>
    <p class="mt-1 text-sm" :class="highlight ? 'text-white/90' : 'text-muted'">{{ label }}</p>
  </div>
</template>
