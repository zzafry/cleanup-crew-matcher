<script setup lang="ts">
import { sectionLabel } from '../lib/briefing'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import { orgApi, type SavedSummary } from '../lib/org'
import { readSop } from '../lib/sop'
import type { Sop } from '../lib/types'
import { useOperation } from '../stores/operation'

// M6: the organisation's safety SOP, copied once into numbered sections. Hazards and chat cite it.
const { t, d } = useI18n()
const op = useOperation()
const back = String(useRoute().query.back ?? '').startsWith('/app/operations') ? String(useRoute().query.back) : '' // only our own pages
const saved = ref<(SavedSummary & { data?: Sop }) | null>(null)
const draft = ref<Sop | null>(null)
const busy = ref(0)
const msg = ref('')

async function load() {
  const latest = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'sop' })).items[0]
  saved.value = latest ? { ...latest, data: (await orgApi<{ data: Sop }>('get', { kind: 'sop', id: latest.id })).data } : null
}
onMounted(() => load().catch((e) => (msg.value = (e as Error).message)))

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  msg.value = ''
  busy.value = 1
  try { draft.value = await readSop(f, (s) => (busy.value = s)) } catch (err) { msg.value = (err as Error).message }
  busy.value = 0
}
async function save() {
  if (!draft.value) return
  try {
    await orgApi('save', { kind: 'sop', id: saved.value?.id, name: draft.value.title, data: draft.value })
    op.sop = draft.value
    await load()
    draft.value = null
    msg.value = t('sop.saved')
  } catch (err) { msg.value = (err as Error).message }
}
async function remove() {
  if (!saved.value || !confirm(t('dash.confirmDelete', { name: saved.value.name }))) return
  await orgApi('delete', { kind: 'sop', id: saved.value.id })
  op.sop = null
  await load()
}
const shown = () => draft.value ?? saved.value?.data ?? null
</script>

<template>
  <section class="mx-auto max-w-4xl space-y-5">
    <header>
      <RouterLink v-if="back" :to="back" class="btn-ghost mb-3 min-h-10 text-sm"><Icon name="left" :size="16" />{{ $t('sop.backToOp') }}</RouterLink>
      <h1 class="text-3xl font-bold tracking-tight">{{ $t('sop.title') }}</h1>
      <p class="mt-2 max-w-[70ch] text-muted">{{ $t('sop.lead') }}</p>
    </header>

    <div class="glass flex flex-wrap items-center gap-3 rounded-3xl p-5">
      <div class="min-w-0 flex-1">
        <p v-if="draft" class="font-bold">{{ $t('sop.preview') }}</p>
        <p v-else-if="saved" class="font-bold">{{ saved.name }}</p>
        <p v-else class="font-bold">{{ $t('sop.noneSaved') }}</p>
        <p class="text-sm text-muted">
          <template v-if="draft">{{ $t('sop.previewLead') }}</template>
          <template v-else-if="saved">{{ $t('sop.sections', { n: saved.data?.sections.length ?? 0 }) }} · {{ d(new Date(saved.updated * 1000), { dateStyle: 'medium' } as never) }} · {{ saved.updated_by }}</template>
          <template v-else>{{ $t('sop.uploadLead') }}</template>
        </p>
      </div>
      <button v-if="draft" class="btn-primary" @click="save"><Icon name="check" :size="16" />{{ $t('sop.save') }}</button>
      <button v-if="draft" class="btn-ghost" @click="draft = null">{{ $t('sop.cancel') }}</button>
      <label v-if="!draft" class="btn-primary cursor-pointer" :class="{ 'pointer-events-none opacity-60': busy }">
        <Icon name="upload" :size="16" />{{ busy ? $t('sop.reading', { s: busy }) : saved ? $t('sop.replace') : $t('sop.upload') }}
        <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onFile" />
      </label>
      <button v-if="saved && !draft" class="btn-ghost text-bad" @click="remove"><Icon name="trash" :size="16" />{{ $t('saved.delete') }}</button>
      <p v-if="msg" class="w-full rounded-xl bg-accent-soft px-3 py-2 text-sm" role="status">{{ msg }}</p>
    </div>

    <article v-if="shown()" class="glass rounded-3xl p-6">
      <h2 class="text-xl font-bold">{{ shown()!.title }}</h2>
      <section v-for="s in shown()!.sections" :id="`sop-${s.id}`" :key="s.id + s.title" class="mt-4 border-t border-line pt-3">
        <h3 class="font-semibold"><span class="mr-2 rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-sm text-accent-strong">{{ sectionLabel(s.id) }}</span>{{ s.title }}</h3>
        <p class="mt-1 whitespace-pre-line text-sm text-muted">{{ s.text }}</p>
      </section>
    </article>
  </section>
</template>
