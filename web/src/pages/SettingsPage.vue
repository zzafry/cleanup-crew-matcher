<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import Chip from '../components/Chip.vue'
import { orgApi } from '../lib/org'
import { toastError } from '../lib/toast'
import { useAccount } from '../stores/account'

// M4: members, invitations, audit log and "delete everything" (PDPA).
const account = useAccount()
const router = useRouter()
const { d } = useI18n()
const team = ref<{ members: { sub: string; email: string; role: string }[]; invites: { email: string; code: string }[] }>({ members: [], invites: [] })
const log = ref<{ at: number; email: string; action: string; detail: string }[]>([])
const email = ref('')
const confirmText = ref('')
const msg = ref('')
const sent = ref<{ email: string; code: string } | null>(null)
const isAdmin = () => account.me?.role === 'admin'

async function load() {
  if (!account.me?.org) return // e.g. right after "Delete everything"
  team.value = await orgApi('members')
  log.value = (await orgApi<{ entries: typeof log.value }>('audit')).entries
}
onMounted(() => load().catch((e) => toastError((msg.value = (e as Error).message))))
// "Audit log" in the sidebar and on the dashboard opens this page at the audit section
const route = useRoute()
watch(() => route.query.section, async (s) => { if (s === 'audit') { await nextTick(); document.getElementById('audit')?.scrollIntoView({ block: 'start' }) } }, { immediate: true })

async function act(fn: () => Promise<unknown>) {
  msg.value = ''
  try { await fn(); await load() } catch (e) { msg.value = (e as Error).message; toastError(msg.value) }
}
const invite = () => act(async () => {
  const r = await orgApi<{ invited: string; code: string }>('invite', { email: email.value })
  sent.value = { email: r.invited, code: r.code }
  email.value = ''
})
const remove = (sub: string) => act(() => orgApi('remove_member', { sub }))
async function deleteAll() {
  msg.value = ''
  try {
    await orgApi('delete_org', { confirm: confirmText.value })
    await account.load()
    router.replace('/app')
  } catch (e) { msg.value = (e as Error).message; toastError(msg.value) }
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'short', timeStyle: 'short' } as never)
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-5">
    <h1 class="text-3xl font-bold tracking-normal">{{ $t('settings.title') }}</h1>
    <p v-if="msg" class="rounded-2xl bg-bad-soft p-3 text-sm font-semibold text-bad" role="alert">{{ msg }}</p>

    <div class="glass rounded-3xl p-5">
      <h2 class="text-lg font-bold">{{ $t('settings.members') }}</h2>
      <ul class="mt-3 divide-y divide-[var(--line)]">
        <li v-for="m in team.members" :key="m.sub" class="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <span>{{ m.email }} <span v-if="m.email === account.me?.email" class="text-muted">({{ $t('settings.you') }})</span></span>
          <span class="flex items-center gap-2">
            <Chip :tone="m.role === 'admin' ? 'accent' : 'plain'">{{ $t(`settings.role.${m.role}`) }}</Chip>
            <button v-if="isAdmin() && m.email !== account.me?.email" class="btn-ghost min-h-9 px-3 text-sm" @click="remove(m.sub)">{{ $t('settings.remove') }}</button>
          </span>
        </li>
        <li v-for="i in team.invites" :key="i.email" class="flex flex-wrap items-center justify-between gap-2 py-2.5 text-muted">
          <span>{{ i.email }} <code v-if="i.code" class="ml-1 rounded-md bg-surface-solid px-1.5 py-0.5 font-mono text-ink">{{ i.code }}</code></span><Chip tone="warn">{{ $t('settings.pending') }}</Chip>
        </li>
      </ul>
      <form v-if="isAdmin()" class="mt-4 flex flex-wrap items-end gap-2" @submit.prevent="invite">
        <label class="min-w-64 flex-1 text-sm font-semibold">{{ $t('settings.invite') }}
          <input v-model="email" type="email" required :placeholder="$t('settings.email')" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-normal text-ink" />
        </label>
        <button class="btn-primary">{{ $t('settings.send') }}</button>
        <p class="w-full text-xs text-muted">{{ $t('settings.inviteHint') }}</p>
        <p v-if="sent" class="w-full rounded-2xl bg-accent-soft p-3 text-sm" role="status">
          {{ $t('settings.codeFor', { email: sent.email }) }} <b class="font-mono text-base tracking-widest">{{ sent.code }}</b><br />
          <span class="text-muted">{{ $t('settings.codeExpires') }}</span>
        </p>
      </form>
    </div>

    <div id="audit" class="glass scroll-mt-6 rounded-3xl p-5">
      <h2 class="text-lg font-bold">{{ $t('settings.audit') }}</h2>
      <p class="text-sm text-muted">{{ $t('settings.auditLead') }}</p>
      <div class="mt-3 max-h-96 overflow-auto">
        <table class="w-full min-w-[560px] text-left text-sm">
          <thead class="text-xs uppercase tracking-wide text-muted"><tr><th class="py-2 pr-3">{{ $t('settings.when') }}</th><th class="pr-3">{{ $t('settings.who') }}</th><th>{{ $t('settings.what') }}</th></tr></thead>
          <tbody>
            <tr v-for="(e, i) in log" :key="i" class="border-t border-line align-top">
              <td class="whitespace-nowrap py-2 pr-3 text-muted">{{ when(e.at) }}</td><td class="pr-3">{{ e.email }}</td>
              <td><b>{{ e.action }}</b><span v-if="e.detail" class="text-muted"> · {{ e.detail }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="isAdmin()" class="rounded-3xl border-2 border-[var(--bad)] bg-bad-soft p-5">
      <h2 class="text-lg font-bold text-bad">{{ $t('settings.deleteTitle') }}</h2>
      <p class="mt-1 text-sm">{{ $t('settings.deleteLead') }}</p>
      <form class="mt-3 flex flex-wrap items-end gap-2" @submit.prevent="deleteAll">
        <label class="text-sm font-semibold">{{ $t('settings.deleteType') }}
          <input v-model="confirmText" autocomplete="off" class="mt-1 block min-h-11 rounded-xl border border-line bg-canvas px-3 font-normal text-ink" />
        </label>
        <button class="btn min-h-11 bg-bad text-canvas" :disabled="confirmText !== 'DELETE'">{{ $t('settings.deleteBtn') }}</button>
      </form>
    </div>
    <p v-else class="text-sm text-muted">{{ $t('settings.adminOnly') }}</p>
  </section>
</template>
