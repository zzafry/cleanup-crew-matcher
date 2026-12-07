import { ApiError, OfflineError } from './api'
import { idToken } from './auth'

// Signed-in organisation API (backend/lambda/org.py). The server decides the organisation from the token.
const URL_ = import.meta.env.DEV ? '/org-api' : import.meta.env.VITE_ORG_URL

export async function orgApi<T = unknown>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: await idToken() },
      body: JSON.stringify({ action, ...body }),
    })
  } catch (e) {
    throw e instanceof ApiError ? e : new OfflineError('No connection to the server. Check your internet and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || data.message || `Request failed (HTTP ${res.status})`)
  return data.data as T
}

export async function uploadPhoto(url: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: bytes })
  if (!res.ok) throw new ApiError('A photo could not be uploaded. Please try again.')
}

export interface SavedSummary {
  id: string; name: string; updated: number; updated_by: string; status?: string
  count?: number // rosters: volunteers; rule sets: rules
  summary?: { date: string; houses: number; crews: number; ready: number; approved: number } // operations only
}
export type Kind = 'roster' | 'rules' | 'op'
