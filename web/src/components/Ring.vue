<script setup lang="ts">
import { onMounted, ref } from 'vue'

// Progress ring for the coral summary cards: value 0..1, a big centre text and a small caption.
const props = defineProps<{ value: number; text: string; caption?: string; size?: number }>()
const R = 42
const C = 2 * Math.PI * R
// starts empty and sweeps to its value when it appears, in step with the count-up numbers
const shown = ref(0)
onMounted(() => requestAnimationFrame(() => requestAnimationFrame(() => (shown.value = 1))))
</script>

<template>
  <div class="relative grid shrink-0 place-items-center" :style="{ width: `${size ?? 132}px`, height: `${size ?? 132}px` }">
    <svg viewBox="0 0 100 100" class="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" :r="R" fill="none" stroke="rgb(255 255 255 / 0.25)" stroke-width="7" />
      <circle cx="50" cy="50" :r="R" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"
              :stroke-dasharray="C" :stroke-dashoffset="C * (1 - shown * Math.min(1, Math.max(0, props.value)))" class="transition-[stroke-dashoffset] duration-1000 ease-[var(--ease-out)]" />
    </svg>
    <p class="text-center leading-tight"><span class="block text-2xl font-bold">{{ text }}</span><span v-if="caption" class="text-xs text-white/85">{{ caption }}</span></p>
  </div>
</template>
