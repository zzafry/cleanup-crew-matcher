<script setup lang="ts">
import GlassCard from '../components/GlassCard.vue'
// Placeholder for a module that is planned but not built yet.
</script>

<template>
  <div class="mx-auto max-w-3xl p-6">
    <GlassCard>
      <p class="text-sm font-semibold uppercase tracking-wide text-accent-strong">{{ $route.meta.module }}</p>
      <h1 class="mt-2 text-2xl font-bold">{{ $t('planned', { module: $route.meta.module }) }}</h1>
      <p class="mt-2 text-muted">docs/v2/PLAN.md</p>
    </GlassCard>
  </div>
</template>
