<script setup lang="ts">
import { computed } from 'vue'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'
import HouseResult from './HouseResult.vue'

defineEmits<{ plan: [] }>()
const op = useOperation()
const done = computed(() => op.houses.filter((h) => op.assessments[h.id]?.status === 'done').length)
</script>

<template>
  <div class="space-y-5">
    <div class="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
      <div class="min-w-60 flex-1">
        <p class="font-semibold" role="status" aria-live="polite">{{ $t('assess.progress', { done, total: op.houses.length }) }}</p>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" :aria-valuenow="done" :aria-valuemax="op.houses.length">
          <div class="h-full rounded-full bg-accent transition-all duration-500" :style="{ width: `${(100 * done) / Math.max(1, op.houses.length)}%` }" />
        </div>
      </div>
    </div>
    <div class="grid gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3">
      <HouseResult v-for="(h, i) in op.houses" :key="h.id" class="rise" :style="{ '--i': i }" :house="h" v-bind="op.assessments[h.id]" @retry="op.assessOne(h)" />
    </div>
    <div class="action-bar">
      <button class="btn-primary px-7 text-base" :disabled="!op.allAssessed" @click="$emit('plan')"><Icon name="users" />{{ $t('assess.build') }}</button>
    </div>
  </div>
</template>
