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

const links: { to: string; key: string; icon: string; feature?: Feature }[] = [
  { to: '/app', key: 'dashboard', icon: 'home' },
  { to: '/app/operations/new', key: 'newOp', icon: 'spark' },
  { to: '/app/rosters', key: 'rosters', icon: 'users' },
  { to: '/app/rules', key: 'rules', icon: 'shield' },
  { to: '/app/sop', key: 'sop', icon: 'alert', feature: 'sop' },
  { to: '/app/settings', key: 'settings', icon: 'code' },
]
async function signOut() {
  await account.signOut()
  router.replace('/')
}
</script>

<template>
  <div class="min-h-dvh md:grid md:grid-cols-[260px_1fr]">
    <aside class="glass m-3 flex flex-col gap-1 rounded-3xl p-4 md:sticky md:top-3 md:h-[calc(100dvh-1.5rem)]">
      <div class="mb-4 px-1"><Logo /></div>
      <p v-if="account.me?.org" class="mb-3 rounded-2xl bg-surface-solid px-3 py-2 text-sm shadow-sm">
        <span class="block font-bold">{{ account.me.org.name }}</span>
        <span class="text-muted">{{ $t(`settings.role.${account.me.role}`) }}</span>
      </p>
      <nav v-if="account.me?.org" aria-label="App" class="space-y-0.5">
        <template v-for="l in links" :key="l.to">
          <RouterLink v-if="isOn(l.feature)" :to="l.to" class="flex items-center gap-2 rounded-xl px-3 py-2.5 font-medium text-muted hover:bg-surface"
                      exact-active-class="bg-surface-solid text-ink shadow-sm"><Icon :name="l.icon" :size="18" />{{ $t('nav.' + l.key) }}</RouterLink>
        </template>
      </nav>
      <div class="mt-auto space-y-3 pt-4">
        <p v-if="account.me" class="truncate px-1 text-xs text-muted">{{ account.me.email }}</p>
        <div class="flex items-center justify-between gap-2"><LangToggle /><button class="btn-ghost min-h-9 px-3 text-sm" @click="signOut">{{ $t('account.signOut') }}</button></div>
      </div>
    </aside>
    <main class="p-3 md:p-6">
      <p v-if="error" class="glass rounded-2xl p-4 font-semibold text-bad" role="alert">{{ error }}</p>
      <RouterView v-else-if="account.me" />
    </main>
  </div>
</template>
