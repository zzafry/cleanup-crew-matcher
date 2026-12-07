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
const HOW = [{ icon: 'upload', title: 'sop.how1', text: 'sop.how1d' }, { icon: 'alert', title: 'sop.how2', text: 'sop.how2d' }, { icon: 'send', title: 'sop.how3', text: 'sop.how3d' }]
const jump = (id: string) => document.getElementById(`sop-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-5">
    <header class="rise">
      <RouterLink v-if="back" :to="back" class="btn-ghost mb-3 min-h-10 text-sm"><Icon name="left" :size="16" />{{ $t('sop.backToOp') }}</RouterLink>
      <h1 class="text-3xl font-bold tracking-tight">{{ $t('sop.title') }}</h1>
      <p class="mt-2 max-w-[70ch] text-muted">{{ $t('sop.lead') }}</p>
    </header>

    <!-- how the app uses it -->
    <ol class="rise grid gap-3 sm:grid-cols-3" style="--i: 1" :aria-label="$t('sop.howTitle')">
      <li v-for="(x, i) in HOW" :key="i" class="glass flex items-center gap-3 rounded-3xl p-4">
        <span class="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Icon :name="x.icon" :size="18" /></span>
        <span class="text-sm"><b class="block">{{ i + 1 }}. {{ $t(x.title) }}</b><span class="text-muted">{{ $t(x.text) }}</span></span>
      </li>
    </ol>

    <!-- one card: no SOP yet / checking a new copy / the SOP in use -->
    <div class="rise rounded-3xl p-5 shadow-sm" style="--i: 2" :class="draft ? 'glass ring-2 ring-[var(--accent)]' : saved ? 'bg-ok-soft' : 'glass'">
      <div class="flex flex-wrap items-center gap-3">
        <span class="grid size-11 shrink-0 place-items-center rounded-2xl" :class="draft ? 'bg-accent-soft text-accent-strong' : saved ? 'bg-ok text-white' : 'bg-surface-solid text-muted'">
          <Icon :name="draft ? 'alert' : saved ? 'check' : 'upload'" :size="20" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold uppercase tracking-wide" :class="draft ? 'text-accent-strong' : saved ? 'text-ok' : 'text-muted'">{{ $t(draft ? 'sop.stateCheck' : saved ? 'sop.stateActive' : 'sop.stateNone') }}</p>
          <p class="font-bold">{{ draft ? draft.title : saved ? saved.name : $t('sop.addTitle') }}</p>
          <p class="text-sm text-muted">
            <template v-if="draft">{{ $t('sop.previewLead') }}</template>
            <template v-else-if="saved">{{ $t('sop.sections', { n: saved.data?.sections.length ?? 0 }) }} · {{ d(new Date(saved.updated * 1000), { dateStyle: 'medium' } as never) }} · {{ saved.updated_by }}</template>
            <template v-else>{{ $t('sop.uploadLead') }}</template>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="draft" class="btn-primary" @click="save"><Icon name="check" :size="16" />{{ $t('sop.save') }}</button>
          <button v-if="draft" class="btn-ghost" @click="draft = null">{{ $t('sop.cancel') }}</button>
          <label v-if="!draft" class="cursor-pointer" :class="[saved ? 'btn-ghost' : 'btn-primary', { 'pointer-events-none opacity-60': busy }]">
            <Icon name="upload" :size="16" />{{ busy ? $t('sop.reading', { s: busy }) : saved ? $t('sop.replace') : $t('sop.upload') }}
            <input type="file" class="sr-only" accept=".pdf,.docx,.doc,.txt,.md,image/jpeg,image/png,image/heic,image/heif,.heic,.heif" @change="onFile" />
          </label>
          <button v-if="saved && !draft" class="btn-ghost text-bad" @click="remove"><Icon name="trash" :size="16" />{{ $t('saved.delete') }}</button>
        </div>
      </div>
      <p v-if="msg" class="mt-3 rounded-xl bg-surface-solid px-3 py-2 text-sm" role="status">{{ msg }}</p>
    </div>

    <!-- the sections, with a contents list to jump to one -->
    <div v-if="shown()" class="rise grid gap-5 lg:grid-cols-[240px_1fr]" style="--i: 3">
      <nav class="glass h-max rounded-3xl p-4 lg:sticky lg:top-4" :aria-label="$t('sop.contents')">
        <p class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('sop.contents') }}</p>
        <ol class="mt-2 max-h-72 space-y-0.5 overflow-auto text-sm lg:max-h-[70vh]">
          <li v-for="x in shown()!.sections" :key="x.id + x.title">
            <a :href="`#sop-${x.id}`" class="flex gap-2 rounded-lg px-2 py-1 hover:bg-surface-solid" @click.prevent="jump(x.id)">
              <b class="w-8 shrink-0 text-accent-strong">{{ sectionLabel(x.id) }}</b><span class="truncate">{{ x.title }}</span>
            </a>
          </li>
        </ol>
      </nav>
      <article class="glass rounded-3xl p-6">
        <h2 class="text-xl font-bold">{{ shown()!.title }}</h2>
        <section v-for="x in shown()!.sections" :id="`sop-${x.id}`" :key="x.id + x.title" class="mt-4 scroll-mt-4 border-t border-line pt-3">
          <h3 class="font-semibold"><span class="mr-2 rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-sm text-accent-strong">{{ sectionLabel(x.id) }}</span>{{ x.title }}</h3>
          <p class="mt-1 whitespace-pre-line text-sm text-muted">{{ x.text }}</p>
        </section>
      </article>
    </div>
  </section>
</template>
