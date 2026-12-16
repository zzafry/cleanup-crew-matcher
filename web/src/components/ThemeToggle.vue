<script setup lang="ts">
import { theme, toggleTheme } from '../lib/theme'
</script>

<template>
  <button
    type="button"
    class="inline-flex min-h-11 min-w-[38px] shrink-0 items-center justify-center rounded-md text-ink/80 transition-colors hover:bg-surface-solid hover:text-ink sm:min-w-11"
    :aria-label="$t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')"
    :title="$t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')"
    :aria-pressed="theme === 'dark'"
    @click="toggleTheme"
  >
    <svg v-if="theme === 'dark'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" /><path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" /><path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
    </svg>
    <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  </button>
</template>
