<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'

// Phone menu: slides in from the left over the page. Closes on the backdrop, ✕, Esc, a left swipe or a page change.
const open = defineModel<boolean>({ required: true })
const route = useRoute()
const panel = ref<HTMLElement>()
let opener: HTMLElement | null = null
let startX = 0

watch(open, async (on) => {
  document.documentElement.style.overflow = on ? 'hidden' : '' // the page behind does not scroll
  if (on) {
    opener = document.activeElement as HTMLElement
    await nextTick()
    panel.value?.querySelector<HTMLElement>('a, button')?.focus()
  } else opener?.focus()
})
watch(() => route.fullPath, () => (open.value = false))
const swipe = (e: TouchEvent) => { if (e.changedTouches[0].clientX - startX < -60) open.value = false }
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="fixed inset-0 z-50" @keydown.esc="open = false">
        <button class="absolute inset-0 bg-black/35 backdrop-blur-[2px]" :aria-label="$t('shell.close')" tabindex="-1" @click="open = false" />
        <div ref="panel" role="dialog" aria-modal="true" :aria-label="$t('shell.menu')"
             class="glass drawer-panel absolute inset-y-2 left-2 flex w-[min(20rem,85vw)] flex-col overflow-y-auto rounded-[1.75rem] p-3"
             @touchstart.passive="startX = $event.touches[0].clientX" @touchend.passive="swipe">
          <button class="ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-surface-solid shadow-sm" :aria-label="$t('shell.close')" @click="open = false"><Icon name="x" :size="18" /></button>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
