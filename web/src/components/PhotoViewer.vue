<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import Icon from './Icon.vue'

// Full-size house photo over the page. Closes on ✕, Esc or a tap outside the photo.
const props = defineProps<{ src: string; alt: string; caption?: string }>()
const open = defineModel<boolean>({ required: true })
const closeBtn = ref<HTMLButtonElement>()
let opener: HTMLElement | null = null
watch(open, async (on) => {
  document.documentElement.style.overflow = on ? 'hidden' : ''
  if (on) { opener = document.activeElement as HTMLElement; await nextTick(); closeBtn.value?.focus() } else opener?.focus()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="pop">
      <div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" :aria-label="props.alt"
           @click.self="open = false" @keydown.esc="open = false">
        <figure class="relative max-h-full max-w-5xl">
          <img :src="props.src" :alt="props.alt" class="max-h-[85dvh] w-auto rounded-2xl object-contain shadow-2xl" />
          <figcaption v-if="props.caption" class="mt-2 text-center text-sm text-white/90">{{ props.caption }}</figcaption>
          <button ref="closeBtn" type="button" class="absolute -right-2 -top-2 grid size-11 place-items-center rounded-full bg-white text-ink shadow-lg" :aria-label="$t('photo.close')" @click="open = false"><Icon name="x" :size="20" /></button>
        </figure>
      </div>
    </Transition>
  </Teleport>
</template>
