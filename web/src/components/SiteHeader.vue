<script setup lang="ts">
import { features } from '../config/features'
import LangToggle from './LangToggle.vue'
import Logo from './Logo.vue'
defineProps<{ cta?: boolean }>()
</script>

<template>
  <header class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5">
    <Logo />
    <div class="flex items-center gap-2">
      <LangToggle />
      <RouterLink v-if="features.accounts && $route.path !== '/login' && !$route.path.startsWith('/join')" to="/login" class="btn-ghost">{{ $t('signIn') }}</RouterLink>
      <RouterLink v-if="cta && features.demo" to="/demo" class="btn-primary hidden sm:inline-flex">{{ $t('tryDemo') }}</RouterLink>
    </div>
  </header>
</template>
