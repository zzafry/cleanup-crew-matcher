<script setup lang="ts">
import { useI18n } from 'vue-i18n'
defineProps<{ pill?: boolean }>() // pill: the Figma segmented control in the app's top bar
const { locale } = useI18n()
function set(l: 'en' | 'ms') {
  locale.value = l
  try { localStorage.setItem('ccm-lang', l) } catch {}
  document.documentElement.lang = l
}
</script>

<template>
  <div v-if="pill" class="inline-flex items-center gap-0.5 rounded-full border border-line bg-surface p-1" role="group" aria-label="Language / Bahasa">
    <button v-for="l in (['en', 'ms'] as const)" :key="l" type="button"
            class="min-h-8 min-w-10 rounded-full px-2.5 text-xs font-bold transition-colors"
            :class="locale === l ? 'bg-accent text-on-accent' : 'text-ink/75 hover:text-ink'"
            :aria-pressed="locale === l" @click="set(l)">{{ l === 'en' ? 'EN' : 'BM' }}</button>
  </div>
  <div v-else class="inline-flex items-center gap-0.5" role="group" aria-label="Language / Bahasa">
    <button
      type="button"
      class="inline-flex min-h-11 min-w-[38px] items-center justify-center rounded-md px-1.5 text-sm font-semibold transition-colors hover:bg-surface-solid hover:text-ink sm:min-w-11 sm:px-2"
      :class="locale === 'en' ? 'font-bold text-ink underline decoration-2 underline-offset-4' : 'text-ink/70'"
      :aria-pressed="locale === 'en'"
      @click="set('en')"
    >EN</button>
    <span class="select-none text-line" aria-hidden="true">|</span>
    <button
      type="button"
      class="inline-flex min-h-11 min-w-[38px] items-center justify-center rounded-md px-1.5 text-sm font-semibold transition-colors hover:bg-surface-solid hover:text-ink sm:min-w-11 sm:px-2"
      :class="locale === 'ms' ? 'font-bold text-ink underline decoration-2 underline-offset-4' : 'text-ink/70'"
      :aria-pressed="locale === 'ms'"
      @click="set('ms')"
    >BM</button>
  </div>
</template>
