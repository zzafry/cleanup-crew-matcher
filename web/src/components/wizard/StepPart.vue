<script setup lang="ts">
import Icon from '../Icon.vue'

// One part of the step-1 checklist: the question always shows; the inputs only while the part is open.
// Closed, it shows a one-line summary of what was filled in, and an Edit / Start button.
defineProps<{ n: number; title: string; why: string; status: 'todo' | 'done' | 'optional'; summary?: string; open: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <section class="glass rounded-3xl transition-all duration-300" :class="open ? 'p-5 shadow-lg ring-2 ring-[var(--accent)]/40 sm:p-6' : 'p-4'">
    <button type="button" class="flex w-full items-center gap-3 text-left" :aria-expanded="open" @click="$emit('toggle')">
      <span class="grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors"
            :class="status === 'done' ? 'bg-ok text-white' : open ? 'bg-ink text-canvas' : 'bg-line text-ink/70'">
        <Icon v-if="status === 'done'" name="check" :size="16" /><template v-else>{{ n }}</template>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-base font-bold sm:text-lg">{{ title }}<span v-if="status === 'optional'" class="ml-1.5 text-sm font-normal text-muted">{{ $t('inputs.optional') }}</span></span>
        <span v-if="open" class="block text-sm text-muted">{{ why }}</span>
        <span v-else-if="summary" class="block truncate text-sm font-semibold" :class="status === 'done' ? 'text-ok' : 'text-muted'">{{ summary }}</span>
      </span>
      <span v-if="!open" class="fold-toggle shrink-0">{{ status === 'done' ? $t('inputs.edit') : $t('inputs.begin') }}</span>
    </button>
    <div v-if="open" class="part-body mt-5"><slot /></div>
  </section>
</template>
