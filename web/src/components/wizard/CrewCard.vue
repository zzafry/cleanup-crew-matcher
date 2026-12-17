<script setup lang="ts">
// One team (Figma "Operation 3 Team plan"): header with status and approve toggle, member tiles, rule chips, what is missing.
import { computed } from 'vue'
import { crewPhoto } from '../../lib/crew'
import type { Crew } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'

const props = defineProps<{ crew: Crew; n: number; approved: boolean; blocked: Set<string>; anchor: string; selected?: boolean }>()
defineEmits<{ approve: [on: boolean]; select: [] }>()
const op = useOperation()
const passed = computed(() => props.crew.code_checks.filter((x) => x.pass))
const failed = computed(() => props.crew.code_checks.filter((x) => !x.pass))
const label = (check: string) => check

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'V'
}
function photo(m: { id: string; name: string }) {
  const file = crewPhoto(m.id, m.name)
  return file ? import.meta.env.BASE_URL + file : ''
}
</script>

<template>
  <article :id="anchor" class="glass scroll-mt-4 overflow-hidden rounded-lg"
           :class="[selected ? 'ring-2 ring-[var(--accent)]' : '', crew.changed ? 'glow-once' : '']">
    <header class="flex flex-col gap-3 border-b border-l-[6px] p-4 sm:flex-row sm:items-center sm:p-5"
            :class="crew.status === 'ready' ? 'border-b-[color-mix(in_srgb,var(--accent)_25%,transparent)] border-l-[var(--accent)] bg-accent-soft' : 'border-b-line border-l-[var(--line-strong)] bg-[var(--surface-solid)]'">
      <button type="button" class="flex w-full min-w-0 items-center gap-3 text-left sm:flex-1" @click="$emit('select')">
        <span class="grid size-12 shrink-0 place-items-center rounded-md text-center leading-none" :class="crew.status === 'ready' ? 'bg-accent text-on-accent' : 'bg-surface text-ink'">
          <span><span class="block text-[0.55rem] font-bold uppercase tracking-wider opacity-80">{{ $t('plan.team') }}</span><span class="block text-xl font-bold tabular-nums" style="font-family: var(--font-display)">{{ n }}</span></span>
        </span>
        <span class="min-w-0">
          <span class="section-title block">{{ op.crewTitle(crew) }}</span>
          <span class="block text-sm text-muted">{{ [crew.day, $t('plan.nPeople', { n: crew.members.length })].filter(Boolean).join(' · ') }}</span>
        </span>
      </button>
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="crew.status === 'ready'" class="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-on-accent"><Icon name="check" :size="13" />{{ $t('plan.ready') }}</span>
        <span v-else class="rounded-full border border-line px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted">{{ $t('plan.notReady') }}</span>
        <label v-if="crew.status === 'ready'" class="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-bold uppercase tracking-wide"
               :class="approved ? 'border-accent bg-surface text-accent-strong' : 'border-line bg-surface text-ink hover:border-line-strong'">
          <input type="checkbox" class="size-4 cursor-pointer accent-[var(--accent)]" :checked="approved" @change="$emit('approve', ($event.target as HTMLInputElement).checked)" />
          {{ $t('plan.approve') }}
        </label>
      </div>
    </header>

    <div class="grid gap-4 p-4 sm:p-5">
      <ul v-if="crew.members.length" class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <li v-for="m in crew.members" :key="m.id" class="flex items-center gap-2.5 rounded-md border border-line bg-surface p-2.5 text-sm">
          <span class="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-bold"
                :class="/lead|ketua/i.test(m.role) ? 'bg-accent text-on-accent' : 'bg-accent-soft text-accent-strong'" aria-hidden="true">
            <img v-if="photo(m)" :src="photo(m)" alt="" class="size-full object-cover" />
            <template v-else>{{ initials(m.name) }}</template>
          </span>
          <span class="min-w-0">
            <span class="block truncate font-semibold text-ink"><span class="mr-1 text-xs text-muted">{{ m.id }}</span>{{ m.name }}</span>
            <span class="block truncate text-xs text-muted">{{ m.role }}<span v-if="blocked.has(m.id)" class="ml-1 font-bold text-bad">({{ $t('plan.blocked') }})</span></span>
          </span>
        </li>
      </ul>

      <ul class="flex flex-wrap gap-2 text-xs">
        <li v-for="c in passed" :key="c.check" class="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_30%,transparent)] px-2.5 py-1 font-semibold text-accent-strong" :title="c.note">
          <Icon name="check" :size="12" />{{ $te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : label(c.check) }}
        </li>
        <li v-for="c in failed" :key="c.check" class="inline-flex items-center gap-1 rounded-full border border-[var(--warn)] bg-[var(--warn-soft)] px-2.5 py-1 font-semibold text-[var(--warn-ink)]" :title="c.note">
          <Icon name="alert" :size="12" />{{ $te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : label(c.check) }}
        </li>
        <li v-if="crew.transport" class="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 font-semibold text-ink"><Icon name="pin" :size="12" />{{ $t('plan.transport') }}: {{ crew.transport }}</li>
      </ul>

      <p v-if="crew.status !== 'ready' && crew.missing" class="flex items-start gap-2 rounded-md border border-line bg-[var(--surface-solid)] px-4 py-3 text-sm text-ink">
        <Icon name="alert" :size="16" class="mt-0.5 text-accent-strong" /><span><strong class="font-semibold">{{ $t('plan.stillNeeded') }}:</strong> {{ crew.missing }}</span>
      </p>
      <p v-if="crew.changed" class="inline-flex w-fit items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-strong"><Icon name="refresh" :size="13" />{{ $t('plan.replan.changed') }}</p>
    </div>
  </article>
</template>
