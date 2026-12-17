<script setup lang="ts">
// Step 2 (Figma "Operation 2 Assess"): house list | job card | at a glance + what the AI read + next step.
import { computed, ref, watch } from 'vue'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import HouseResult from './HouseResult.vue'

defineEmits<{ plan: [] }>()
const op = useOperation()
const done = computed(() => op.houses.filter((h) => op.assessments[h.id]?.status === 'done').length)
const selected = ref(op.houses[0]?.id ?? '')
watch(() => op.houses.map((h) => h.id).join(), () => { if (!op.houses.some((h) => h.id === selected.value)) selected.value = op.houses[0]?.id ?? '' })
const house = computed(() => op.houses.find((h) => h.id === selected.value))
const result = computed(() => (house.value ? op.assessments[house.value.id] : undefined))
const data = computed(() => result.value?.data)
const PRIO = { High: 'bg-[var(--bad-soft)] text-bad', Medium: 'bg-[var(--warn-soft)] text-[var(--warn-ink)]', Low: 'bg-ok-soft text-ok' } as const
</script>

<template>
  <div class="space-y-6">
    <aside class="flex items-start gap-3 rounded-[14px] border border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-accent-soft px-4 py-3 text-sm" aria-labelledby="h-ai-assess">
      <Icon name="alert" :size="16" class="mt-0.5 text-accent-strong" />
      <p><strong id="h-ai-assess" class="text-accent-strong">{{ $t('assess.aiNoticeTitle') }}</strong> <span class="text-[var(--ink-2)]">{{ $t('assess.aiNotice') }}</span></p>
    </aside>

    <div class="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)_16rem] lg:items-start [&>*]:min-w-0">
      <!-- Houses -->
      <section class="glass rounded-[20px] p-4" aria-labelledby="h-houses">
        <div class="mb-3 flex items-center justify-between gap-2">
          <h3 id="h-houses" class="flex items-center gap-2 font-semibold text-ink"><Icon name="home" :size="16" class="text-accent-strong" />{{ $t('assess.houses') }}</h3>
          <span class="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-accent-strong">{{ $t('assess.total', { n: op.houses.length }) }}</span>
        </div>
        <ul class="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          <li v-for="h in op.houses" :key="h.id" class="min-w-[12rem] lg:min-w-0">
            <button type="button" class="flex w-full items-center gap-3 rounded-[14px] border p-2.5 text-left transition-colors"
                    :class="selected === h.id ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-line-strong'"
                    :aria-pressed="selected === h.id" @click="selected = h.id">
              <img v-if="h.photoUrl" :src="h.photoUrl" alt="" class="size-10 shrink-0 rounded-lg object-cover" />
              <span class="min-w-0 flex-1">
                <span class="block font-bold text-ink">{{ h.id }}</span>
                <span class="block truncate text-xs text-muted">{{ op.assessments[h.id]?.data?.area || h.notes }}</span>
              </span>
              <span v-if="op.assessments[h.id]?.data" class="shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase" :class="PRIO[op.assessments[h.id]!.data!.priority]">
                {{ $t(`assess.prioShort.${op.assessments[h.id]!.data!.priority}`) }}
              </span>
              <span v-else-if="op.assessments[h.id]?.status === 'error'" class="shrink-0 text-xs font-bold text-bad">{{ $t('assess.failed') }}</span>
              <span v-else class="loading-bar w-8 shrink-0" />
            </button>
          </li>
        </ul>
        <div class="mt-4 flex items-center gap-3" role="status" aria-live="polite">
          <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" :aria-valuenow="done" :aria-valuemax="op.houses.length">
            <div class="h-full rounded-full bg-accent transition-all duration-500" :style="{ width: `${(100 * done) / Math.max(1, op.houses.length)}%` }" />
          </div>
          <span class="shrink-0 text-xs text-muted">{{ $t('assess.progress', { done, total: op.houses.length }) }}</span>
        </div>
      </section>

      <!-- Job card -->
      <HouseResult v-if="house" :key="house.id" :house="house" v-bind="result" @retry="op.assessOne(house)" />

      <!-- At a glance, what the AI read, next -->
      <div class="grid gap-5">
        <section v-if="data && house" class="glass rounded-[20px] p-5" aria-labelledby="h-glance">
          <h3 id="h-glance" class="mb-3 flex items-center gap-2 font-semibold text-ink"><Icon name="shield" :size="16" class="text-accent-strong" />{{ $t('assess.glance', { id: house.id }) }}</h3>
          <ul class="grid gap-2 text-sm text-[var(--ink-2)]">
            <li class="flex items-center gap-2"><Icon name="check" :size="15" class="text-accent-strong" />{{ $t('assess.nHazards', { n: data.hazards.length }) }}</li>
            <li class="flex items-center gap-2"><Icon name="check" :size="15" class="text-accent-strong" />{{ $t('assess.nCited', { n: data.hazards.filter((z) => z.sop_section).length }) }}</li>
            <li class="flex items-center gap-2"><Icon name="check" :size="15" class="text-accent-strong" />{{ $t('assess.nTasks', { n: data.tasks.length }) }}</li>
            <li class="flex items-center gap-2"><Icon name="check" :size="15" class="text-accent-strong" />{{ $t('assess.nHandOffs', { n: data.hazards.filter((z) => z.hand_off_to).length }) }}</li>
          </ul>
        </section>
        <section v-if="data" class="glass rounded-[20px] p-5" aria-labelledby="h-read">
          <h3 id="h-read" class="mb-3 flex items-center gap-2 font-semibold text-ink"><Icon name="file" :size="16" class="text-accent-strong" />{{ $t('assess.read') }}</h3>
          <div class="grid gap-4 text-sm">
            <blockquote v-if="data.from_notes" class="border-l-2 border-line pl-3">
              <p class="text-[var(--ink-2)]">“{{ data.from_notes }}”</p>
              <p class="mt-1 text-xs text-muted">{{ $t('assess.fromNotes') }}</p>
            </blockquote>
            <blockquote v-if="data.seen_in_photo" class="border-l-2 border-line pl-3">
              <p class="text-[var(--ink-2)]">“{{ data.seen_in_photo }}”</p>
              <p class="mt-1 text-xs text-muted">{{ $t('assess.seen') }}</p>
            </blockquote>
          </div>
        </section>
        <section class="rounded-[20px] bg-accent p-5 text-on-accent">
          <p class="font-semibold" role="status">{{ $t('assess.progress', { done, total: op.houses.length }) }}</p>
          <button class="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-surface px-4 text-[0.8rem] font-bold uppercase tracking-[0.08em] text-accent-strong transition hover:brightness-95 disabled:opacity-60"
                  :disabled="!op.allAssessed" @click="$emit('plan')">
            <Icon name="right" :size="16" />{{ $t('assess.build') }}
          </button>
        </section>
      </div>
    </div>
  </div>
</template>
