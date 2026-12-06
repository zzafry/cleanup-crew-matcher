<script setup lang="ts">
import QRCode from 'qrcode'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { orgApi, type SavedSummary } from '../lib/org'
import Chip from './Chip.vue'
import Icon from './Icon.vue'

// M5: a public sign-up link (and QR poster) for volunteers; each sign-up waits here until a coordinator approves it.
interface Pending { id: string; name: string; age: number; skills: string[]; other: string; certificate: string; transport: string; seats: number; available: string; area: string; phone: string; at: number }
const props = defineProps<{ rosters: SavedSummary[] }>()
const emit = defineEmits<{ changed: [] }>()
const { t, d } = useI18n()
const token = ref<string | null>(null)
const qr = ref('')
const items = ref<Pending[]>([])
const target = ref('')
const msg = ref('')
const copied = ref(false)

const link = computed(() => token.value && `${location.origin}${location.pathname}#/join/${token.value}`)
watch(link, async (l) => { qr.value = l ? await QRCode.toDataURL(l, { width: 480, margin: 2 }) : '' })
watch(() => props.rosters, (r) => { if (!r.some((x) => x.id === target.value)) target.value = r[0]?.id ?? '' }, { immediate: true })

async function load() {
  try {
    token.value = (await orgApi<{ token: string | null }>('signup_link')).token
    items.value = (await orgApi<{ items: Pending[] }>('pending')).items.sort((a, b) => a.at - b.at)
  } catch (e) { msg.value = (e as Error).message }
}
onMounted(load)

async function setLink(mode: 'new' | 'off') {
  if (token.value && !confirm(t(mode === 'new' ? 'signup.confirmNew' : 'signup.confirmOff'))) return
  token.value = (await orgApi<{ token: string | null }>('signup_link', { mode })).token
}
async function copy() {
  await navigator.clipboard.writeText(link.value || '')
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}
async function decide(p: Pending, decision: 'approve' | 'reject') {
  msg.value = ''
  try {
    const r = await orgApi<{ volunteer_id?: string }>('pending_decide', { id: p.id, decision, roster_id: target.value })
    if (r.volunteer_id) msg.value = t('signup.added', { name: p.name, id: r.volunteer_id, roster: props.rosters.find((x) => x.id === target.value)?.name })
    await load()
    emit('changed')
  } catch (e) { msg.value = (e as Error).message }
}
const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '60')}`
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
</script>

<template>
  <section class="glass rounded-3xl p-5" aria-labelledby="h-signup">
    <div class="grid gap-6 md:grid-cols-[1fr_auto]">
      <div>
        <h2 id="h-signup" class="flex items-center gap-2 text-lg font-bold"><Icon name="send" />{{ $t('signup.title') }}</h2>
        <p class="mt-1 text-sm text-muted">{{ $t('signup.lead') }}</p>
        <div v-if="link" class="mt-4 flex flex-wrap items-center gap-2">
          <input :value="link" readonly class="min-h-10 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 font-mono text-xs text-ink" :aria-label="$t('signup.link')" @focus="($event.target as HTMLInputElement).select()" />
          <button type="button" class="btn-primary min-h-10 px-4 text-sm" @click="copy"><Icon :name="copied ? 'check' : 'copy'" :size="16" />{{ copied ? $t('signup.copied') : $t('signup.copy') }}</button>
          <a :href="`https://wa.me/?text=${encodeURIComponent($t('signup.shareText') + ' ' + link)}`" target="_blank" rel="noopener" class="btn-ghost min-h-10 px-3 text-sm">WhatsApp</a>
        </div>
        <div class="mt-3 flex flex-wrap gap-2 text-sm">
          <button v-if="!link" type="button" class="btn-primary min-h-10 px-4" @click="setLink('new')"><Icon name="spark" :size="16" />{{ $t('signup.create') }}</button>
          <template v-else>
            <button type="button" class="btn-ghost min-h-9 px-3" @click="setLink('new')"><Icon name="refresh" :size="15" />{{ $t('signup.renew') }}</button>
            <button type="button" class="btn-ghost min-h-9 px-3 text-bad" @click="setLink('off')">{{ $t('signup.off') }}</button>
          </template>
        </div>
      </div>
      <figure v-if="qr" class="justify-self-center text-center">
        <img :src="qr" :alt="$t('signup.qrAlt')" class="size-40 rounded-2xl bg-white p-1 shadow-sm" />
        <a :href="qr" download="volunteer-signup-qr.png" class="mt-2 inline-block text-xs font-semibold text-accent-strong hover:underline">{{ $t('signup.downloadQr') }}</a>
      </figure>
    </div>

    <div class="mt-6 border-t border-line pt-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h3 class="flex items-center gap-2 font-bold">{{ $t('signup.pending') }} <Chip :tone="items.length ? 'warn' : 'plain'">{{ items.length }}</Chip></h3>
        <label v-if="items.length" class="flex items-center gap-2 text-sm">{{ $t('signup.addTo') }}
          <select v-model="target" class="min-h-10 rounded-xl border border-line bg-canvas px-2 text-ink">
            <option v-for="r in rosters" :key="r.id" :value="r.id">{{ r.name }}</option>
          </select>
        </label>
      </div>
      <p v-if="msg" class="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-sm" role="status">{{ msg }}</p>
      <p v-if="!items.length" class="mt-2 text-sm text-muted">{{ $t('signup.none') }}</p>
      <p v-else-if="!rosters.length" class="mt-2 text-sm text-warn">{{ $t('signup.needRoster') }}</p>
      <ul class="mt-3 grid gap-3 md:grid-cols-2">
        <li v-for="p in items" :key="p.id" class="rounded-2xl bg-surface-solid p-4 shadow-sm">
          <div class="flex items-start justify-between gap-2">
            <p class="font-bold">{{ p.name }} <span class="font-normal text-muted">· {{ p.age }}</span></p>
            <span class="text-xs text-muted">{{ when(p.at) }}</span>
          </div>
          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt class="text-muted">{{ $t('roster.col.role_or_skills') }}</dt><dd>{{ [...p.skills, p.other].filter(Boolean).join(', ') || '-' }}</dd>
            <dt class="text-muted">{{ $t('roster.col.certificate_or_licence') }}</dt><dd>{{ p.certificate || '-' }}</dd>
            <dt class="text-muted">{{ $t('roster.col.transport') }}</dt><dd>{{ $t(`join.tr.${p.transport}`) }}<span v-if="p.seats"> · {{ $t('join.seatsN', { n: p.seats }) }}</span></dd>
            <dt class="text-muted">{{ $t('roster.col.available') }}</dt><dd>{{ p.available }}</dd>
            <dt v-if="p.area" class="text-muted">{{ $t('roster.col.lives_in') }}</dt><dd v-if="p.area">{{ p.area }}</dd>
          </dl>
          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="btn-primary min-h-9 px-3 text-sm" :disabled="!target" @click="decide(p, 'approve')"><Icon name="check" :size="15" />{{ $t('signup.approve') }}</button>
            <button type="button" class="btn-ghost min-h-9 px-3 text-sm" @click="decide(p, 'reject')">{{ $t('signup.reject') }}</button>
            <a v-if="p.phone" :href="wa(p.phone)" target="_blank" rel="noopener" class="btn-ghost min-h-9 px-3 text-sm">WhatsApp {{ p.phone }}</a>
          </div>
        </li>
      </ul>
      <p class="mt-3 text-xs text-muted">{{ $t('signup.privacy') }}</p>
    </div>
  </section>
</template>
