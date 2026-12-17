// M4: sign-in checks without loading Amplify (~200 kB) on public pages: landing, demo and the team-leader link.
// Amplify keeps the signed-in user in localStorage under this key. No key: nobody is signed in, answered at once.
// A key: lib/amplify.ts loads and checks the session for real, so a stale key never lets anyone in.
export const authReady = !!import.meta.env.VITE_USER_POOL_ID
const LAST_USER_KEY = `CognitoIdentityServiceProvider.${import.meta.env.VITE_USER_POOL_CLIENT_ID}.LastAuthUser`

export function mightBeSignedIn() {
  if (!authReady) return false
  try { return !!localStorage.getItem(LAST_USER_KEY) } catch { return true } // storage blocked: let Amplify decide
}

export async function isSignedIn() {
  if (!mightBeSignedIn()) return false
  return (await import('./amplify')).currentUser()
}

export async function idToken() {
  return (await import('./amplify')).sessionIdToken()
}
