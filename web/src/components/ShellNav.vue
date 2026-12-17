<script setup lang="ts">
// Sidebar of the signed-in app (Figma "Coordinator redesign"): organisation card, grouped links, account at the foot.
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { isOn, type Feature } from '../config/features'
import { toastError } from '../lib/toast'
import { useAccount } from '../stores/account'
import Icon from './Icon.vue'

defineProps<{ narrow?: boolean }>()
const account = useAccount()
const router = useRouter()
const current = useRoute()
const { t } = useI18n()
const sections: { title: string; links: { to: string; key: string; icon: string; feature?: Feature; exact?: boolean }[] }[] = [
  { title: 'main', links: [{ to: '/app', key: 'dashboard', icon: 'grid', exact: true }, { to: '/app/operations', key: 'operations', icon: 'layers' }, { to: '/app/operations/new', key: 'newOp', icon: 'plus', exact: true }] },
  { title: 'workspace', links: [
    { to: '/app/rosters', key: 'rosters', icon: 'users' },
    { to: '/app/rules', key: 'rules', icon: 'file' },
    { to: '/app/sop', key: 'sop', icon: 'shield', feature: 'sop' },
  ] },
  { title: 'system', links: [{ to: '/app/settings', key: 'settings', icon: 'gear' }, { to: '/app/settings?section=audit', key: 'audit', icon: 'file', exact: true }] },
]
// "Operations" stays lit inside an operation, but not on "New operation"
const isActive = (to: string, exact: boolean | undefined, path: string, full: string) =>
  exact ? full === to || path === to : (path === to && !full.includes('section=')) || (path.startsWith(`${to}/`) && path !== '/app/operations/new')
async function signOut() {
  try { await account.signOut() } catch { toastError(t('toast.signOut')); return }
  router.replace('/')
}
</script>

<template>
  <div>
    <div v-if="account.me?.org && !narrow" class="mb-2 flex items-center gap-2.5 rounded-[14px] border border-[color-mix(in_srgb,var(--accent)_25%,transparent)] bg-accent-soft p-3">
      <span class="grid size-[30px] shrink-0 place-items-center rounded-lg bg-surface text-sm font-bold text-accent-strong" aria-hidden="true">{{ account.me.org.name[0]?.toUpperCase() }}</span>
      <span class="min-w-0">
        <span class="block truncate text-sm font-bold text-accent-strong" style="font-family: var(--font-display)">{{ account.me.org.name }}</span>
        <span class="block text-xs text-muted">{{ $t(`settings.role.${account.me.role}`) }}</span>
      </span>
    </div>
    <nav v-if="account.me?.org" aria-label="App">
      <template v-for="sec in sections" :key="sec.title">
        <p v-if="!narrow" class="px-3 pb-2 pt-5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted/70" style="font-family: var(--font-display)">{{ $t(`shell.${sec.title}`) }}</p>
        <hr v-else class="mx-2 my-2 border-line" />
        <template v-for="l in sec.links" :key="l.to">
          <RouterLink v-if="isOn(l.feature)" v-slot="{ href, navigate }" :to="l.to" custom>
            <a
              :href="href"
              :title="narrow ? $t('nav.' + l.key) : undefined"
              class="mb-1 flex min-h-10 items-center gap-2.5 rounded-lg border-r-[3px] px-3 text-sm font-medium transition-colors"
              :class="[narrow ? 'justify-center px-0' : '', isActive(l.to, l.exact, current.path, current.fullPath)
                ? 'border-r-[var(--accent)] bg-accent-soft font-semibold text-accent-strong'
                : 'border-r-transparent text-ink/80 hover:bg-surface-solid hover:text-ink']"
              :aria-current="isActive(l.to, l.exact, current.path, current.fullPath) ? 'page' : undefined"
              @click="navigate"
            >
              <Icon :name="l.icon" :size="16" /><span v-if="!narrow" class="flex-1">{{ $t('nav.' + l.key) }}</span>
            </a>
          </RouterLink>
        </template>
      </template>
    </nav>
    <div v-if="account.me" class="mt-auto flex items-center gap-2.5 border-t border-line pt-4" :class="narrow ? 'flex-col' : ''">
      <span class="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent" aria-hidden="true">{{ account.me.email[0]?.toUpperCase() }}</span>
      <span v-if="!narrow" class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-ink">{{ account.me.email }}</span>
        <span class="block text-xs text-muted">{{ account.me.org ? $t(`settings.role.${account.me.role}`) : '' }}</span>
      </span>
      <button class="grid size-9 shrink-0 place-items-center rounded-md text-accent-strong hover:bg-accent-soft" :aria-label="$t('account.signOut')" :title="$t('account.signOut')" @click="signOut"><Icon name="logout" :size="17" /></button>
    </div>
  </div>
</template>
