import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { api, OfflineError, sleep } from '../lib/api'
import { briefing, type T } from '../lib/briefing'
import { crewTitle, fieldUrl } from '../lib/crew'
import { i18n } from '../i18n'
import { DEMO_SETS, nextSunday, SUNDAY, type DemoSet } from '../lib/demo'
import { toJpegBase64 } from '../lib/image'
import { recall, remember } from '../lib/offline'
import { orgApi, uploadPhoto, type PhotoUpload } from '../lib/org'
import { toastError } from '../lib/toast'
import type { Assessment, Briefing, ChatMsg, HouseInput, Lang, Plan, Settings, Sop } from '../lib/types'

export const MAX_HOUSES = 10
type Status = 'idle' | 'running' | 'done' | 'error'

// One planning operation (M2). Demo mode keeps it in memory only; M4 will save it per organisation.
export const useOperation = defineStore('operation', () => {
  const houses = ref<HouseInput[]>([])
  const roster = ref('')
  const rules = ref('')
  const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in Malaysian time, not UTC (UTC is yesterday before 8 am)
  const settings = reactive<Settings>({ ...SUNDAY, date: today() })
  const lang = ref<Lang>('English')
  const sop = ref<Sop | null>(null) // M6: the organisation's safety SOP, cited in hazards and chat
  const sopOff = ref(false) // the coordinator chose "Don't use" for this operation

  const assessments = reactive<Record<string, { status: Status; data?: Assessment; error?: string }>>({})
  const job = reactive({ status: 'idle' as Status, stage: '', error: '', replan: '' }) // replan: the instruction while re-planning
  const plan = ref<Plan | null>(null)
  const approved = ref<string[]>([]) // crew keys "crew|house"
  const briefings = ref<Briefing[]>([])
  const briefStatus = reactive({ status: 'idle' as Status, error: '' })
  const chat = ref<ChatMsg[]>([])
  // M4: a saved operation (signed-in mode). null = demo mode, nothing is saved.
  const opId = ref<string | null>(null)
  const opName = ref('')
  const saving = reactive({ status: 'idle' as Status, error: '', at: 0 })
  const offlineAt = ref(0) // M10: > 0 when the open operation is this device's offline copy (time it was saved)

  // "Every team needs" items the coordinator typed in: the AI follows them as a rule (code checks only the fixed roles)
  const rulesForAi = computed(() => {
    const other = (settings.other_needs ?? []).filter((x) => x.trim())
    return other.length ? `${rules.value}\n\nEvery team also needs: ${other.join('; ')}.` : rules.value
  })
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

  async function addPhotos(files: File[], fromCamera = false) {
    const room = MAX_HOUSES - houses.value.length
    for (const f of files.slice(0, room)) {
      // a camera photo is just "image.jpg": number the house instead
      const base = (!fromCamera && f.name.replace(/\.[^.]+$/, '').slice(0, 20)) || `H${houses.value.length + 1}`
      const id = houses.value.some((h) => h.id === base) ? `${base}-${houses.value.length + 1}` : base
      const photoData = await toJpegBase64(f)
      // a HEIC original cannot be shown by most browsers: preview the converted JPEG instead
      const photoUrl = /hei[cf]/i.test(f.type + f.name) ? `data:image/jpeg;base64,${photoData}` : URL.createObjectURL(f)
      houses.value.push({ id, notes: `${id} ; `, photoName: f.name, photoData, photoUrl })
    }
    return files.length - room > 0 ? files.length - room : 0 // how many were left out
  }

  function removeHouse(id: string) {
    houses.value = houses.value.filter((h) => h.id !== id)
    delete assessments[id]
  }

  // Demo photos only: the roster and rules are added by the visitor ("Upload demo roster", "Use demo rules").
  // Signed in, the operation keeps its own date so the dashboard calendar stays right; the demo uses its Sunday.
  async function loadDemo(set: DemoSet, keepDate = false) {
    resetResults()
    const base = import.meta.env.BASE_URL + 'demo/'
    houses.value = await Promise.all(DEMO_SETS[set].houses.map(async (h) => {
      const blob = await fetch(base + h.file).then((r) => r.blob())
      return { id: h.id, notes: h.notes, photoName: `${h.id}.jpg`, photoData: await toJpegBase64(blob), photoUrl: base + h.file, credit: 'credit' in h ? h.credit : undefined }
    }))
    roster.value = ''
    rules.value = ''
    const { date, start, end } = settings
    Object.assign(settings, SUNDAY, keepDate ? { date, start, end } : { date: nextSunday() })
  }


  async function assessOne(h: HouseInput) {
    assessments[h.id] = { status: 'running' }
    if (!h.photoData) h.photoData = await toJpegBase64(await fetch(h.photoUrl).then((r) => r.blob())) // reopened operation
    for (let attempt = 0; ; attempt++) {
      try {
        const data = await api<Assessment>('assess_house', { house_id: h.id, notes: h.notes, rules: rulesForAi.value, images: [{ name: h.photoName, data: h.photoData }], ...(sop.value ? { sop: sop.value } : {}) }, lang.value)
        assessments[h.id] = { status: 'done', data }
        return
      } catch (e) {
        if (attempt < 1) { await sleep(1500); continue } // one automatic retry (rate limit or a slow answer)
        assessments[h.id] = { status: 'error', error: (e as Error).message }
        toastError(`${h.id}: ${(e as Error).message}`) // which house failed, in case the card is off screen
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

  async function planJob(extra: Record<string, unknown> = {}): Promise<Plan> {
    const { job_id } = await api<{ job_id: string }>('plan_start', { houses: assessedList.value, roster: roster.value, rules: rulesForAi.value, settings: { ...settings }, ...extra }, lang.value)
    for (let i = 0; i < 120; i++) { // up to ~6 minutes
      await sleep(3000)
      const st = await api<{ status: string; stage: string; result?: Plan; error?: string }>('job_status', { job_id }, lang.value)
      job.stage = st.stage
      if (st.status === 'done' && st.result) return st.result
      if (st.status === 'failed') throw new Error(st.error || 'The crew plan could not be built.')
    }
    throw new Error('The crew plan is taking too long. Please try again.')
  }

  async function buildPlan() {
    Object.assign(job, { status: 'running', stage: 'queued', error: '', replan: '' })
    plan.value = null
    approved.value = []
    briefings.value = []
    try {
      plan.value = await planJob()
      job.status = 'done'
    } catch (e) {
      Object.assign(job, { status: 'error', error: (e as Error).message })
      toastError((e as Error).message)
    }
  }

  // M9: change the plan with one instruction. On failure the current plan stays and the error is thrown to the caller.
  async function replan(instruction: string) {
    const previous = plan.value
    if (!previous) return
    Object.assign(job, { status: 'running', stage: 'queued', error: '', replan: instruction })
    try {
      const next = await planJob({ replan: { instruction, previous } })
      const kept = new Set(next.crews.filter((c) => c.status === 'ready' && !c.changed).map(crewKey))
      approved.value = approved.value.filter((k) => kept.has(k)) // approvals of unchanged crews stay
      briefings.value = []
      Object.assign(briefStatus, { status: 'idle', error: '' })
      plan.value = next
    } finally {
      Object.assign(job, { status: 'done', replan: '' })
    }
  }

  function toggleApprove(key: string, on: boolean) {
    approved.value = on ? [...new Set([...approved.value, key])] : approved.value.filter((k) => k !== key)
  }

  // Briefings are laid out by code from the job cards and crews (no AI call), in the page language.
  function writeBriefings() {
    const t = i18n.global.t as T
    const locale = i18n.global.locale.value === 'ms' ? 'ms-MY' : 'en-MY'
    briefings.value = approvedCrews.value.map((c) => ({
      crew: c.crew, house_id: c.house_id,
      message: briefing(c, assessments[c.house_id]?.data, houses.value.find((h) => h.id === c.house_id)?.notes ?? '', settings, t, locale),
    }))
    Object.assign(briefStatus, { status: 'done', error: '' })
  }

  // Mission Day: one private team-leader link per approved crew (backend/lambda/org.py), added to each briefing.
  const missionStarted = computed(() => briefings.value.some((b) => b.message.includes('#/f/')))
  async function startMission() {
    await save() // the server builds the links from the saved operation
    if (!opId.value || saving.status === 'error') return
    const { links } = await orgApi<{ links: Record<string, string> }>('mission_start', { id: opId.value })
    const label = i18n.global.t('wa.mission')
    briefings.value = briefings.value.map((b) => {
      const token = links[crewKey(b)]
      if (!token) return b
      const line = `📲 ${label}: ${fieldUrl(token)}`
      return { ...b, message: /📲 .*#\/f\/[0-9a-f]+/.test(b.message) ? b.message.replace(/📲 .*#\/f\/[0-9a-f]+/, line) : `${b.message}\n\n${line}` }
    })
    await save()
  }

  async function ask(question: string) {
    chat.value.push({ role: 'user', content: question })
    chat.value = chat.value.slice(-21) // the backend accepts at most 21 turns, starting with the user
    try {
      const answer = await api<string>('chat', {
        messages: chat.value, crew_plan: JSON.stringify(plan.value), job_cards: JSON.stringify(assessedList.value),
        safety: 'Hazards are listed inside each job card.', roster: roster.value, rules: rulesForAi.value, ...(sop.value ? { sop: sop.value } : {}),
        settings: { max_crew_size: settings.max_crew_size }, // the backend counts places per crew (backend/lambda/summary.py)
      }, lang.value)
      chat.value.push({ role: 'assistant', content: answer })
    } catch (e) {
      chat.value.pop()
      throw e
    }
  }

  function startNew(name = '') {
    resetResults()
    houses.value = []
    roster.value = ''
    rules.value = ''
    Object.assign(settings, { ...SUNDAY, date: today() })
    sopOff.value = false
    opId.value = null
    opName.value = name
    offlineAt.value = 0
  }

  const status = computed(() => (briefings.value.length ? 'briefed' : approved.value.length ? 'approved' : plan.value ? 'planned' : assessedList.value.length ? 'assessed' : 'draft'))

  // Save to the organisation: photos go to private S3 first, then the operation (without photo bytes) to DynamoDB.
  // A save asked for while one is running is queued, so no change (e.g. an approval) is ever dropped.
  let saveAgain = false
  async function save(): Promise<void> {
    if (saving.status === 'running') { saveAgain = true; return }
    Object.assign(saving, { status: 'running', error: '' })
    try {
      const missing = houses.value.filter((h) => !h.photoKey)
      if (missing.length) {
        const { uploads } = await orgApi<{ uploads: PhotoUpload[] }>('photo_upload', { count: missing.length })
        await Promise.all(missing.map(async (h, i) => {
          if (!h.photoData) h.photoData = await toJpegBase64(await fetch(h.photoUrl).then((r) => r.blob()))
          await uploadPhoto(uploads[i], h.photoData)
          h.photoKey = uploads[i].key
        }))
      }
      const { id } = await orgApi<{ id: string }>('save', { kind: 'op', id: opId.value ?? undefined, name: opName.value || 'Untitled operation', data: snapshot() })
      opId.value = id
      Object.assign(saving, { status: 'done', at: Date.now() })
      keepOffline()
    } catch (e) {
      Object.assign(saving, { status: 'error', error: (e as Error).message })
      toastError((e as Error).message)
    }
    if (saveAgain) { saveAgain = false; await save() }
  }

  // The operation as plain data. Saved operations keep photos in S3; the demo autosave keeps them inline (photoData).
  function snapshot(withPhotos = false) {
    return {
      houses: houses.value.map(({ id, notes, photoName, photoKey, credit, photoData, photoUrl }) =>
        ({ id, notes, photoName, photoKey, credit, ...(withPhotos ? { photoData, photoUrl: /^(blob|data|https?):/.test(photoUrl) ? '' : photoUrl } : {}) })),
      roster: roster.value, rules: rules.value, settings: { ...settings }, language: lang.value, // saved as typed; other_needs travel in settings
      assessments: Object.fromEntries(Object.entries(assessments).filter(([, a]) => a.data).map(([k, a]) => [k, a.data])),
      plan: plan.value, approved: approved.value, briefings: briefings.value, status: status.value,
      ...(withPhotos ? { sop: sop.value } : {}),
    }
  }

  function restore(d: Record<string, any>, urls: Record<string, string> = {}) {
    houses.value = (d.houses ?? []).map((h: HouseInput) => ({
      ...h, photoData: h.photoData ?? '', photoUrl: urls[h.photoKey ?? ''] || h.photoUrl || (h.photoData ? `data:image/jpeg;base64,${h.photoData}` : ''),
    }))
    roster.value = d.roster ?? ''
    rules.value = d.rules ?? ''
    Object.assign(settings, d.settings ?? {})
    for (const [k, a] of Object.entries(d.assessments ?? {})) assessments[k] = { status: 'done', data: a as Assessment }
    plan.value = d.plan ?? null
    if (plan.value) job.status = 'done'
    approved.value = d.approved ?? []
    briefings.value = d.briefings ?? []
    if (briefings.value.length) briefStatus.status = 'done'
    if (d.sop) sop.value = d.sop
  }

  // shortcut: only the last opened operation is kept on the device; keep more if team leaders juggle several houses offline
  function keepOffline() {
    if (!opId.value) return
    const copy = (withPhotos: boolean) => ({ op: { id: opId.value!, name: opName.value, data: snapshot(withPhotos), at: Date.now() } })
    const full = copy(true)
    remember(full)
    if (recall().op?.at !== full.op.at) remember(copy(false)) // too big with photos: keep the text only
  }

  async function open(id: string) {
    startNew()
    let op: { id: string; name: string; data: Record<string, any> }
    try {
      op = await orgApi('get', { kind: 'op', id })
    } catch (e) {
      const saved = recall().op
      if (!(e instanceof OfflineError) || saved?.id !== id) throw e
      restore(saved.data)
      opId.value = saved.id
      opName.value = saved.name
      offlineAt.value = saved.at
      return
    }
    const keys = (op.data.houses ?? []).map((h: HouseInput) => h.photoKey).filter(Boolean)
    const { urls } = keys.length ? await orgApi<{ urls: Record<string, string> }>('photo_urls', { keys }) : { urls: {} as Record<string, string> }
    restore(op.data, urls)
    opId.value = op.id
    opName.value = op.name
    keepOffline()
  }

  return {
    sop, sopOff,
    opId, opName, saving, offlineAt, status, save, open, startNew, snapshot, restore,
    houses, roster, rules, settings, lang, assessments, job, plan, approved, briefings, briefStatus, chat,
    assessedList, allAssessed, approvedCrews, crewKey, crewTitle: (c: { crew: string; house_id: string }) => crewTitle(c, i18n.global.t('wa.team')),
    addPhotos, removeHouse, loadDemo, resetResults, assessAll, assessOne, buildPlan, replan, toggleApprove, writeBriefings, ask, missionStarted, startMission,
  }
})
