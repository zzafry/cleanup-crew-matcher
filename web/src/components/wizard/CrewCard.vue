<script setup lang="ts">
import { computed, ref } from 'vue'
import { crewPhoto } from '../../lib/crew'
import type { Crew } from '../../lib/types'
import { useOperation } from '../../stores/operation'
import StatusIndicator from '../StatusIndicator.vue'

const props = defineProps<{ crew: Crew; approved: boolean; blocked: Set<string>; anchor: string }>()
defineEmits<{ approve: [on: boolean] }>()
const op = useOperation()
const allChecks = ref(false)
const passed = computed(() => props.crew.code_checks.filter((x) => x.pass).length)
const failed = computed(() => props.crew.code_checks.filter((x) => !x.pass))

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'V'
}
// A profile picture for the demo roster's volunteers; everyone else keeps their initials. The name is beside it, so
// the picture is decorative (empty alt) and the ring colour still carries the role.
function photo(m: { id: string; name: string }) {
  const file = crewPhoto(m.id, m.name)
  return file ? import.meta.env.BASE_URL + file : ''
}
</script>

<template>
  <article
    :id="anchor"
    class="grid scroll-mt-4 grid-rows-[auto_1fr_auto_auto] gap-3.5 rounded-lg border border-line border-l-[5px] bg-surface p-5"
    :class="[
      crew.status === 'ready' ? 'border-l-[var(--ok)]' : 'border-l-[var(--bad)]',
      approved ? 'ring-1 ring-[var(--ok)]' : '',
      crew.changed ? 'glow-once' : '',
    ]"
  >
    <header class="row-start-1 flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <h3 class="text-base font-bold text-ink">{{ op.crewTitle(crew) }}</h3>
        <p class="text-sm text-muted">{{ crew.day }}</p>
      </div>
      <div class="flex items-center gap-3">
        <span v-if="crew.changed" class="text-xs font-bold text-accent-strong">{{ $t('plan.replan.changed') }}</span>
        <StatusIndicator :kind="crew.status === 'ready' ? 'ok' : 'bad'" :label="crew.status === 'ready' ? $t('plan.ready') : $t('plan.notReady')" />
      </div>
    </header>

    <ul v-if="crew.members.length" class="row-start-2 grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
      <li v-for="m in crew.members" :key="m.id" class="flex items-center gap-2.5 py-1 text-sm">
        <span
          class="grid size-8.5 shrink-0 place-items-center overflow-hidden rounded-full border text-xs font-bold"
          :class="/lead|ketua/i.test(m.role)
            ? 'border-[var(--accent)] bg-accent text-on-accent'
            : /electric|juruelektrik/i.test(m.role)
              ? 'border-[var(--handoff)] bg-[var(--handoff-soft)] text-[var(--handoff-ink)]'
              : 'border-line bg-surface-solid text-ink'"
          aria-hidden="true"
        >
          <img v-if="photo(m)" :src="photo(m)" alt="" class="size-full object-cover" />
          <template v-else>{{ initials(m.name) }}</template>
        </span>
        <div class="min-w-0">
          <div class="font-bold leading-tight text-ink">
            <span class="mr-1.5 text-xs font-semibold tabular-nums text-muted">{{ m.id }}</span>{{ m.name }}
            <span v-if="blocked.has(m.id)" class="ml-1.5 text-xs font-bold text-bad">({{ $t('plan.blocked') }})</span>
          </div>
          <div class="text-xs text-muted">{{ m.role }}</div>
        </div>
      </li>
    </ul>

    <dl class="row-start-3 divide-y divide-line border-t border-line text-sm">
      <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
        <dt class="font-bold text-ink">{{ $t('plan.transport') }}</dt>
        <dd :class="crew.transport ? 'text-[var(--ink-2)]' : 'text-muted'">{{ crew.transport || $t('plan.none') }}</dd>
      </div>
      <div class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
        <dt class="font-bold text-ink">{{ $t('plan.checks') }}</dt>
        <dd class="text-[var(--ink-2)]">
          <div v-if="failed.length" class="font-bold text-[var(--bad-ink)]">
            <span class="mr-1">{{ $t('plan.failed', { n: failed.length }) }}</span>
            {{ failed.map((c) => ($te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : c.check)).join(', ') }}
          </div>
          <div class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span v-if="passed">{{ $t('plan.passed', { n: passed }) }}</span>
            <button
              v-if="passed && !allChecks"
              type="button"
              class="font-semibold text-accent-strong underline underline-offset-3"
              @click="allChecks = true"
            >{{ $t('plan.view') }}</button>
          </div>
          <ul v-if="allChecks" class="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <li v-for="c in crew.code_checks" :key="c.check" :title="c.note">
              <StatusIndicator :kind="c.pass ? 'ok' : 'bad'" :label="$te(`plan.check.${c.check}`) ? $t(`plan.check.${c.check}`) : c.check" />
            </li>
          </ul>
        </dd>
      </div>
      <div v-if="crew.status !== 'ready' && crew.missing" class="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[120px_1fr] sm:gap-3.5">
        <dt class="font-bold text-[var(--bad-ink)]">{{ $t('plan.stillNeeded') }}</dt>
        <dd class="text-[var(--ink-2)]">{{ crew.missing }}</dd>
      </div>
    </dl>

    <p
      v-if="crew.status !== 'ready'"
      class="row-start-4 flex min-h-[50px] items-center gap-2.5 rounded-md border-[1.5px] border-dashed border-[var(--line-strong)] px-4 py-2.5 text-sm font-semibold text-muted"
    >{{ $t('plan.cannotApprove') }}</p>

    <label
      v-else
      class="row-start-4 inline-flex min-h-[50px] w-fit cursor-pointer items-center gap-3 rounded-md border-[1.5px] px-4 py-2.5 text-sm font-bold transition-colors"
      style="font-family: var(--font-display)"
      :class="approved ? 'border-[var(--ok)] bg-ok-soft text-[var(--ok-ink)]' : 'border-[var(--line-strong)] bg-canvas text-ink hover:bg-surface-solid'"
    >
      <input type="checkbox" class="size-[22px] shrink-0 cursor-pointer accent-[var(--ok)]" :checked="approved" @change="$emit('approve', ($event.target as HTMLInputElement).checked)" />
      <span>{{ $t('plan.approve') }}</span>
    </label>
  </article>
</template>
