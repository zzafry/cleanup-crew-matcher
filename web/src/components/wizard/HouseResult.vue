<script setup lang="ts">
import type { Assessment, HouseInput } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Chip from '../Chip.vue'
import Icon from '../Icon.vue'

defineProps<{ house: HouseInput; status?: string; data?: Assessment; error?: string }>()
defineEmits<{ retry: [] }>()
const op = useOperation()
const sectionTitle = (id: string) => op.sop?.sections.find((s) => s.id === id)?.title ?? ''
const PRIO = { High: 'bad', Medium: 'warn', Low: 'ok' } as const
// One tag per kind of hazard; every hazard is still listed in full below.
const tags = (d: Assessment) => [...new Map(d.hazards.map((z) => [`${z.category}|${z.certainty}`, z])).values()]
</script>

<template>
  <article class="glass overflow-hidden rounded-3xl">
    <div class="relative">
      <img :src="house.photoUrl" :alt="house.id" class="aspect-[16/9] w-full object-cover" />
      <div class="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <span class="rounded-full bg-ink px-3 py-1 text-sm font-bold text-canvas shadow">{{ house.id }}</span>
        <Chip v-if="data" :tone="PRIO[data.priority]">{{ $t(`assess.priority.${data.priority}`) }}</Chip>
      </div>
    </div>
    <div class="p-5">
      <div v-if="status === 'running' || !status" class="space-y-2" aria-busy="true">
        <p class="text-sm text-muted">{{ $t('assess.waiting') }}</p>
        <div class="h-3 w-3/4 animate-pulse rounded bg-line" /><div class="h-3 w-1/2 animate-pulse rounded bg-line" /><div class="h-3 w-2/3 animate-pulse rounded bg-line" />
      </div>
      <div v-else-if="status === 'error'" class="space-y-3">
        <p class="text-sm font-semibold text-bad">{{ $t('assess.failed') }}: {{ error }}</p>
        <button class="btn-ghost" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
      </div>
      <template v-else-if="data">
        <p class="text-sm text-muted">{{ data.area }}</p>
        <ul v-if="data.hazards.length" class="mt-3 flex flex-wrap gap-1.5">
          <li v-for="(z, i) in tags(data)" :key="i"><Chip tone="bad"><Icon name="alert" :size="12" />{{ $t(`assess.category.${z.category}`) }} · {{ $t(`assess.certainty.${z.certainty}`) }}</Chip></li>
        </ul>
        <dl class="mt-4 grid gap-3 text-sm">
          <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.seen') }}</dt><dd>{{ data.seen_in_photo }}</dd></div>
          <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.fromNotes') }}</dt><dd>{{ data.from_notes }}</dd></div>
          <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.tasks') }}</dt><dd><ol class="list-decimal space-y-0.5 pl-5"><li v-for="(x, i) in data.tasks" :key="i">{{ x }}</li></ol></dd></div>
          <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.tools') }}</dt><dd class="mt-1 flex flex-wrap gap-1"><Chip v-for="x in data.tools" :key="x">{{ x }}</Chip></dd></div>
          <div class="grid grid-cols-2 gap-3">
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.crewSize') }}</dt><dd>{{ data.crew_size_hours }}</dd></div>
            <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.bulky') }}</dt><dd>{{ data.bulky_waste ? $t('assess.yes') : $t('assess.no') }}<span v-if="data.bulky_waste && data.bulky_items">: {{ data.bulky_items }}</span></dd></div>
          </div>
          <div><dt class="text-xs font-bold uppercase tracking-wide text-muted">{{ $t('assess.why') }}</dt><dd>{{ data.priority_reason }}</dd></div>
        </dl>
        <div class="mt-4 border-t border-dashed border-line pt-3">
          <p class="flex items-center gap-1.5 text-sm font-bold"><Icon name="alert" :size="16" />{{ $t('assess.hazards') }}</p>
          <div v-for="(z, i) in data.hazards" :key="i" class="mt-2 rounded-xl bg-bad-soft p-3 text-sm">
            <p><b>{{ $t(`assess.category.${z.category}`) }} ({{ $t(`assess.certainty.${z.certainty}`) }}):</b> {{ z.seen_or_reported }}</p>
            <p class="mt-1 text-muted">{{ z.why_it_matters }}</p>
            <p class="mt-1"><b>{{ $t('assess.handOff') }}:</b> {{ z.hand_off_to }}</p>
            <p v-if="z.sop_section" class="mt-2 flex gap-1.5 rounded-lg bg-surface-solid px-2.5 py-1.5 text-xs shadow-sm">
              <Icon name="check" :size="14" class="mt-0.5 shrink-0 text-ok" />
              <span><b>SOP §{{ z.sop_section }} {{ sectionTitle(z.sop_section) }}</b>: “{{ z.sop_quote }}”
                <span class="sr-only">{{ $t('sop.checked') }}</span></span>
            </p>
          </div>
          <p v-if="!data.hazards.length" class="mt-2 text-sm text-muted">{{ $t('assess.noHazard') }}</p>
        </div>
      </template>
    </div>
  </article>
</template>
