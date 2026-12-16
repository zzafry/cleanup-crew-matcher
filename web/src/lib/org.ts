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

export const MAX_PHOTO = 3_000_000 // bytes; S3 refuses bigger uploads (backend/lambda/org.py photo_upload)
export interface PhotoUpload { key: string; url: string; fields: Record<string, string> }

// Presigned POST: the signed fields go first and the file last, as S3 requires.
export async function uploadPhoto(upload: PhotoUpload, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  if (bytes.length > MAX_PHOTO) throw new ApiError('A photo is larger than 3 MB and could not be saved.')
  const form = new FormData()
  for (const [k, v] of Object.entries(upload.fields)) form.append(k, v)
  form.append('file', new Blob([bytes], { type: 'image/jpeg' }))
  const res = await fetch(upload.url, { method: 'POST', body: form })
  if (!res.ok) throw new ApiError('A photo could not be uploaded. Please try again.')
}

export interface SavedSummary {
  id: string; name: string; updated: number; updated_by: string; status?: string
  count?: number // rosters: volunteers; rule sets: rules
  summary?: { date: string; houses: number; crews: number; ready: number; approved: number } // operations only
}
export type Kind = 'roster' | 'rules' | 'op'
