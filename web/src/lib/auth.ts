import { Amplify } from 'aws-amplify'
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth'

// M4: Cognito user pool (IDs come from the stack outputs at build time; they are not secrets).
export const authReady = !!import.meta.env.VITE_USER_POOL_ID
if (authReady) {
  Amplify.configure({
    Auth: { Cognito: { userPoolId: import.meta.env.VITE_USER_POOL_ID, userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID, loginWith: { email: true } } },
  })
}

export async function isSignedIn() {
  if (!authReady) return false
  try { await getCurrentUser(); return true } catch { return false }
}

export async function idToken() {
  const session = await fetchAuthSession()
  const token = session.tokens?.idToken?.toString()
  if (!token) throw new Error('Please sign in again.')
  return token
}
