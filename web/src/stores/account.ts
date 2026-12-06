import { signOut as amplifySignOut } from 'aws-amplify/auth'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { OfflineError } from '../lib/api'
import { forget, recall, remember } from '../lib/offline'
import { orgApi } from '../lib/org'

export interface Me { email: string; role?: 'admin' | 'coordinator'; org: { id: string; name: string } | null }

// M4: who is signed in and which organisation they belong to.
export const useAccount = defineStore('account', () => {
  const me = ref<Me | null>(null)
  const pendingCount = ref(0) // volunteer sign-ups waiting for approval (sidebar badge, dashboard)
  async function load() {
    try {
      me.value = await orgApi<Me>('me')
      remember({ me: me.value })
      if (me.value.org) loadPending()
    } catch (e) {
      const saved = recall().me as Me | undefined
      if (!(e instanceof OfflineError) || !saved) throw e
      me.value = saved // no signal: the organisation as it was last seen on this device
    }
  }
  async function loadPending() {
    try { pendingCount.value = (await orgApi<{ items: unknown[] }>('pending')).items.length } catch { /* offline or no access: no badge */ }
  }
  async function createOrg(name: string) {
    await orgApi('create_org', { name, consent: true })
    await load()
  }
  async function join(code: string) { me.value = await orgApi<Me>('join', { code }) }
  async function signOut() {
    await amplifySignOut()
    forget()
    me.value = null
  }
  return { me, pendingCount, load, loadPending, createOrg, join, signOut }
})
