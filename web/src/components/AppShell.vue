<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { clearDemo, takeDemoToSave } from '../lib/demoSave'
import { toastError } from '../lib/toast'
import { useOperation } from '../stores/operation'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import Logo from './Logo.vue'
import NavDrawer from './NavDrawer.vue'
import ShellNav from './ShellNav.vue'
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
const menu = ref(false)
</script>

<template>
  <div class="min-h-dvh md:grid" :class="narrow ? 'md:grid-cols-[76px_1fr]' : 'md:grid-cols-[248px_1fr]'">
    <!-- phone top bar -->
    <header class="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-surface px-3 py-1.5 md:hidden">
      <button class="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-surface-solid" :aria-label="$t('shell.open')" :aria-expanded="menu" @click="menu = true">
        <Icon name="menu" />
      </button>
      <Logo />
      <ThemeToggle class="ml-auto" />
    </header>
    <NavDrawer v-model="menu">
      <div class="px-2 pb-3"><Logo /></div>
      <ShellNav class="flex flex-1 flex-col" />
    </NavDrawer>

    <!-- desktop flat sidebar -->
    <aside class="hidden flex-col border-r border-line bg-surface p-4 md:sticky md:top-0 md:flex md:h-dvh">
      <div class="mb-4 flex items-center justify-between gap-2 border-b border-line pb-3">
        <Logo :compact="narrow" />
        <button class="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-solid hover:text-ink" :aria-label="$t(narrow ? 'shell.expand' : 'shell.collapse')"
                :aria-expanded="!narrow" @click="narrow = !narrow"><Icon :name="narrow ? 'right' : 'left'" :size="14" /></button>
      </div>
      <ShellNav :narrow="narrow" class="flex flex-1 flex-col" />
    </aside>

    <main class="min-w-0 p-4 md:p-8">
      <div class="mb-3 hidden justify-end md:flex"><ThemeToggle /></div>
      <p v-if="savingDemo" class="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface p-4 font-semibold" role="status"><span class="loading-bar w-16" />{{ $t('saveDemo.saving') }}</p>
      <p v-if="demoError" class="usa-alert usa-alert--error mb-4 font-semibold text-bad" role="alert">{{ $t('saveDemo.failed') }} {{ demoError }}</p>
      <p v-if="error" class="usa-alert usa-alert--error font-semibold text-bad" role="alert">{{ error }}</p>
      <RouterView v-else-if="account.me" v-slot="{ Component, route }">
        <Transition name="page" mode="out-in"><component :is="Component" :key="route.path.startsWith('/app/operations') ? 'op' : route.path" /></Transition>
      </RouterView>
    </main>
  </div>
</template>
