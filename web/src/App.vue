<script setup lang="ts">
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOperation } from './stores/operation'

// The AI writes in the page's language.
const { locale } = useI18n()
const op = useOperation()
watch(locale, (l) => { op.lang = l === 'ms' ? 'Malay' : 'English'; document.documentElement.lang = l }, { immediate: true })
</script>

<template>
  <RouterView />
</template>
