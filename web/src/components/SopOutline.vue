<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from './Icon.vue'
import { filterChapters, outlineClauses, type SopChapter } from '../lib/sopGroups'

const props = defineProps<{ chapters: SopChapter[]; activeId: string | null }>()
const emit = defineEmits<{ (e: 'jump', id: string): void }>()
const { t } = useI18n()
const query = ref('')
const open = ref<Set<string>>(new Set())

const filtered = computed(() => filterChapters(props.chapters, query.value))
const matchCount = computed(() => filtered.value.reduce((n, ch) => n + outlineClauses(ch).length, 0))
const totalClauses = computed(() => props.chapters.reduce((n, ch) => n + outlineClauses(ch).length, 0))
const activeChapterKey = computed(() => {
  if (!props.activeId) return null
  const ch = props.chapters.find((c) => c.heading?.id === props.activeId || c.clauses.some((x) => x.id === props.activeId))
  return ch?.key ?? null
})
const searching = computed(() => !!query.value.trim())
const isOpen = (ch: SopChapter) => searching.value || open.value.has(ch.key) || activeChapterKey.value === ch.key
const isSingle = (ch: SopChapter) => outlineClauses(ch).length <= 1 && ch.clauses.length === 0

function toggle(ch: SopChapter) {
  if (isSingle(ch)) { jump(ch); return }
  const next = new Set(open.value)
  if (next.has(ch.key)) next.delete(ch.key)
  else next.add(ch.key)
  open.value = next
}
function jump(ch: SopChapter) {
  const target = ch.heading?.id ?? ch.clauses[0]?.id
  if (target) emit('jump', target)
}
</script>

<template>
  <div>
    <div class="mb-2 flex items-center justify-between gap-2">
      <p class="text-xs font-bold uppercase tracking-wide text-muted">{{ t('sop.contents') }}</p>
      <span class="text-xs text-muted">{{ t('sop.summary', { c: chapters.length, n: totalClauses }) }}</span>
    </div>
    <label class="flex min-h-10 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-sm text-muted focus-within:border-line-strong">
      <Icon name="search" :size="15" />
      <input id="sop-search-input" v-model="query" type="search" class="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted" :placeholder="t('sop.search')" :aria-label="t('sop.search')">
      <kbd class="hidden rounded border border-line bg-surface-solid px-1.5 py-0.5 text-[10px] font-semibold text-muted sm:inline" style="font-family: var(--font-display)">⌘K</kbd>
    </label>
    <p v-if="searching" class="mb-2 mt-2 text-[13px] text-[var(--ink-2)]" role="status">
      {{ matchCount ? t('sop.searchNote', { n: matchCount, q: query.trim() }) : t('sop.noMatch', { q: query.trim() }) }}
    </p>
    <div class="flex flex-col gap-0.5">
      <div v-for="ch in filtered" :key="ch.key">
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-surface-solid"
          :class="activeChapterKey === ch.key && isSingle(ch) ? 'bg-accent-soft' : ''"
          :aria-expanded="ch.clauses.length ? isOpen(ch) : undefined"
          @click="toggle(ch)"
        >
          <span class="w-8 shrink-0 text-[13px] font-bold text-accent-strong" style="font-family: var(--font-display); font-variant-numeric: tabular-nums">{{ ch.label }}</span>
          <span class="min-w-0 flex-1 text-sm font-semibold leading-tight" :class="activeChapterKey === ch.key ? 'text-ink' : 'text-ink/85'">{{ ch.title || t('sop.chapter', { n: ch.key }) }}</span>
          <span v-if="!isSingle(ch)" class="flex shrink-0 text-muted transition-transform" :class="isOpen(ch) ? 'rotate-90' : ''"><Icon name="chevron" :size="14" /></span>
        </button>
        <div v-if="isOpen(ch) && ch.clauses.length" class="mb-1 ml-3 flex flex-col gap-px border-l border-line pl-2.5">
          <a
            v-for="c in ch.clauses"
            :key="c.id"
            :href="`#sop-${c.id}`"
            class="relative flex items-center gap-2 rounded-md px-2 py-1.5 text-[13.5px] no-underline transition-colors"
            :class="activeId === c.id ? 'bg-accent-soft font-bold text-accent-strong' : 'text-[var(--ink-2)] hover:bg-surface-solid'"
            :aria-current="activeId === c.id ? 'true' : undefined"
            @click.prevent="emit('jump', c.id)"
          >
            <span v-if="activeId === c.id" class="absolute -left-[11px] bottom-1.5 top-1.5 w-[3px] rounded bg-accent" aria-hidden="true"></span>
            <span class="w-7 shrink-0 text-xs font-semibold" style="font-family: var(--font-display); font-variant-numeric: tabular-nums">{{ c.label }}</span>
            <span class="min-w-0 flex-1 leading-tight">{{ c.title }}</span>
          </a>
        </div>
      </div>
    </div>
    <p class="mt-2.5 border-t border-line pt-2.5 text-xs text-muted">{{ t('sop.tip') }}</p>
  </div>
</template>
