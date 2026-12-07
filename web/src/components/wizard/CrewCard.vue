<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Crew } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import Chip from '../Chip.vue'
import Icon from '../Icon.vue'

const props = defineProps<{ crew: Crew; approved: boolean; blocked: Set<string> }>()
defineEmits<{ approve: [on: boolean] }>()
const op = useOperation()
const allChecks = ref(false)
const passed = computed(() => props.crew.code_checks.filter((x) => x.pass).length)
</script>

<template>
  <article class="glass rounded-3xl border-l-4 p-5" :class="[crew.status === 'ready' ? 'border-l-[var(--ok)]' : 'border-l-[var(--bad)]', crew.changed ? 'glow-once ring-2 ring-[var(--accent)]' : '']">
    <header class="flex items-start justify-between gap-3">
      <div>
        <h3 class="text-lg font-bold">{{ op.crewTitle(crew) }}</h3>
        <p class="text-sm text-muted">{{ crew.day }}</p>
      </div>
      <span class="flex flex-wrap justify-end gap-1.5">
      <Chip v-if="crew.changed" tone="accent">{{ $t('plan.replan.changed') }}</Chip>
      <Chip :tone="crew.status === 'ready' ? 'ok' : 'bad'"><Icon :name="crew.status === 'ready' ? 'check' : 'x'" :size="12" />{{ crew.status === 'ready' ? $t('plan.ready') : $t('plan.notReady') }}</Chip>
      </span>
    </header>

    <p v-if="crew.status !== 'ready' && crew.members.length" class="mt-2 text-sm text-muted">{{ $t('plan.proposed') }}</p>
    <p v-if="crew.members.length" class="mt-3 text-xs font-bold uppercase tracking-wide text-muted">{{ $t('plan.members') }}</p>
    <ul class="mt-1 space-y-1 text-sm">
      <li v-for="m in crew.members" :key="m.id" class="flex flex-wrap items-center gap-2">
        <span class="w-10 font-bold text-muted">{{ m.id }}</span><span>{{ m.name }} · {{ m.role }}</span>
        <Chip v-if="blocked.has(m.id)" tone="bad">{{ $t('plan.blocked') }}</Chip>
      </li>
    </ul>
    <p v-if="crew.transport" class="mt-3 text-sm"><b>{{ $t('plan.transport') }}:</b> {{ crew.transport }}</p>
    <div v-if="crew.status !== 'ready' && crew.missing" class="mt-3 rounded-xl bg-bad-soft p-3 text-sm text-bad">{{ crew.missing }}</div>

    <p class="mt-4 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted"><Icon name="code" :size="14" />{{ $t('plan.checks') }}</p>
    <!-- what failed is always shown; the passed checks fold into one chip -->
    <ul class="mt-1.5 flex flex-wrap gap-1.5">
      <li v-for="c in (allChecks ? crew.code_checks : crew.code_checks.filter((x) => !x.pass))" :key="c.check" :title="c.note">
        <Chip :tone="c.pass ? 'ok' : ['bulky_vehicle', 'electrician'].includes(c.check) ? 'warn' : 'bad'"><Icon :name="c.pass ? 'check' : 'x'" :size="12" />{{ $te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : c.check }}</Chip>
      </li>
      <li v-if="!allChecks && passed"><button type="button" class="rounded-full" :aria-expanded="false" @click="allChecks = true"><Chip tone="ok"><Icon name="check" :size="12" />{{ $t('plan.passed', { n: passed }) }}</Chip></button></li>
    </ul>

    <label v-if="crew.status === 'ready'" class="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-surface-solid p-3 font-semibold shadow-sm">
      <input type="checkbox" class="size-5 accent-[var(--accent-strong)]" :checked="approved" @change="$emit('approve', ($event.target as HTMLInputElement).checked)" />
      {{ $t('plan.approve') }}
    </label>
  </article>
</template>
