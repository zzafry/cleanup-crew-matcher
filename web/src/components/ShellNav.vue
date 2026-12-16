<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { isOn, type Feature } from '../config/features'
import { toastError } from '../lib/toast'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'
import LangToggle from './LangToggle.vue'

defineProps<{ narrow?: boolean }>()
const account = useAccount()
const router = useRouter()
const { t } = useI18n()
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
  try { await account.signOut() } catch { toastError(t('toast.signOut')); return }
  router.replace('/')
}
</script>

<template>
  <div>
    <div v-if="account.me?.org && !narrow" class="mb-3 border-b border-line pb-3 text-sm">
      <span class="block font-bold" style="font-family: var(--font-display)">{{ account.me.org.name }}</span>
      <span class="text-xs text-muted">{{ $t(`settings.role.${account.me.role}`) }}</span>
    </div>
    <nav v-if="account.me?.org" aria-label="App">
      <template v-for="sec in sections" :key="sec.title">
        <p v-if="!narrow" class="px-2 pb-1 pt-4 text-xs font-semibold text-muted">{{ $t(`shell.${sec.title}`) }}</p>
        <hr v-else class="mx-2 my-2 border-line" />
        <template v-for="l in sec.links" :key="l.to">
          <RouterLink
            v-if="isOn(l.feature)"
            :to="l.to"
            :title="narrow ? $t('nav.' + l.key) : undefined"
            class="flex min-h-11 items-center gap-2.5 border-l-[3px] border-transparent px-3 py-2 text-sm font-medium text-ink/75 transition-colors hover:border-line hover:text-ink"
            :class="narrow ? 'justify-center px-0' : ''"
            exact-active-class="!border-l-[var(--accent)] !font-bold !text-ink"
          >
            <Icon :name="l.icon" :size="17" /><span v-if="!narrow" class="flex-1">{{ $t('nav.' + l.key) }}</span>
          </RouterLink>
        </template>
      </template>
    </nav>
    <div class="mt-auto space-y-3 border-t border-line pt-4">
      <div v-if="account.me" class="flex items-center gap-2.5" :class="narrow ? 'justify-center' : ''">
        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-on-accent" aria-hidden="true">{{ account.me.email[0]?.toUpperCase() }}</span>
        <span v-if="!narrow" class="min-w-0 truncate text-xs text-muted">{{ account.me.email }}</span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <LangToggle v-if="!narrow" />
        <button v-if="narrow" class="btn-ghost mx-auto grid size-10 place-items-center p-0 text-bad" :aria-label="$t('account.signOut')" :title="$t('account.signOut')" @click="signOut"><Icon name="logout" :size="18" /></button>
        <button v-else class="btn-ghost min-h-9 px-3 text-xs" @click="signOut"><Icon name="logout" :size="15" />{{ $t('account.signOut') }}</button>
      </div>
    </div>
  </div>
</template>
