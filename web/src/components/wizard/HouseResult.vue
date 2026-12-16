<script setup lang="ts">
import { ref } from 'vue'
import { sectionLabel } from '../../lib/briefing'
import type { Assessment, HouseInput } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import PhotoViewer from '../PhotoViewer.vue'
import StatusIndicator from '../StatusIndicator.vue'

defineProps<{ house: HouseInput; status?: string; data?: Assessment; error?: string }>()
defineEmits<{ retry: [] }>()
const op = useOperation()
const big = ref(false)
const sectionTitle = (id: string) => op.sop?.sections.find((s) => s.id === id)?.title ?? ''
const PRIO_KIND = { High: 'bad', Medium: 'warn', Low: 'ok' } as const
</script>

<template>
  <article class="grid grid-cols-1 overflow-hidden rounded-lg border border-line bg-surface lg:grid-cols-[0.88fr_1.12fr]">
    <figure class="flex flex-col border-b border-line bg-surface-solid lg:border-b-0 lg:border-r">
      <button type="button" class="block flex-1 overflow-hidden" :aria-label="$t('photo.view', { id: house.id })" @click="big = true">
        <img :src="house.photoUrl" :alt="house.id" class="aspect-[16/10] size-full object-cover transition-transform duration-300 hover:scale-[1.02]" />
      </button>
      <PhotoViewer v-model="big" :src="house.photoUrl" :alt="house.id" :caption="[house.id, house.credit].filter(Boolean).join(' · ')" />
      <figcaption v-if="house.credit" class="border-t border-line px-3.5 py-2.5 text-xs text-muted">{{ house.credit }}</figcaption>
    </figure>

    <div class="flex min-w-0 flex-col gap-4 p-5 sm:p-6">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="text-lg font-bold text-ink">
          <span class="mr-2 tabular-nums text-accent-strong">{{ house.id }}</span>
          <span>{{ data?.area || house.notes }}</span>
        </h2>
        <StatusIndicator v-if="data" :kind="PRIO_KIND[data.priority]" :label="$t(`assess.priority.${data.priority}`)" />
      </div>

      <div v-if="status === 'running' || !status" class="space-y-2" aria-busy="true">
        <p class="text-sm text-muted">{{ $t('assess.waiting') }}</p>
        <div class="shimmer h-3 w-3/4 rounded" /><div class="shimmer h-3 w-1/2 rounded" /><div class="shimmer h-3 w-2/3 rounded" />
      </div>
      <div v-else-if="status === 'error'" class="space-y-3">
        <p class="text-sm font-semibold text-bad">{{ $t('assess.failed') }}: {{ error }}</p>
        <button class="btn-ghost" @click="$emit('retry')"><Icon name="refresh" />{{ $t('retry') }}</button>
      </div>

      <template v-else-if="data">
        <!-- GOV.UK Warning Text + Verbatim SOP Citation -->
        <div v-for="(z, i) in data.hazards" :key="i" class="space-y-2">
          <div class="gov-warning" :class="{ 'gov-warning--critical': z.category === 'structural' }">
            <span class="gov-warning-icon" aria-hidden="true">!</span>
            <div>
              <div class="gov-warning-text">
                {{ $t(`assess.category.${z.category}`) }} ({{ $t(`assess.certainty.${z.certainty}`) }}): {{ z.seen_or_reported }}
              </div>
              <div class="gov-warning-sub">
                <strong>{{ $t('assess.handOff') }}:</strong> {{ z.hand_off_to }}
              </div>
            </div>
          </div>
          <blockquote v-if="z.sop_section" class="sop-citation">
            <div class="mb-1 flex flex-wrap gap-2 text-xs text-muted">
              <span class="font-bold text-ink tabular-nums">SOP {{ sectionLabel(z.sop_section) }}</span>
              <span>{{ sectionTitle(z.sop_section) }}</span>
              <span>· {{ $t('sop.checked') }}</span>
            </div>
            <p>“{{ z.sop_quote }}”</p>
          </blockquote>
        </div>

        <p v-if="!data.hazards.length" class="text-sm text-muted">{{ $t('assess.noHazard') }}</p>

        <div>
          <h3 class="mb-1.5 text-sm font-bold text-ink">{{ $t('assess.tasks') }}</h3>
          <ol class="list-decimal space-y-1 pl-5 text-sm text-[var(--ink-2)]">
            <li v-for="(x, i) in data.tasks" :key="i">{{ x }}</li>
          </ol>
        </div>

        <dl class="divide-y divide-line border-t border-line text-sm">
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.tools') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.tools.join(', ') }}</dd>
          </div>
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.crewSize') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.crew_size_hours }}</dd>
          </div>
          <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
            <dt class="font-bold text-ink">{{ $t('assess.bulky') }}</dt>
            <dd class="text-[var(--ink-2)]">{{ data.bulky_waste ? $t('assess.yes') : $t('assess.no') }}<span v-if="data.bulky_waste && data.bulky_items"> — {{ data.bulky_items }}</span></dd>
          </div>
        </dl>

        <details class="fold border-t border-line pt-1">
          <summary class="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-accent-strong">
            <Icon name="right" :size="14" class="transition-transform [details[open]_&]:rotate-90" />{{ $t('assess.details') }}
          </summary>
          <div class="grid gap-2 border-l-2 border-line py-2 pl-3.5 text-sm text-[var(--ink-2)]">
            <div><strong class="text-ink">{{ $t('assess.seen') }}:</strong> {{ data.seen_in_photo }}</div>
            <div><strong class="text-ink">{{ $t('assess.fromNotes') }}:</strong> {{ data.from_notes }}</div>
            <div><strong class="text-ink">{{ $t('assess.why') }}:</strong> {{ data.priority_reason }}</div>
          </div>
        </details>
      </template>
    </div>
  </article>
</template>
