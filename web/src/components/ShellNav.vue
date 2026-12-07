<script setup lang="ts">
import { useRouter } from 'vue-router'
import { isOn, type Feature } from '../config/features'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import LangToggle from './LangToggle.vue'

// The signed-in menu: the sidebar on a computer, the slide-in panel on a phone.
defineProps<{ narrow?: boolean }>()
const account = useAccount()
const router = useRouter()
const sections: { title: string; links: { to: string; key: string; icon: string; feature?: Feature }[] }[] = [
  { title: 'main', links: [{ to: '/app', key: 'dashboard', icon: 'home' }, { to: '/app/operations', key: 'operations', icon: 'list' }, { to: '/app/operations/new', key: 'newOp', icon: 'plus' }] },
  { title: 'workspace', links: [
    { to: '/app/rosters', key: 'rosters', icon: 'users' },
    { to: '/app/rules', key: 'rules', icon: 'shield' },
    { to: '/app/sop', key: 'sop', icon: 'alert', feature: 'sop' },
  ] },
  { title: 'system', links: [{ to: '/app/settings', key: 'settings', icon: 'code' }] },
]
async function signOut() {
  await account.signOut()
  router.replace('/')
}
</script>

<template>
  <div>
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
          </RouterLink>
        </template>
      </template>
    </nav>
    <div class="mt-auto space-y-3 pt-4">
      <div v-if="account.me" class="flex items-center gap-2.5 rounded-2xl bg-surface-solid/70 p-2" :class="narrow ? 'justify-center' : ''">
        <span class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style="background-image: var(--accent-grad)" aria-hidden="true">{{ account.me.email[0]?.toUpperCase() }}</span>
        <span v-if="!narrow" class="min-w-0 truncate text-xs text-muted">{{ account.me.email }}</span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2"><LangToggle v-if="!narrow" /><!-- collapsed sidebar: icon only -->
        <button v-if="narrow" class="btn-ghost mx-auto grid size-10 place-items-center p-0 text-bad" :aria-label="$t('account.signOut')" :title="$t('account.signOut')" @click="signOut"><Icon name="logout" :size="18" /></button>
        <button v-else class="btn-ghost min-h-9 px-3 text-sm" @click="signOut"><Icon name="logout" :size="16" />{{ $t('account.signOut') }}</button></div>
    </div>
  </div>
</template>
