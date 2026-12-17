<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clearDemo, takeDemoToSave } from '../lib/demoSave'
import { toastError } from '../lib/toast'
import { useOperation } from '../stores/operation'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import Logo from './Logo.vue'
import NavDrawer from './NavDrawer.vue'
import ShellNav from './ShellNav.vue'
import LangToggle from './LangToggle.vue'
import ThemeToggle from './ThemeToggle.vue'

const account = useAccount()
const error = ref('')
onMounted(async () => { try { await account.load() } catch (e) { error.value = (e as Error).message; toastError(error.value) } })
const router = useRouter()
const op = useOperation()
const savingDemo = ref(false)
const demoError = ref('')
watch(() => account.me?.org?.id, async (org) => {
  const demo = org ? takeDemoToSave() : null
  if (!demo) return
  savingDemo.value = true
  op.startNew(demo.name)
  op.restore(demo.data)
  await op.save()
  savingDemo.value = false
  if (op.saving.status === 'error') { demoError.value = op.saving.error; return } // op.save() has already shown the toast
  clearDemo()
  router.push({ path: '/app', query: { savedDemo: op.opId!, name: op.opName } })
})
const narrow = ref(false)
// Breadcrumb (Figma): WORKSPACE / PAGE / operation name
const route = useRoute()
const crumbs = computed(() => {
  const p = route.path
  const key = p === '/app' ? 'dashboard' : p.startsWith('/app/operations/new') ? 'newOp' : p.startsWith('/app/operations') ? 'operations'
    : p.startsWith('/app/rosters') ? 'rosters' : p.startsWith('/app/rules') ? 'rules' : p.startsWith('/app/sop') ? 'sop' : 'settings'
  const opName = route.params.id && key === 'operations' ? op.opName : ''
  return [key, ...(opName ? [opName] : [])]
})
const menu = ref(false)
</script>

<template>
  <div class="relative min-h-dvh md:grid" :class="narrow ? 'md:grid-cols-[76px_1fr]' : 'md:grid-cols-[236px_1fr]'">
    <!-- phone top bar -->
    <header class="glass-bar sticky top-0 z-30 flex items-center gap-2 border-b border-line px-3 py-1.5 md:hidden">
      <button class="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-surface-solid" :aria-label="$t('shell.open')" :aria-expanded="menu" @click="menu = true">
        <Icon name="menu" />
      </button>
      <Logo />
      <div class="ml-auto flex shrink-0 items-center gap-1"><LangToggle /><ThemeToggle /></div>
    </header>
    <NavDrawer v-model="menu">
      <div class="px-2 pb-3"><Logo /></div>
      <ShellNav class="flex flex-1 flex-col" />
    </NavDrawer>

    <!-- desktop flat sidebar -->
    <aside class="z-20 hidden flex-col border-r border-line bg-[var(--surface)] p-4 md:sticky md:top-0 md:flex md:h-dvh">
      <div class="relative mb-4 flex items-center gap-2 border-b border-line pb-3" :class="narrow ? 'justify-center' : 'justify-between'">
        <Logo :compact="narrow" wrap />
        <!-- collapsed: a round button on the sidebar's edge, level with the logo -->
        <button class="grid shrink-0 place-items-center text-muted hover:text-ink"
                :class="narrow ? 'absolute -right-[1.85rem] top-1 z-20 size-7 rounded-full border border-line bg-surface shadow-sm hover:bg-surface-solid' : 'size-8 rounded-md hover:bg-surface-solid'"
                :aria-label="$t(narrow ? 'shell.expand' : 'shell.collapse')"
                :aria-expanded="!narrow" @click="narrow = !narrow"><Icon :name="narrow ? 'right' : 'left'" :size="14" /></button>
      </div>
      <ShellNav :narrow="narrow" class="flex flex-1 flex-col" />
    </aside>

    <div class="kampung-skyline pointer-events-none fixed inset-x-0 bottom-0 z-0" aria-hidden="true" />
    <main class="relative z-10 min-w-0 p-4 md:px-10 md:py-5"><div class="mx-auto w-full max-w-[1200px]"><!-- one centred column for every signed-in page -->
      <div class="mb-6 hidden items-center justify-between gap-4 border-b border-line pb-4 md:flex">
        <nav :aria-label="$t('shell.breadcrumb')" class="min-w-0">
          <ol class="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted" style="font-family: var(--font-display)">
            <li>{{ $t('nav.workspace') }}</li>
            <li v-for="(c, i) in crumbs" :key="c" class="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" class="text-line-strong">/</span>
              <span class="truncate" :class="i === crumbs.length - 1 ? 'text-accent-strong' : ''" :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{ i === 0 ? $t('nav.' + c) : c }}</span>
            </li>
          </ol>
        </nav>
        <div class="flex shrink-0 items-center gap-1 sm:gap-2"><LangToggle /><ThemeToggle /></div>
      </div>
      <p v-if="savingDemo" class="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface p-4 font-semibold" role="status"><span class="loading-bar w-16" />{{ $t('saveDemo.saving') }}</p>
      <p v-if="demoError" class="usa-alert usa-alert--error mb-4 font-semibold text-bad" role="alert">{{ $t('saveDemo.failed') }} {{ demoError }}</p>
      <p v-if="error" class="usa-alert usa-alert--error font-semibold text-bad" role="alert">{{ error }}</p>
      <RouterView v-else-if="account.me" v-slot="{ Component, route }">
        <Transition name="page" mode="out-in"><component :is="Component" :key="route.path.startsWith('/app/operations') ? 'op' : route.path" /></Transition>
      </RouterView>
    </div></main>
  </div>
</template>
