// Save a finished demo to the visitor's account: the demo asks, sign-in / sign-up happens, then AppShell saves it.
export const DEMO_KEY = 'ccm-demo-v2' // the demo session in this browser (v2: the demo roster is added by the visitor)
const ASK_KEY = 'ccm-save-demo' // { name, at }: set by the demo's save card, read once the account has an organisation
const ASK_TTL = 2 * 3600 * 1000 // a request left unfinished (no sign-in) is dropped, so a later sign-in does not save a stale demo

export function askToSaveDemo(name: string) {
  try { localStorage.setItem(ASK_KEY, JSON.stringify({ name, at: Date.now() })) } catch { /* storage blocked */ }
}

// The demo to save and its name, or null. Reading it clears the request: a failed save is not retried silently.
export function takeDemoToSave(): { name: string; data: Record<string, unknown> } | null {
  try {
    const ask = JSON.parse(localStorage.getItem(ASK_KEY) || 'null')
    localStorage.removeItem(ASK_KEY)
    const demo = localStorage.getItem(DEMO_KEY)
    if (!ask || Date.now() - ask.at > ASK_TTL || !demo) return null
    return { name: String(ask.name), data: JSON.parse(demo) }
  } catch { return null }
}

export function clearDemo() {
  try { localStorage.removeItem(DEMO_KEY) } catch { /* storage blocked */ }
}
