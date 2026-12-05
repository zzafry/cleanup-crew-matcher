import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { api, sleep } from '../lib/api'
import { DEMO_SETS, SUNDAY, type DemoSet } from '../lib/demo'
import { toJpegBase64 } from '../lib/image'
import type { Assessment, Briefing, ChatMsg, HouseInput, Lang, Plan, Settings } from '../lib/types'

export const MAX_HOUSES = 10
type Status = 'idle' | 'running' | 'done' | 'error'

// One planning operation (M2). Demo mode keeps it in memory only; M4 will save it per organisation.
export const useOperation = defineStore('operation', () => {
  const houses = ref<HouseInput[]>([])
  const roster = ref('')
  const rules = ref('')
  const settings = reactive<Settings>({ ...SUNDAY, date: new Date().toISOString().slice(0, 10) })
  const lang = ref<Lang>('English')

  const assessments = reactive<Record<string, { status: Status; data?: Assessment; error?: string }>>({})
  const job = reactive({ status: 'idle' as Status, stage: '', error: '' })
  const plan = ref<Plan | null>(null)
  const approved = ref<string[]>([]) // crew keys "crew|house"
  const briefings = ref<Briefing[]>([])
  const briefStatus = reactive({ status: 'idle' as Status, error: '' })
  const chat = ref<ChatMsg[]>([])

  const assessedList = computed(() => houses.value.map((h) => assessments[h.id]?.data).filter((a): a is Assessment => !!a))
  const allAssessed = computed(() => houses.value.length > 0 && houses.value.every((h) => assessments[h.id]?.status === 'done'))
  const crewKey = (c: { crew: string; house_id: string }) => `${c.crew}|${c.house_id}`
  const approvedCrews = computed(() => (plan.value?.crews ?? []).filter((c) => c.status === 'ready' && approved.value.includes(crewKey(c))))

  function resetResults() {
    for (const k of Object.keys(assessments)) delete assessments[k]
    Object.assign(job, { status: 'idle', stage: '', error: '' })
    plan.value = null
    approved.value = []
    briefings.value = []
    Object.assign(briefStatus, { status: 'idle', error: '' })
    chat.value = []
  }

  async function addPhotos(files: File[]) {
    const room = MAX_HOUSES - houses.value.length
    for (const f of files.slice(0, room)) {
      const base = f.name.replace(/\.[^.]+$/, '').slice(0, 20) || `H${houses.value.length + 1}`
      const id = houses.value.some((h) => h.id === base) ? `${base}-${houses.value.length + 1}` : base
      houses.value.push({ id, notes: `${id} ; `, photoName: f.name, photoData: await toJpegBase64(f), photoUrl: URL.createObjectURL(f) })
    }
    return files.length - room > 0 ? files.length - room : 0 // how many were left out
  }

  function removeHouse(id: string) {
    houses.value = houses.value.filter((h) => h.id !== id)
    delete assessments[id]
  }

  async function loadDemo(set: DemoSet) {
    resetResults()
    const base = import.meta.env.BASE_URL + 'demo/'
    const [rosterText, rulesText] = await Promise.all([fetch(base + 'roster_B.csv').then((r) => r.text()), fetch(base + 'rules_sunday.txt').then((r) => r.text())])
    houses.value = await Promise.all(DEMO_SETS[set].houses.map(async (h) => {
      const blob = await fetch(base + h.file).then((r) => r.blob())
      return { id: h.id, notes: h.notes, photoName: `${h.id}.jpg`, photoData: await toJpegBase64(blob), photoUrl: base + h.file, credit: 'credit' in h ? h.credit : undefined }
    }))
    roster.value = rosterText
    rules.value = rulesText
    Object.assign(settings, SUNDAY)
  }

  async function assessOne(h: HouseInput) {
    assessments[h.id] = { status: 'running' }
    for (let attempt = 0; ; attempt++) {
      try {
        const data = await api<Assessment>('assess_house', { house_id: h.id, notes: h.notes, rules: rules.value, images: [{ name: h.photoName, data: h.photoData }] }, lang.value)
        assessments[h.id] = { status: 'done', data }
        return
      } catch (e) {
        if (attempt < 1) { await sleep(1500); continue } // one automatic retry (rate limit or a slow answer)
        assessments[h.id] = { status: 'error', error: (e as Error).message }
        return
      }
    }
  }

  async function assessAll() {
    plan.value = null
    approved.value = []
    briefings.value = []
    const todo = houses.value.filter((h) => assessments[h.id]?.status !== 'done')
    // At most 5 at a time: the API allows 5 requests per second.
    const queue = [...todo]
    await Promise.all(Array.from({ length: Math.min(5, queue.length) }, async () => {
      for (let h = queue.shift(); h; h = queue.shift()) await assessOne(h)
    }))
  }

  async function buildPlan() {
    Object.assign(job, { status: 'running', stage: 'queued', error: '' })
    plan.value = null
    approved.value = []
    briefings.value = []
    try {
      const { job_id } = await api<{ job_id: string }>('plan_start', { houses: assessedList.value, roster: roster.value, rules: rules.value, settings: { ...settings } }, lang.value)
      for (let i = 0; i < 120; i++) { // up to ~6 minutes
        await sleep(3000)
        const st = await api<{ status: string; stage: string; result?: Plan; error?: string }>('job_status', { job_id }, lang.value)
        job.stage = st.stage
        if (st.status === 'done' && st.result) {
          plan.value = st.result
          job.status = 'done'
          return
        }
        if (st.status === 'failed') throw new Error(st.error || 'The crew plan could not be built.')
      }
      throw new Error('The crew plan is taking too long. Please try again.')
    } catch (e) {
      Object.assign(job, { status: 'error', error: (e as Error).message })
    }
  }

  function toggleApprove(key: string, on: boolean) {
    approved.value = on ? [...new Set([...approved.value, key])] : approved.value.filter((k) => k !== key)
  }

  async function writeBriefings() {
    Object.assign(briefStatus, { status: 'running', error: '' })
    try {
      const notes = houses.value.map((h) => h.notes).join('\n')
      const out = await api<{ briefings: Briefing[] }>('briefings', {
        crew_plan: JSON.stringify({ crews: approvedCrews.value }), job_cards: JSON.stringify(assessedList.value),
        safety: 'Hazards are listed inside each job card.', notes,
      }, lang.value)
      briefings.value = out.briefings
      briefStatus.status = 'done'
    } catch (e) {
      Object.assign(briefStatus, { status: 'error', error: (e as Error).message })
    }
  }

  async function ask(question: string) {
    chat.value.push({ role: 'user', content: question })
    chat.value = chat.value.slice(-21) // the backend accepts at most 21 turns, starting with the user
    try {
      const answer = await api<string>('chat', {
        messages: chat.value, crew_plan: JSON.stringify(plan.value), job_cards: JSON.stringify(assessedList.value),
        safety: 'Hazards are listed inside each job card.', roster: roster.value, rules: rules.value,
      }, lang.value)
      chat.value.push({ role: 'assistant', content: answer })
    } catch (e) {
      chat.value.pop()
      throw e
    }
  }

  return {
    houses, roster, rules, settings, lang, assessments, job, plan, approved, briefings, briefStatus, chat,
    assessedList, allAssessed, approvedCrews, crewKey,
    addPhotos, removeHouse, loadDemo, resetResults, assessAll, assessOne, buildPlan, toggleApprove, writeBriefings, ask,
  }
})
