<script setup lang="ts">
defineProps<{ kind: 'ok' | 'handoff' | 'warn' | 'bad' | 'muted'; label: string }>()
</script>

<template>
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold" :class="kind === 'muted' ? 'font-semibold text-muted' : 'text-ink'">
    <svg v-if="kind === 'ok'" class="size-[15px] shrink-0 text-[var(--ok)]" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path d="M5 8.2 7.1 10.3 11.2 5.8" fill="none" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <svg v-else-if="kind === 'handoff'" class="size-[15px] shrink-0 text-[var(--handoff)]" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.5 15 14H1L8 1.5Z" fill="currentColor" />
      <path d="M8 6v4m0 2h.01" stroke="var(--surface)" stroke-width="1.7" stroke-linecap="round" />
    </svg>
    <svg v-else-if="kind === 'warn'" class="size-[15px] shrink-0 text-[var(--warn)]" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.2 14.8 8 8 14.8 1.2 8 8 1.2Z" fill="currentColor" />
      <path d="M8 5v3.5m0 2.3h.01" stroke="var(--surface)" stroke-width="1.7" stroke-linecap="round" />
    </svg>
    <svg v-else-if="kind === 'bad'" class="size-[15px] shrink-0 text-[var(--bad)]" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="currentColor" />
      <path d="M5.3 5.3 10.7 10.7M10.7 5.3 5.3 10.7" stroke="var(--surface)" stroke-width="1.8" stroke-linecap="round" />
    </svg>
    <svg v-else class="size-[15px] shrink-0 text-muted" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8" />
    </svg>
    <span>{{ label }}</span>
  </span>
</template>
