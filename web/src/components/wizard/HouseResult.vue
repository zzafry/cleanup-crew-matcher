<script setup lang="ts">
import { ref } from 'vue'
import { sectionLabel } from '../../lib/briefing'
import type { Assessment, HouseInput } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Chip from '../Chip.vue'
import Icon from '../Icon.vue'
import PhotoViewer from '../PhotoViewer.vue'

defineProps<{ house: HouseInput; status?: string; data?: Assessment; error?: string }>()
defineEmits<{ retry: [] }>()
const op = useOperation()
const big = ref(false) // photo shown full size
const sectionTitle = (id: string) => op.sop?.sections.find((s) => s.id === id)?.title ?? ''
const PRIO = { High: 'bad', Medium: 'warn', Low: 'ok' } as const
// One tag per kind of hazard; every hazard is still listed in full below.
const tags = (d: Assessment) => [...new Map(d.hazards.map((z) => [`${z.category}|${z.certainty}`, z])).values()]
</script>

<template>
  <article class="glass overflow-hidden rounded-3xl">
    <div class="relative">
      <button type="button" class="block w-full overflow-hidden" :aria-label="$t('photo.view', { id: house.id })" @click="big = true"><img :src="house.photoUrl" :alt="house.id" class="aspect-[2/1] w-full object-cover transition-transform duration-300 hover:scale-105 sm:aspect-[16/9]" /></button>
      <PhotoViewer v-model="big" :src="house.photoUrl" :alt="house.id" :caption="[house.id, house.credit].filter(Boolean).join(' · ')" />
      <div class="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <span class="rounded-full bg-ink px-3 py-1 text-sm font-bold text-canvas shadow">{{ house.id }}</span>
        <Chip v-if="data" :tone="PRIO[data.priority]">{{ $t(`assess.priority.${data.priority}`) }}</Chip>
      </div>
    </div>
    <div class="p-4 sm:p-5">
      <div v-if="status === 'running' || !status" class="space-y-2" aria-busy="true">
        <p class="text-sm text-muted">{{ $t('assess.waiting') }}</p>
        <div class="shimmer h-3 w-3/4 rounded" /><div class="shimmer h-3 w-1/2 rounded" /><div class="shimmer h-3 w-2/3 rounded" />
      </div>
      <div v-else-if="status === 'error'" class="space-y-3">
        <p class="text-sm font-semibold text-bad">{{ $t('assess.failed') }}: {{ error }}</p>
        <button class="btn-ghost" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
      </div>
      <template v-else-if="data">
        <p class="text-sm text-muted">{{ data.area }}</p>
        <ul v-if="data.hazards.length" class="mt-2 flex flex-wrap gap-1.5">
          <li v-for="(z, i) in tags(data)" :key="i"><Chip tone="bad"><Icon name="alert" :size="12" />{{ $t(`assess.category.${z.category}`) }} · {{ $t(`assess.certainty.${z.certainty}`) }}</Chip></li>
        </ul>
        <!-- at a glance: the hand-offs and the first tasks; everything else under "Show details" -->
        <div v-for="(z, i) in data.hazards" :key="i" class="mt-2 rounded-xl bg-bad-soft p-2.5 text-sm">
          <p><b>{{ $t(`assess.category.${z.category}`) }}:</b> {{ $t('assess.handOff') }} {{ z.hand_off_to }}</p>
          <p v-if="z.sop_section" class="mt-1.5 flex gap-1.5 rounded-lg bg-surface-solid px-2.5 py-1.5 text-xs shadow-sm">
            <Icon name="check" :size="14" class="mt-0.5 shrink-0 text-ok" />
            <span><b>SOP {{ sectionLabel(z.sop_section) }} {{ sectionTitle(z.sop_section) }}</b>: “{{ z.sop_quote }}”
              <span class="sr-only">{{ $t('sop.checked') }}</span></span>
          </p>
        </div>
        <p v-if="!data.hazards.length" class="mt-2 text-sm text-muted">{{ $t('assess.noHazard') }}</p>
        <p class="mt-3 text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.tasks') }}</p>
        <ol class="mt-1 list-decimal space-y-0.5 pl-5 text-sm"><li v-for="(x, i) in data.tasks.slice(0, 3)" :key="i">{{ x }}</li></ol>
        <details class="fold mt-3 border-t border-dashed border-line pt-2">
          <summary class="flex min-h-10 cursor-pointer items-center gap-1 text-sm font-semibold text-accent-strong">
            <Icon name="right" :size="14" class="transition-transform [details[open]_&]:rotate-90" />{{ $t('assess.details') }}
          </summary>
          <dl class="mt-2 grid gap-3 text-sm">
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.seen') }}</dt><dd>{{ data.seen_in_photo }}</dd></div>
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.fromNotes') }}</dt><dd>{{ data.from_notes }}</dd></div>
            <div v-if="data.tasks.length > 3"><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.tasks') }}</dt><dd><ol class="list-decimal space-y-0.5 pl-5" start="4"><li v-for="(x, i) in data.tasks.slice(3)" :key="i">{{ x }}</li></ol></dd></div>
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.tools') }}</dt><dd class="mt-1 flex flex-wrap gap-1"><Chip v-for="x in data.tools" :key="x">{{ x }}</Chip></dd></div>
            <div class="grid grid-cols-2 gap-3">
              <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.crewSize') }}</dt><dd>{{ data.crew_size_hours }}</dd></div>
              <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.bulky') }}</dt><dd>{{ data.bulky_waste ? $t('assess.yes') : $t('assess.no') }}<span v-if="data.bulky_waste && data.bulky_items">: {{ data.bulky_items }}</span></dd></div>
            </div>
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.why') }}</dt><dd>{{ data.priority_reason }}</dd></div>
            <div v-for="(z, i) in data.hazards" :key="i"><dt class="text-xs font-bold uppercase tracking-wide text-bad">{{ $t(`assess.category.${z.category}`) }} ({{ $t(`assess.certainty.${z.certainty}`) }})</dt>
              <dd>{{ z.seen_or_reported }}<span class="block text-muted">{{ z.why_it_matters }}</span></dd></div>
          </dl>
        </details>
      </template>
    </div>
  </article>
</template>
