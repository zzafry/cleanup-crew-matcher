<script setup lang="ts">
import { isOn, type Feature } from '../config/features'
import LangToggle from './LangToggle.vue'

const links: { to: string; key: string; feature?: Feature }[] = [
  { to: '/app', key: 'dashboard' },
  { to: '/app/operations/new', key: 'newOp' },
  { to: '/app/rosters', key: 'rosters', feature: 'rosterImport' },
  { to: '/app/rules', key: 'rules', feature: 'hardRules' },
  { to: '/app/sop', key: 'sop', feature: 'sop' },
  { to: '/app/settings', key: 'settings' },
]
</script>

<template>
  <div class="min-h-dvh md:grid md:grid-cols-[260px_1fr]">
    <aside class="glass m-3 flex flex-col gap-1 rounded-3xl p-4 md:sticky md:top-3 md:h-[calc(100dvh-1.5rem)]">
      <RouterLink to="/" class="mb-4 px-3 text-lg font-bold">{{ $t('brand') }}</RouterLink>
      <nav aria-label="App">
        <template v-for="l in links" :key="l.to">
          <RouterLink
            v-if="isOn(l.feature)" :to="l.to"
            class="block rounded-xl px-3 py-2.5 font-medium text-muted hover:bg-surface"
            exact-active-class="bg-surface-solid text-ink shadow-sm"
          >{{ $t('nav.' + l.key) }}</RouterLink>
        </template>
      </nav>
      <div class="mt-auto"><LangToggle /></div>
    </aside>
    <main class="p-3 md:p-6"><RouterView /></main>
  </div>
</template>
