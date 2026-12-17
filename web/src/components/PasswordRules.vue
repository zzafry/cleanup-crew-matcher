<script setup lang="ts">
// Live password checklist under the password box: each rule ticks as it is met (lib/password.ts = the Cognito policy).
import { computed } from 'vue'
import { passwordChecks } from '../lib/password'

const props = defineProps<{ password: string }>()
const checks = computed(() => passwordChecks(props.password))
</script>

<template>
  <ul class="grid gap-1.5 text-sm" :aria-label="$t('password.title')" aria-live="polite">
    <li v-for="c in checks" :key="c.key" class="flex items-center gap-2" :class="c.ok ? 'font-semibold text-ok' : 'text-muted'">
      <svg viewBox="0 0 16 16" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle v-if="!c.ok" cx="8" cy="8" r="6" />
        <template v-else><circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" /><path d="m5 8.2 2 2 4-4.4" stroke="var(--surface)" /></template>
      </svg>
      <span>{{ $t(`password.${c.key}`) }}<span class="sr-only">: {{ c.ok ? $t('password.met') : $t('password.notMet') }}</span></span>
    </li>
  </ul>
</template>
