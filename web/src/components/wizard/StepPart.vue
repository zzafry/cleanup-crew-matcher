<script setup lang="ts">
// One folder of the step-1 flow. The tabs above pick the folder; this is the sheet it opens into.
// Only the open folder is rendered, so the inputs of a closed one are not in the page.
defineProps<{ n: number; title: string; why: string; status: 'todo' | 'done' | 'optional'; open: boolean }>()
</script>

<template>
  <section v-if="open" class="folder-sheet" role="tabpanel" :id="`folder-panel-${n}`" :aria-labelledby="`folder-tab-${n}`" tabindex="-1">
    <h3 class="text-base font-bold sm:text-lg">
      {{ title }}<span v-if="status === 'optional'" class="ml-1.5 text-sm font-normal text-muted">{{ $t('inputs.optional') }}</span>
    </h3>
    <p class="mt-1 text-sm text-muted">{{ why }}</p>
    <div class="part-body mt-5"><slot /></div>
  </section>
</template>
