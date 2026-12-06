import { signOut as amplifySignOut } from 'aws-amplify/auth'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { orgApi } from '../lib/org'

export interface Me { email: string; role?: 'admin' | 'coordinator'; org: { id: string; name: string } | null }

// M4: who is signed in and which organisation they belong to.
export const useAccount = defineStore('account', () => {
  const me = ref<Me | null>(null)
  async function load() { me.value = await orgApi<Me>('me') }
  async function createOrg(name: string) {
    await orgApi('create_org', { name, consent: true })
    await load()
  }
  async function join(code: string) { me.value = await orgApi<Me>('join', { code }) }
  async function signOut() {
    await amplifySignOut()
    me.value = null
  }
  return { me, load, createOrg, join, signOut }
})
