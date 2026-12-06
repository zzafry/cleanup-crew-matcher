<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Chip from '../components/Chip.vue'
import Icon from '../components/Icon.vue'
import { OfflineError } from '../lib/api'
import { recall } from '../lib/offline'
import { orgApi, type SavedSummary } from '../lib/org'
import { useAccount } from '../stores/account'

const account = useAccount()
const { t, d } = useI18n()
const ops = ref<SavedSummary[]>([])
const error = ref('')
const orgName = ref('')
const consent = ref(false)
const busy = ref(false)
const code = ref('')
const joinError = ref('')
const offlineOp = ref<{ id: string; name: string; at: number } | null>(null) // M10

async function load() {
  if (!account.me?.org) return
  try { ops.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'op' })).items } catch (e) {
    error.value = (e as Error).message
    if (e instanceof OfflineError) offlineOp.value = recall().op ?? null
  }
}
onMounted(load)
watch(() => account.me?.org?.id, load)

async function create() {
  busy.value = true
  error.value = ''
  try { await account.createOrg(orgName.value) } catch (e) { error.value = (e as Error).message }
  busy.value = false
}
async function join() {
  busy.value = true
  joinError.value = ''
  try { await account.join(code.value) } catch (e) { joinError.value = (e as Error).message }
  busy.value = false
}
async function remove(op: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: op.name }))) return
  await orgApi('delete', { kind: 'op', id: op.id })
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
const TONE = { draft: 'plain', assessed: 'accent', planned: 'warn', approved: 'ok', briefed: 'ok' } as const
</script>

<template>
  <section v-if="!account.me?.org" class="glass mx-auto mt-6 max-w-xl rounded-3xl p-7">
    <h1 class="text-2xl font-bold">{{ $t('account.createTitle') }}</h1>
    <p class="mt-2 text-muted">{{ $t('account.createLead') }}</p>
    <form class="mt-5 space-y-4" @submit.prevent="create">
      <label class="block text-sm font-semibold">{{ $t('account.orgName') }}
        <input v-model="orgName" required maxlength="100" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-normal text-ink" />
      </label>
      <label class="flex gap-3 rounded-2xl bg-surface-solid p-4 text-sm shadow-sm">
        <input v-model="consent" type="checkbox" required class="mt-0.5 size-5 shrink-0 accent-[var(--accent-strong)]" />{{ $t('account.consent') }}
      </label>
      <button class="btn-primary" :disabled="busy || !consent || !orgName.trim()">{{ $t('account.create') }}</button>
      <p v-if="error" class="text-sm font-semibold text-bad" role="alert">{{ error }}</p>
    </form>
    <form class="mt-7 border-t border-line pt-5" @submit.prevent="join">
      <h2 class="text-lg font-bold">{{ $t('account.joinTitle') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ $t('account.joinLead') }}</p>
      <div class="mt-3 flex flex-wrap items-end gap-2">
        <label class="min-w-48 flex-1 text-sm font-semibold">{{ $t('account.code') }}
          <input v-model="code" required maxlength="20" autocomplete="off" autocapitalize="characters" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-mono font-normal uppercase tracking-widest text-ink" />
        </label>
        <button class="btn-ghost" :disabled="busy || !code.trim()">{{ $t('account.join') }}</button>
      </div>
      <p v-if="joinError" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ joinError }}</p>
    </form>
  </section>

  <section v-else class="mx-auto max-w-5xl">
    <header class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-bold tracking-tight">{{ $t('dash.title') }}</h1>
      <RouterLink to="/app/operations/new" class="btn-primary"><Icon name="spark" />{{ $t('dash.newOp') }}</RouterLink>
    </header>
    <p v-if="error" class="mb-4 font-semibold text-bad" role="alert">{{ error }}</p>
    <p v-if="offlineOp" class="glass mb-4 rounded-3xl p-5">
      <span class="block text-sm text-muted">{{ $t('offline.lastOp') }}</span>
      <RouterLink :to="`/app/operations/${offlineOp.id}`" class="text-lg font-bold text-accent-strong underline">{{ offlineOp.name }}</RouterLink>
      <span class="text-sm text-muted"> · {{ when(offlineOp.at / 1000) }}</span>
    </p>
    <p v-else-if="!ops.length" class="glass rounded-3xl p-6 text-muted">{{ $t('dash.empty') }} <RouterLink to="/demo" class="font-semibold text-accent-strong underline">{{ $t('tryDemo') }}</RouterLink></p>
    <ul class="grid gap-3">
      <li v-for="op in ops" :key="op.id" class="glass flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <RouterLink :to="`/app/operations/${op.id}`" class="text-lg font-bold hover:underline">{{ op.name }}</RouterLink>
          <p class="text-sm text-muted">{{ $t('dash.updated', { when: when(op.updated), who: op.updated_by }) }}</p>
        </div>
        <div class="flex items-center gap-2">
          <Chip :tone="TONE[(op.status || 'draft') as keyof typeof TONE]">{{ $t(`dash.status.${op.status || 'draft'}`) }}</Chip>
          <RouterLink :to="`/app/operations/${op.id}`" class="btn-ghost min-h-9 px-3 text-sm">{{ $t('dash.open') }}</RouterLink>
          <button class="btn-ghost min-h-9 px-3 text-sm text-bad" :aria-label="`${$t('dash.delete')} ${op.name}`" @click="remove(op)"><Icon name="trash" :size="16" /></button>
        </div>
      </li>
    </ul>
  </section>
</template>
