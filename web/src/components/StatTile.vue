<script setup lang="ts">
defineProps<{ value: string | number; label: string; tone?: 'ok' | 'bad' | 'warn' | 'accent' }>()
</script>

<template>
  <div class="glass rounded-2xl p-5">
    <p
      class="text-4xl font-bold tracking-tight"
      :class="{ 'text-ok': tone === 'ok', 'text-bad': tone === 'bad', 'text-warn': tone === 'warn', 'text-accent-strong': tone === 'accent' }"
    >
      {{ value }}
    </p>
    <p class="mt-1 text-sm text-muted">{{ label }}</p>
  </div>
</template>
