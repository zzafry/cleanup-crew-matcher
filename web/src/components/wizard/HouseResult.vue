<script setup lang="ts">
// One house's job card (Figma "Operation 2 Assess", centre column): photo banner, hazards with SOP quotes, tasks.
import { computed, ref } from 'vue'
import { sectionLabel } from '../../lib/briefing'
import type { Assessment, HouseInput } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import PhotoViewer from '../PhotoViewer.vue'

const props = defineProps<{ house: HouseInput; status?: string; data?: Assessment; error?: string }>()
defineEmits<{ retry: [] }>()
const op = useOperation()
const big = ref(false)
const filter = ref('all')
const sectionTitle = (id: string) => op.sop?.sections.find((s) => s.id === id)?.title ?? ''
const CATS = ['health', 'electrical', 'structural', 'gas'] as const
const counts = computed(() => Object.fromEntries(CATS.map((c) => [c, props.data?.hazards.filter((z) => z.category === c).length ?? 0])))
const shown = computed(() => (props.data?.hazards ?? []).filter((z) => filter.value === 'all' || z.category === filter.value))
const ICON = { health: 'alert', electrical: 'alert', structural: 'home', gas: 'alert' } as const
</script>

<template>
  <article class="glass overflow-hidden rounded-[20px]">
    <figure class="relative">
      <button type="button" class="block w-full overflow-hidden" :aria-label="$t('photo.view', { id: house.id })" @click="big = true">
        <img :src="house.photoUrl" :alt="house.id" class="aspect-[16/7] w-full object-cover transition-transform duration-300 hover:scale-[1.02]" />
      </button>
      <div class="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap gap-2">
        <span class="rounded-full bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink shadow-sm">{{ $t('wa.house') }} {{ house.id }}</span>
        <span v-if="data" class="rounded-full bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink shadow-sm">{{ $t(`assess.priority.${data.priority}`) }}</span>
      </div>
      <figcaption v-if="data?.area || house.credit" class="pointer-events-none absolute inset-x-4 bottom-4">
        <span class="inline-flex max-w-full items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">
          <Icon name="pin" :size="13" class="text-accent-strong" /><span class="truncate">{{ data?.area || house.credit }}</span>
        </span>
      </figcaption>
      <PhotoViewer v-model="big" :src="house.photoUrl" :alt="house.id" :caption="[house.id, house.credit].filter(Boolean).join(' · ')" />
    </figure>

    <div class="p-5 sm:p-6">
      <h3 class="page-title !text-[1.6rem]">{{ $t('wa.house') }} {{ house.id }} · {{ $t('assess.jobCard') }}</h3>

      <div v-if="status === 'running' || !status" class="mt-4 space-y-2" aria-busy="true">
        <p class="text-sm text-muted">{{ $t('assess.waiting') }}</p>
        <div class="shimmer h-3 w-3/4 rounded" /><div class="shimmer h-3 w-1/2 rounded" /><div class="shimmer h-3 w-2/3 rounded" />
      </div>
      <div v-else-if="status === 'error'" class="mt-4 space-y-3">
        <p class="text-sm font-semibold text-bad">{{ $t('assess.failed') }}: {{ error }}</p>
        <button class="btn-ghost" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
      </div>

      <template v-else-if="data">
        <p class="mt-1 text-sm text-muted">{{ $t('assess.nHazards', { n: data.hazards.length }) }} · {{ $t('assess.nTasks', { n: data.tasks.length }) }}</p>

        <div v-if="data.hazards.length" class="mt-4 flex flex-wrap gap-2" role="group" :aria-label="$t('assess.hazards')">
          <button type="button" class="min-h-9 rounded-full border px-3.5 text-sm font-semibold"
                  :class="filter === 'all' ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink hover:border-line-strong'"
                  :aria-pressed="filter === 'all'" @click="filter = 'all'">{{ $t('assess.all') }} <span class="ml-1 tabular-nums">{{ data.hazards.length }}</span></button>
          <template v-for="c in CATS" :key="c">
            <button v-if="counts[c]" type="button" class="min-h-9 rounded-full border px-3.5 text-sm font-semibold"
                    :class="filter === c ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink hover:border-line-strong'"
                    :aria-pressed="filter === c" @click="filter = c">{{ $t(`assess.category.${c}`) }} <span class="ml-1 tabular-nums">{{ counts[c] }}</span></button>
          </template>
        </div>

        <h4 class="eyebrow mt-6 border-b border-line pb-2">{{ $t('assess.hazards') }}</h4>
        <p v-if="!data.hazards.length" class="mt-3 text-sm text-muted">{{ $t('assess.noHazard') }}</p>
        <ul class="mt-3 grid gap-3">
          <li v-for="(z, i) in shown" :key="i" class="flex gap-3 rounded-[16px] border border-line bg-[var(--surface-solid)] p-4">
            <span class="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface"
                  :class="z.category === 'structural' || z.category === 'electrical' ? 'text-bad' : 'text-accent-strong'"><Icon :name="ICON[z.category]" :size="16" /></span>
            <div class="min-w-0 flex-1">
              <p class="eyebrow !text-accent-strong">{{ $t(`assess.category.${z.category}`) }} ({{ $t(`assess.certainty.${z.certainty}`) }})</p>
              <p class="mt-0.5 font-semibold text-ink">{{ z.seen_or_reported }}</p>
              <p v-if="z.why_it_matters" class="mt-1 text-sm text-[var(--ink-2)]">{{ z.why_it_matters }}</p>
              <blockquote v-if="z.sop_section" class="mt-3 rounded-lg border-l-2 border-accent bg-surface px-3.5 py-2.5 text-sm">
                <p class="text-[var(--ink-2)]">“{{ z.sop_quote }}”</p>
                <p class="mt-1 text-xs font-bold text-accent-strong">SOP {{ sectionLabel(z.sop_section) }}<span v-if="sectionTitle(z.sop_section)" class="font-normal text-muted"> · {{ sectionTitle(z.sop_section) }} · {{ $t('sop.checked') }}</span></p>
              </blockquote>
              <p v-if="z.hand_off_to" class="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-sm">
                <Icon name="users" :size="14" /><strong class="font-semibold">{{ $t('assess.handOff') }}:</strong> {{ z.hand_off_to }}
              </p>
            </div>
          </li>
        </ul>

        <h4 class="eyebrow mt-6 border-b border-line pb-2">{{ $t('assess.tasks') }}</h4>
        <ol class="mt-3 grid gap-2 sm:grid-cols-2">
          <li v-for="(x, i) in data.tasks" :key="i" class="flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm">
            <Icon name="check" :size="14" class="shrink-0 text-accent-strong" /><span class="flex-1 text-ink">{{ x }}</span><span class="tabular-nums text-xs text-muted">{{ i + 1 }}</span>
          </li>
        </ol>

        <dl class="mt-6 divide-y divide-line border-t border-line text-sm">
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.tools') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.tools.join(', ') }}</dd>
          </div>
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.crewSize') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.crew_size_hours }}</dd>
          </div>
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.bulky') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.bulky_waste ? $t('assess.yes') : $t('assess.no') }}<span v-if="data.bulky_waste && data.bulky_items">: {{ data.bulky_items }}</span></dd>
          </div>
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.why') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.priority_reason }}</dd>
          </div>
        </dl>
      </template>
    </div>
  </article>
</template>
