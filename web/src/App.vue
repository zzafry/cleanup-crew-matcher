<script setup lang="ts">
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { online } from './lib/offline'
import { useOperation } from './stores/operation'
import ToastHost from './components/ToastHost.vue'

// The AI writes in the page's language.
const { locale } = useI18n()
const op = useOperation()
watch(locale, (l) => { op.lang = l === 'ms' ? 'Malay' : 'English'; document.documentElement.lang = l }, { immediate: true })
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <Transition name="page" mode="out-in"><component :is="Component" :key="route.matched[0]?.path" /></Transition>
  </RouterView>
  <p v-if="!online" class="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl bg-ink p-3 text-center text-sm font-semibold text-canvas shadow-lg" role="status">
    {{ $t('offline.banner') }}
  </p>
  <ToastHost />
</template>
