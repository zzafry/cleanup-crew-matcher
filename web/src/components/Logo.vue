<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isSignedIn } from '../lib/auth'
defineProps<{ compact?: boolean }>()
// signed in, the logo leads to the dashboard instead of the public home page
const to = ref('/')
onMounted(async () => { if (await isSignedIn()) to.value = '/app' })
</script>

<template>
  <RouterLink :to="to" class="inline-flex items-center gap-2.5 font-bold tracking-normal">
    <!-- team logo (public/logo.svg); the house follows the theme so it stays visible in dark mode -->
    <svg width="36" height="36" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M167.5 61 A78 78 0 1 1 139 32.5" fill="none" stroke="#0F766E" stroke-width="14" stroke-linecap="round" />
      <circle cx="167.5" cy="61" r="9" fill="#F97316" />
      <path d="M66 104 L100 72 L134 104" fill="none" stroke="var(--logo-house)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M76 96 V132 H124 V96" fill="none" stroke="var(--logo-house)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M88 114 L98 124 L114 106" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M42 150 Q56 138 70 150 T98 150 T126 150 T158 150" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" />
    </svg>
    <span v-if="!compact">{{ $t('brand') }}</span>
    <span v-else class="sr-only">{{ $t('brand') }}</span>
  </RouterLink>
</template>
