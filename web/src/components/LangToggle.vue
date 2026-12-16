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
  <div class="inline-flex items-center gap-0.5" role="group" aria-label="Language / Bahasa">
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
