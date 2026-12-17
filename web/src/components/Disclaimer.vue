<script setup lang="ts">
// The AI disclaimer (checklist S6), one design on every page: a sharp white card with a shield mark.
import Icon from './Icon.vue'
</script>

<template>
  <aside class="glass flex items-start gap-4 rounded-lg p-5 sm:p-6" aria-labelledby="h-disclaimer">
    <span class="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong" aria-hidden="true"><Icon name="shield" :size="18" /></span>
    <div class="min-w-0">
      <p id="h-disclaimer" class="eyebrow !text-accent-strong">{{ $t('landing.disclaimerTitle') }}</p>
      <p class="mt-1.5 text-sm leading-relaxed text-[var(--ink-2)]">{{ $t('landing.disclaimer') }}</p>
    </div>
  </aside>
</template>
