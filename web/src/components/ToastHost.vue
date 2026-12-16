<script setup lang="ts">
import { dismissToast, holdToast, releaseToast, toasts } from '../lib/toast'
import { online } from '../lib/offline'
import Icon from './Icon.vue'
// Error toasts, bottom right (full width on a phone). Lifted above the offline banner when that is showing.
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-3 z-[60] flex flex-col items-stretch gap-2 print:hidden sm:left-auto sm:right-4 sm:w-96"
    :class="online ? 'bottom-3' : 'bottom-20'"
    role="region"
    :aria-label="$t('toast.region')"
  >
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-start gap-3 rounded-md border border-[var(--bad)] border-l-[6px] bg-bad-soft p-3.5 shadow-lg"
        role="alert"
        @mouseenter="holdToast(toast.id)"
        @mouseleave="releaseToast(toast.id)"
        @focusin="holdToast(toast.id)"
        @focusout="releaseToast(toast.id)"
      >
        <Icon name="alert" :size="18" class="mt-0.5 shrink-0 text-bad" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold text-bad">{{ $t('toast.errorTitle') }}</p>
          <p class="mt-0.5 break-words text-sm text-ink">{{ toast.message }}</p>
        </div>
        <button
          type="button"
          class="-m-1 grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-solid hover:text-ink"
          :aria-label="$t('toast.dismiss')"
          @click="dismissToast(toast.id)"
        >
          <Icon name="x" :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: opacity 180ms ease, transform 180ms var(--ease-out); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(8px); }
.toast-leave-active { position: absolute; right: 0; left: 0; }
@media (prefers-reduced-motion: reduce) {
  .toast-enter-active, .toast-leave-active { transition: none; }
}
</style>
