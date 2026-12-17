<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isSignedIn } from '../lib/auth'
defineProps<{ compact?: boolean; shrink?: boolean; wrap?: boolean }>() // shrink: icon only on narrow phones, to make room in the header
const to = ref('/')
onMounted(async () => { if (await isSignedIn()) to.value = '/app' })
</script>

<template>
  <RouterLink :to="to" class="inline-flex min-w-0 items-center gap-2 text-[0.95rem] font-bold tracking-tight text-ink sm:gap-2.5 sm:text-base" :class="wrap ? 'leading-tight' : 'whitespace-nowrap'" style="font-family: var(--font-display)">
    <svg class="size-[30px] shrink-0 sm:size-8" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M167.5 61 A78 78 0 1 1 139 32.5" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" />
      <circle cx="167.5" cy="61" r="9" fill="#F97316" />
      <path d="M66 104 L100 72 L134 104" fill="none" stroke="var(--logo-house)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M76 96 V132 H124 V96" fill="none" stroke="var(--logo-house)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M88 114 L98 124 L114 106" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M42 150 Q56 138 70 150 T98 150 T126 150 T158 150" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" />
    </svg>
    <span v-if="!compact" :class="shrink ? 'max-[430px]:sr-only' : ''">{{ $t('brand') }}</span>
    <span v-else class="sr-only">{{ $t('brand') }}</span>
  </RouterLink>
</template>
