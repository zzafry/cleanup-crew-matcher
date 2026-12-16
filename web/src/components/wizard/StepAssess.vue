<script setup lang="ts">
import { computed } from 'vue'
import { useOperation } from '../../stores/operation'
import HouseResult from './HouseResult.vue'

defineEmits<{ plan: [] }>()
const op = useOperation()
const done = computed(() => op.houses.filter((h) => op.assessments[h.id]?.status === 'done').length)
</script>

<template>
  <div class="space-y-6">
    <aside class="usa-alert" aria-labelledby="h-ai-assess">
      <div id="h-ai-assess" class="usa-alert-title">{{ $t('assess.aiNoticeTitle') }}</div>
      <p>{{ $t('assess.aiNotice') }}</p>
    </aside>

    <div class="rounded-lg border border-line bg-surface p-5">
      <p class="font-semibold text-ink" role="status" aria-live="polite">{{ $t('assess.progress', { done, total: op.houses.length }) }}</p>
      <div class="mt-2 h-2 overflow-hidden rounded bg-line" role="progressbar" :aria-valuenow="done" :aria-valuemax="op.houses.length">
        <div class="h-full bg-accent transition-all duration-500" :style="{ width: `${(100 * done) / Math.max(1, op.houses.length)}%` }" />
      </div>
    </div>

    <div class="grid gap-7">
      <HouseResult
        v-for="(h, i) in op.houses"
        :key="h.id"
        class="rise"
        :style="{ '--i': i }"
        :house="h"
        v-bind="op.assessments[h.id]"
        @retry="op.assessOne(h)"
      />
    </div>

    <div class="action-bar">
      <button class="btn-primary px-7 text-base" :disabled="!op.allAssessed" @click="$emit('plan')">
        {{ $t('assess.build') }}
      </button>
    </div>
  </div>
</template>
