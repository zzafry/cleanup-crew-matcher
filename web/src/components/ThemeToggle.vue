<script setup lang="ts">
import { theme, toggleTheme } from '../lib/theme'
import Icon from './Icon.vue'
</script>

<template>
  <button type="button" class="glass grid size-11 shrink-0 place-items-center rounded-full text-ink transition-transform active:scale-95"
          :aria-label="$t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')" :title="$t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')" @click="toggleTheme">
    <Transition name="pop" mode="out-in"><Icon :key="theme" :name="theme === 'dark' ? 'sun' : 'moon'" :size="20" /></Transition>
  </button>
</template>
