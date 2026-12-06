import { ref } from 'vue'

// One endpoint, tasks routed by the backend (backend/lambda/app.py + v2.py).
const URL_ = import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL
const KEY = import.meta.env.DEV ? '' : import.meta.env.VITE_API_KEY

export class ApiError extends Error {}
export class OfflineError extends ApiError {} // M10: the request never reached the server

// M7: set once the backend has hidden a phone, IC or email number from the AI (Bedrock Guardrails, backend/lambda/pii.py).
export const piiHidden = ref(false)

export async function api<T = unknown>(task: string, body: Record<string, unknown>, language: string): Promise<T> {
  let res: Response
  try {
    res = await fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(KEY ? { 'x-api-key': KEY } : {}) },
      body: JSON.stringify({ task, language, ...body }),
    })
  } catch {
    throw new OfflineError('No connection to the server. Check your internet and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || data.message || `Request failed (HTTP ${res.status})`)
  if (data.pii_masked) piiHidden.value = true
  return (data.data ?? data.text) as T
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
