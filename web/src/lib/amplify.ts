import { Amplify } from 'aws-amplify'
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth'
import { authReady } from './auth'

// M4: Cognito user pool (IDs come from the stack outputs at build time; they are not secrets).
// The Amplify library is ~200 kB, so only signed-in screens and the login page load this file (see lib/auth.ts).
if (authReady) {
  Amplify.configure({
    Auth: { Cognito: { userPoolId: import.meta.env.VITE_USER_POOL_ID, userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID, loginWith: { email: true } } },
  })
}

export async function currentUser() {
  try { await getCurrentUser(); return true } catch { return false }
}

export async function sessionIdToken() {
  const session = await fetchAuthSession()
  const token = session.tokens?.idToken?.toString()
  if (!token) throw new Error('Please sign in again.')
  return token
}
