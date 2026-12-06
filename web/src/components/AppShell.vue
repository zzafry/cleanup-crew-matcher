<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { isOn, type Feature } from '../config/features'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import LangToggle from './LangToggle.vue'
import Logo from './Logo.vue'

const account = useAccount()
const router = useRouter()
const error = ref('')
onMounted(async () => { try { await account.load() } catch (e) { error.value = (e as Error).message } })

const sections: { title: string; links: { to: string; key: string; icon: string; feature?: Feature; badge?: () => number }[] }[] = [
  { title: 'main', links: [{ to: '/app', key: 'dashboard', icon: 'home' }, { to: '/app/operations/new', key: 'newOp', icon: 'spark' }] },
  { title: 'workspace', links: [
    { to: '/app/rosters', key: 'rosters', icon: 'users', badge: () => account.pendingCount },
    { to: '/app/rules', key: 'rules', icon: 'shield' },
    { to: '/app/sop', key: 'sop', icon: 'alert', feature: 'sop' },
  ] },
  { title: 'system', links: [{ to: '/app/settings', key: 'settings', icon: 'code' }] },
]
const narrow = ref(false) // collapsed to icons (wide screens only)
async function signOut() {
  await account.signOut()
  router.replace('/')
}
</script>

<template>
  <div class="min-h-dvh md:grid" :class="narrow ? 'md:grid-cols-[92px_1fr]' : 'md:grid-cols-[264px_1fr]'">
    <aside class="glass m-3 flex flex-col rounded-[1.75rem] p-3 md:sticky md:top-3 md:h-[calc(100dvh-1.5rem)]">
      <div class="mb-3 flex items-center justify-between gap-2 px-1 pt-1">
        <Logo :compact="narrow" />
        <button class="hidden size-8 place-items-center rounded-full bg-surface-solid shadow-sm md:grid" :aria-label="$t(narrow ? 'shell.expand' : 'shell.collapse')"
                :aria-expanded="!narrow" @click="narrow = !narrow"><Icon :name="narrow ? 'right' : 'left'" :size="14" /></button>
      </div>
      <p v-if="account.me?.org && !narrow" class="mb-2 rounded-2xl bg-surface-solid/70 px-3 py-2 text-sm">
        <span class="block font-bold">{{ account.me.org.name }}</span>
        <span class="text-muted">{{ $t(`settings.role.${account.me.role}`) }}</span>
      </p>
      <nav v-if="account.me?.org" aria-label="App">
        <template v-for="sec in sections" :key="sec.title">
          <p v-if="!narrow" class="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-muted">{{ $t(`shell.${sec.title}`) }}</p>
          <hr v-else class="mx-3 my-2 border-line" />
          <template v-for="l in sec.links" :key="l.to">
            <RouterLink v-if="isOn(l.feature)" :to="l.to" :title="narrow ? $t('nav.' + l.key) : undefined"
                        class="flex items-center gap-2.5 rounded-full px-3 py-2.5 text-sm font-medium text-ink/75 transition-colors hover:bg-surface-solid/60"
                        :class="narrow ? 'justify-center' : ''" exact-active-class="!bg-surface-solid !text-ink shadow-sm">
              <Icon :name="l.icon" :size="18" /><span v-if="!narrow" class="flex-1">{{ $t('nav.' + l.key) }}</span>
              <span v-if="l.badge?.() && !narrow" class="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{{ l.badge() }}</span>
            </RouterLink>
          </template>
        </template>
      </nav>
      <div class="mt-auto space-y-3 pt-4">
        <div v-if="account.me" class="flex items-center gap-2.5 rounded-2xl bg-surface-solid/70 p-2" :class="narrow ? 'justify-center' : ''">
          <span class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style="background-image: var(--accent-grad)" aria-hidden="true">{{ account.me.email[0]?.toUpperCase() }}</span>
          <span v-if="!narrow" class="min-w-0 truncate text-xs text-muted">{{ account.me.email }}</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2"><LangToggle v-if="!narrow" /><button class="btn-ghost min-h-9 px-3 text-sm" @click="signOut">{{ $t('account.signOut') }}</button></div>
      </div>
    </aside>
    <main class="min-w-0 p-3 md:p-6">
      <p v-if="error" class="glass rounded-2xl p-4 font-semibold text-bad" role="alert">{{ error }}</p>
      <RouterView v-else-if="account.me" v-slot="{ Component, route }">
        <!-- an operation keeps one key: its first save turns /operations/new into /operations/<id> and must not reload the page -->
        <Transition name="page" mode="out-in"><component :is="Component" :key="route.path.startsWith('/app/operations') ? 'op' : route.path" /></Transition>
      </RouterView>
    </main>
  </div>
</template>
