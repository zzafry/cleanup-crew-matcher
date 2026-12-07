<script setup lang="ts">
import { ref } from 'vue'
import { features } from '../config/features'
import Icon from './Icon.vue'
import LangToggle from './LangToggle.vue'
import Logo from './Logo.vue'
import NavDrawer from './NavDrawer.vue'
import ThemeToggle from './ThemeToggle.vue'
defineProps<{ cta?: boolean }>()
const menu = ref(false)
const links = [
  { to: '/', key: 'home', icon: 'home' },
  ...(features.demo ? [{ to: '/demo', key: 'demo', icon: 'spark' }] : []),
  ...(features.accounts ? [{ to: '/login', key: 'signIn', icon: 'users' }] : []),
]
</script>

<template>
  <header class="mx-auto flex max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-10 py-3 sm:justify-between sm:py-5">
    <button class="glass grid size-11 shrink-0 place-items-center rounded-full sm:hidden" :aria-label="$t('shell.open')" :aria-expanded="menu" @click="menu = true"><Icon name="menu" /></button>
    <Logo />
    <!-- computer and tablet -->
    <ThemeToggle class="ml-auto sm:hidden" />
    <div class="hidden items-center gap-2 sm:flex">
      <LangToggle />
      <RouterLink v-if="features.accounts && $route.path !== '/login' && !$route.path.startsWith('/join')" to="/login" class="btn-ghost">{{ $t('signIn') }}</RouterLink>
      <RouterLink v-if="cta && features.demo" to="/demo" class="btn-primary">{{ $t('tryDemo') }}</RouterLink>
      <ThemeToggle />
    </div>
    <!-- phone: everything else is in the menu (button on the left) -->
    <NavDrawer v-model="menu">
      <div class="px-2 pb-3"><Logo /></div>
      <nav :aria-label="$t('shell.menu')" class="space-y-1">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="flex items-center gap-3 rounded-full px-4 py-3 font-medium hover:bg-surface-solid/60"
                    exact-active-class="!bg-surface-solid shadow-sm"><Icon :name="l.icon" :size="18" />{{ $t(`shell.public.${l.key}`) }}</RouterLink>
      </nav>
      <div class="mt-auto space-y-3 pt-6">
        <LangToggle />
        <RouterLink v-if="features.demo" to="/demo" class="btn-primary w-full">{{ $t('tryDemo') }}<Icon name="right" :size="18" /></RouterLink>
      </div>
    </NavDrawer>
  </header>
</template>
