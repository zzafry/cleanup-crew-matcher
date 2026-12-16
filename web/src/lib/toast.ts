import { ref } from 'vue'
// Error toasts: every failure the coordinator should know about is announced here, so a message is never
// missed because its inline text sits below the fold. Only the newest few are kept on screen.
export interface Toast { id: number; message: string }
export const LIFETIME = 8000 // long enough to read an error, then it clears itself
export const MAX_TOASTS = 3

export const toasts = ref<Toast[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let nextId = 0

function arm(id: number) {
  clearTimeout(timers.get(id))
  timers.set(id, setTimeout(() => dismissToast(id), LIFETIME))
}

// Shows one error. The same message asked for twice (e.g. a save retried while offline) refreshes the
// toast already on screen instead of stacking a copy.
export function toastError(message: string): number {
  const text = message.trim() || 'Something went wrong. Please try again.'
  const showing = toasts.value.find((x) => x.message === text)
  if (showing) {
    arm(showing.id)
    return showing.id
  }
  const toast = { id: ++nextId, message: text }
  const kept = [...toasts.value, toast]
  while (kept.length > MAX_TOASTS) { // the oldest goes, so a burst of failures cannot fill the screen
    const dropped = kept.shift()!
    clearTimeout(timers.get(dropped.id))
    timers.delete(dropped.id)
  }
  toasts.value = kept
  arm(toast.id)
  return toast.id
}

export function dismissToast(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  toasts.value = toasts.value.filter((x) => x.id !== id)
}

// While the pointer or keyboard focus is on a toast it stays: the reader may be halfway through a long message.
export function holdToast(id: number) { clearTimeout(timers.get(id)) }
export function releaseToast(id: number) { if (toasts.value.some((x) => x.id === id)) arm(id) }
