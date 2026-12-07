<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isSignedIn } from '../lib/auth'
defineProps<{ compact?: boolean }>()
// signed in, the logo leads to the dashboard instead of the public home page
const to = ref('/')
onMounted(async () => { if (await isSignedIn()) to.value = '/app' })
</script>

<template>
  <RouterLink :to="to" class="inline-flex items-center gap-2.5 font-bold tracking-tight">
    <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="var(--accent-strong)" />
      <path d="M8 18l10-9 10 9v10H8z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M18 16c-2.2 3.3-3.3 4.6-3.3 6.2a3.3 3.3 0 0 0 6.6 0c0-1.6-1.1-2.9-3.3-6.2z" fill="#fff" />
    </svg>
    <span v-if="!compact">{{ $t('brand') }}</span>
    <span v-else class="sr-only">{{ $t('brand') }}</span>
  </RouterLink>
</template>
