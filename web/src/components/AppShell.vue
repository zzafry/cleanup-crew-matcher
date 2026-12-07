<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import Logo from './Logo.vue'
import NavDrawer from './NavDrawer.vue'
import ShellNav from './ShellNav.vue'
import ThemeToggle from './ThemeToggle.vue'

const account = useAccount()
const error = ref('')
onMounted(async () => { try { await account.load() } catch (e) { error.value = (e as Error).message } })
const narrow = ref(false) // sidebar collapsed to icons (computer only)
const menu = ref(false) // phone menu open
</script>

<template>
  <div class="min-h-dvh md:grid" :class="narrow ? 'md:grid-cols-[92px_1fr]' : 'md:grid-cols-[264px_1fr]'">
    <!-- phone: slim top bar, the menu slides in -->
    <header class="glass sticky top-2 z-30 mx-2 mt-2 flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 md:hidden">
      <button class="relative grid size-10 shrink-0 place-items-center rounded-full bg-surface-solid shadow-sm" :aria-label="$t('shell.open')" :aria-expanded="menu" @click="menu = true">
        <Icon name="menu" />
        <span v-if="account.pendingCount" class="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white" :title="$t('dash.tiles.pending')">{{ account.pendingCount }}</span>
      </button>
      <Logo />
      <ThemeToggle class="ml-auto size-10" />
    </header>
    <NavDrawer v-model="menu">
      <div class="px-2 pb-2"><Logo /></div>
      <ShellNav class="flex flex-1 flex-col" />
    </NavDrawer>

    <aside class="glass m-3 hidden flex-col rounded-[1.75rem] p-3 md:sticky md:top-3 md:flex md:h-[calc(100dvh-1.5rem)]">
      <div class="mb-3 flex items-center justify-between gap-2 px-1 pt-1">
        <Logo :compact="narrow" />
        <button class="grid size-8 place-items-center rounded-full bg-surface-solid shadow-sm" :aria-label="$t(narrow ? 'shell.expand' : 'shell.collapse')"
                :aria-expanded="!narrow" @click="narrow = !narrow"><Icon :name="narrow ? 'right' : 'left'" :size="14" /></button>
      </div>
      <ShellNav :narrow="narrow" class="flex flex-1 flex-col" />
    </aside>
    <main class="min-w-0 p-3 md:p-6 lg:p-10">
      <div class="mb-2 hidden justify-end md:flex"><ThemeToggle /></div>
      <p v-if="error" class="glass rounded-2xl p-4 font-semibold text-bad" role="alert">{{ error }}</p>
      <RouterView v-else-if="account.me" v-slot="{ Component, route }">
        <!-- an operation keeps one key: its first save turns /operations/new into /operations/<id> and must not reload the page -->
        <Transition name="page" mode="out-in"><component :is="Component" :key="route.path.startsWith('/app/operations') ? 'op' : route.path" /></Transition>
      </RouterView>
    </main>
  </div>
</template>
