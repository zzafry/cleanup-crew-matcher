<script setup lang="ts">
import { computed } from 'vue'
import { sectionLabel } from '../../lib/briefing'
import { useOperation } from '../../stores/operation'

// M9: the crew plan on paper (or "Save as PDF") for team leaders without signal. Only visible when printing (style.css).
const op = useOperation()
const byHouse = computed(() => Object.fromEntries(op.assessedList.map((a) => [a.house_id, a])))
const notAssignable = computed(() => (op.plan?.volunteer_checks ?? []).filter((v) => !v.can_be_assigned))
</script>

<template>
  <Teleport to="body">
    <div v-if="op.plan" class="print-only">
      <h1>{{ op.opName || $t('plan.printTitle') }}</h1>
      <p class="sub">{{ op.settings.date }} · {{ op.settings.start }}–{{ op.settings.end }} · {{ $t('plan.by', { model: op.plan.model }) }}</p>

      <section v-for="c in op.plan.crews" :key="op.crewKey(c)" class="crew">
        <h2>
          {{ op.crewTitle(c) }}
          <span v-if="byHouse[c.house_id]"> · {{ byHouse[c.house_id].priority }} · {{ byHouse[c.house_id].area }}</span>
          <b :class="c.status === 'ready' ? 'ok' : 'bad'">{{ c.status === 'ready' ? $t('plan.ready') : $t('plan.notReady') }}</b>
          <b v-if="op.approved.includes(op.crewKey(c))" class="ok">✓ {{ $t('plan.approved') }}</b>
        </h2>
        <p v-if="c.members.length"><b>{{ $t('plan.members') }}:</b> {{ c.members.map((m) => `${m.id} ${m.name} (${m.role})`).join(', ') }}</p>
        <p v-if="c.transport"><b>{{ $t('plan.transport') }}:</b> {{ c.transport }}</p>
        <p v-if="c.status !== 'ready' && c.missing" class="bad"><b>{{ $t('plan.missing') }}:</b> {{ c.missing }}</p>
        <template v-if="byHouse[c.house_id]">
          <p v-if="byHouse[c.house_id].tasks.length"><b>{{ $t('assess.tasks') }}:</b> {{ byHouse[c.house_id].tasks.join('; ') }}</p>
          <ul v-if="byHouse[c.house_id].hazards.length">
            <li v-for="(z, i) in byHouse[c.house_id].hazards" :key="i">
              <b>⚠ {{ $te(`assess.category.${z.category}`) ? $t(`assess.category.${z.category}`) : z.category }}:</b> {{ z.seen_or_reported }} → {{ z.hand_off_to }}
              <i v-if="z.sop_section"> (SOP {{ sectionLabel(z.sop_section) }}: “{{ z.sop_quote }}”)</i>
            </li>
          </ul>
        </template>
      </section>

      <section v-if="op.plan.gaps.length" class="crew">
        <h2>{{ $t('plan.gaps') }}</h2>
        <ul><li v-for="(g, i) in op.plan.gaps" :key="i"><b>{{ g.house_id }}:</b> {{ g.what_is_needed }}</li></ul>
      </section>
      <section v-if="notAssignable.length" class="crew">
        <h2>{{ $t('plan.notAssigned') }}</h2>
        <ul><li v-for="v in notAssignable" :key="v.id"><b>{{ v.id }} {{ v.name }}:</b> {{ v.needs_question ? `“${v.needs_question}”` : v.reasons.join('; ') }}</li></ul>
      </section>
    </div>
  </Teleport>
</template>
