<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '../components/Icon.vue'
import RosterEditor from '../components/RosterEditor.vue'
import { orgApi, type SavedSummary } from '../lib/org'
import { toastError } from '../lib/toast'

// M4: rosters and rule sets saved by the organisation, reusable in every operation.
const props = defineProps<{ kind: 'roster' | 'rules' }>()
const { t, d } = useI18n()
const items = ref<SavedSummary[]>([])
const current = ref<{ id?: string; name: string; data: Record<string, unknown> } | null>(null)
const status = ref('')
const error = ref('') // loading, opening or deleting failed
const loaded = ref(false) // "nothing saved yet" only once the list has arrived
const textKey = computed(() => (props.kind === 'roster' ? 'text' : 'rules'))

async function load() {
  try { items.value = (await orgApi<{ items: SavedSummary[] }>('list', { kind: props.kind })).items; error.value = '' } catch (e) { error.value = (e as Error).message; toastError(error.value) }
  loaded.value = true
}
onMounted(load)
watch(() => props.kind, () => { current.value = null; loaded.value = false; items.value = []; load() })

async function open(id: string) {
  try { current.value = await orgApi('get', { kind: props.kind, id }); error.value = '' } catch (e) { error.value = (e as Error).message; toastError(error.value) }
}
// a new key each time, so the editor starts empty (it used to keep the open roster's rows)
const created = ref(0)
function create() { created.value++; current.value = { name: '', data: { [textKey.value]: '' } } }
async function save() {
  if (!current.value) return
  status.value = ''
  try {
    const { id } = await orgApi<{ id: string }>('save', { kind: props.kind, id: current.value.id, name: current.value.name, data: current.value.data })
    status.value = t('saved.saved')
    await load()
    await open(id)
  } catch (e) { status.value = (e as Error).message; toastError(status.value) }
}
async function remove(it: SavedSummary) {
  if (!confirm(t('dash.confirmDelete', { name: it.name }))) return
  error.value = ''
  try { await orgApi('delete', { kind: props.kind, id: it.id }) } catch (e) { error.value = (e as Error).message; toastError(error.value); return }
  if (current.value?.id === it.id) current.value = null
  await load()
}
const when = (s: number) => d(new Date(s * 1000), { dateStyle: 'medium' } as never)
</script>

<template>
  <section class="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[320px_1fr] [&>*]:min-w-0"><!-- min-w-0: the wide roster table scrolls inside its box, not the page -->
    <div>
      <header class="mb-4 flex items-center justify-between">
        <h1 class="text-2xl font-bold">{{ kind === 'roster' ? $t('saved.rosters') : $t('saved.rules') }}</h1>
        <button class="btn-primary min-h-9 px-3 text-sm" @click="create"><Icon name="plus" :size="16" />{{ $t('saved.new') }}</button>
      </header>
      <p v-if="error" class="mb-3 font-semibold text-bad" role="alert">{{ error }}</p>
      <p v-if="loaded && !items.length && !error" class="glass rounded-2xl p-4 text-sm text-muted">{{ $t('saved.empty') }}</p>
      <ul class="space-y-2">
        <li v-for="it in items" :key="it.id" class="glass flex items-center justify-between gap-2 rounded-2xl p-3"
            :class="{ 'ring-2 ring-[var(--accent)]': current?.id === it.id }">
          <button class="min-w-0 flex-1 text-left" @click="open(it.id)">
            <span class="block truncate font-semibold">{{ it.name }}</span>
            <span v-if="it.count != null" class="block text-sm font-semibold text-ok">{{ kind === 'roster' ? $t('roster.count', { n: it.count }) : $t('inputs.ruleCount', { n: it.count }) }}</span>
            <span class="text-xs text-muted">{{ when(it.updated) }} · {{ it.updated_by }}</span>
          </button>
          <button class="btn-ghost min-h-9 shrink-0 px-3 text-sm" :aria-pressed="current?.id === it.id" @click="open(it.id)">{{ $t('saved.view') }}</button>
          <button class="grid size-9 place-items-center rounded-full text-bad hover:bg-bad-soft" :aria-label="`${$t('saved.delete')} ${it.name}`" @click="remove(it)"><Icon name="trash" :size="16" /></button>
        </li>
      </ul>
    </div>
    <Transition name="swap" mode="out-in">
    <form v-if="current" :key="current.id ?? `new-${created}`" class="glass rounded-3xl p-5" @submit.prevent="save">
      <div class="mb-3 flex justify-end">
        <button type="button" class="btn-ghost min-h-9 px-3 text-sm" @click="current = null"><Icon name="x" :size="16" />{{ $t('saved.close') }}</button>
      </div>
      <label class="block text-sm font-semibold">{{ $t('saved.name') }}
        <input v-model="current.name" required maxlength="120" class="mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-normal text-ink" />
      </label>
      <div v-if="kind === 'roster'" class="mt-4">
        <p class="mb-2 text-sm font-semibold">{{ $t('inputs.rosterTitle') }}</p>
        <RosterEditor v-model="current.data.text as string" />
      </div>
      <label v-else class="mt-4 block text-sm font-semibold">{{ $t('inputs.textRules') }}
        <textarea v-model="current.data[textKey] as string" rows="16" class="mt-1 w-full rounded-xl border border-line bg-canvas p-3 font-mono text-xs font-normal text-ink" />
      </label>
      <div class="mt-4 flex items-center gap-3">
        <button class="btn-primary">{{ $t('saved.save') }}</button>
        <span class="text-sm text-muted" role="status">{{ status }}</span>
      </div>
    </form>
    </Transition>
  </section>
</template>
