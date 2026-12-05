<script setup lang="ts">
defineProps<{ tone?: 'ok' | 'bad' | 'warn' | 'accent' | 'plain' }>()
</script>

<template>
  <span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
        :class="{
          'bg-ok-soft text-ok': tone === 'ok', 'bg-bad-soft text-bad': tone === 'bad', 'bg-warn-soft text-warn': tone === 'warn',
          'bg-accent-soft text-accent-strong': tone === 'accent', 'glass text-ink': !tone || tone === 'plain',
        }"><slot /></span>
</template>
