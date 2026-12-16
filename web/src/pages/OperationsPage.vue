<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Chip from '../components/Chip.vue'
import Icon from '../components/Icon.vue'
import { orgApi, type SavedSummary } from '../lib/org'
import { toastError } from '../lib/toast'

// Every operation of the organisation, newest first, with "New operation" at the top.
const { t, d } = useI18n()
const ops = ref<SavedSummary[]>([])
const error = ref('')
const loaded = ref(false)
async function load() {
  try { ops.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: 'op' })).items; error.value = '' } catch (e) { error.value = (e as Error).message; toastError(error.value) }
  loaded.value = true
}
onMounted(load)
async function remove(op: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: op.name }))) return
  error.value = ''
  try { await orgApi('delete', { kind: 'op', id: op.id }) } catch (e) { error.value = (e as Error).message; toastError(error.value); return }
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium', timeStyle: 'short' } as never)
const day = (iso: string) => d(new Date(`${iso}T00:00:00`), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } as never)
const TONE = { draft: 'plain', assessed: 'accent', planned: 'warn', approved: 'ok', briefed: 'ok' } as const
</script>

<template>
  <section class="mx-auto max-w-5xl">
    <header class="rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-normal">{{ $t('ops.title') }}</h1>
        <p class="mt-1 text-sm text-ink">{{ $t('ops.lead') }}</p>
      </div>
      <RouterLink to="/app/operations/new" class="btn-primary"><Icon name="plus" :size="18" />{{ $t('dash.newOp') }}</RouterLink>
    </header>
    <p v-if="error" class="mb-4 font-semibold text-bad" role="alert">{{ error }}</p>
    <div v-if="loaded && !ops.length && !error" class="glass rounded-3xl p-8 text-center">
      <p class="font-semibold">{{ $t('ops.empty') }}</p>
      <RouterLink to="/app/operations/new" class="btn-primary mt-4"><Icon name="plus" :size="18" />{{ $t('dash.newOp') }}</RouterLink>
    </div>
    <ul class="grid gap-3">
      <li v-for="(op, i) in ops" :key="op.id" :style="{ '--i': Math.min(i, 8) + 1 }" class="glass lift rise flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div class="min-w-0">
          <RouterLink :to="`/app/operations/${op.id}`" class="text-lg font-bold hover:underline">{{ op.name }}</RouterLink>
          <p class="text-sm text-muted">
            <span v-if="op.summary?.date" class="font-semibold text-accent-strong">{{ day(op.summary.date) }}</span>
            <span v-if="op.summary?.houses"> · {{ $t('ops.houses', { n: op.summary.houses }) }}</span>
            <span v-if="op.summary?.crews"> · {{ $t('ops.ready', { ready: op.summary.ready, total: op.summary.crews }) }}</span>
          </p>
          <p class="text-xs text-muted">{{ $t('dash.updated', { when: when(op.updated), who: op.updated_by }) }}</p>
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
