import { ref } from 'vue'

// M10: the last signed-in data, kept on this device so the app still opens with no signal. Cleared on sign-out.
const KEY = 'ccm-offline-v1'
export interface OfflineCopy { me?: unknown; op?: { id: string; name: string; data: Record<string, any>; at: number } }

export function recall(): OfflineCopy {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} }
}
export function remember(patch: OfflineCopy) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...recall(), ...patch })) } catch { /* storage full or blocked */ }
}
export function forget() {
  try { localStorage.removeItem(KEY) } catch { /* storage blocked */ }
}

export const online = ref(navigator.onLine)
addEventListener('online', () => (online.value = true))
addEventListener('offline', () => (online.value = false))
