<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { locale } = useI18n()
function set(l: 'en' | 'ms') {
  locale.value = l
  try { localStorage.setItem('ccm-lang', l) } catch {}
  document.documentElement.lang = l
}
</script>

<template>
  <div class="glass inline-flex rounded-full p-1" role="group" aria-label="Language / Bahasa">
    <button
      v-for="l in (['en', 'ms'] as const)" :key="l" type="button"
      class="min-h-9 rounded-full px-4 text-sm font-semibold"
      :class="locale === l ? 'bg-ink text-canvas' : 'text-muted'"
      :aria-pressed="locale === l" @click="set(l)"
    >{{ l === 'en' ? 'English' : 'BM' }}</button>
  </div>
</template>
