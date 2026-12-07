import { ref } from 'vue'

// Light / dark: the visitor's choice is remembered; with no choice, the device setting decides.
// index.html applies the saved choice before the page draws, so there is no white flash.
type Theme = 'light' | 'dark'
const saved = (() => { try { return localStorage.getItem('ccm-theme') as Theme | null } catch { return null } })()
export const theme = ref<Theme>(saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme.value
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.value === 'dark' ? '#15100E' : '#FE4F02')
  try { localStorage.setItem('ccm-theme', theme.value) } catch { /* storage blocked: still switches for this visit */ }
}
