import type { Assessment, Crew, Settings } from './types'

// WhatsApp briefing for one approved crew, built from the job card and crew plan the AI already made.
// Code lays it out, so every message has the same clear sections; the safety lines are fixed wording per hazard type.
export type T = (key: string, args?: Record<string, unknown>) => string
const ROLES = ['team leader', 'first aider', 'electrician', 'driver']
// SOP section numbers as plain numbers: "§3.2" -> "3.2", "1" -> "1.0"
export const sectionLabel = (id: string) => { const s = String(id).trim().replace(/^§\s*/, ''); return /^\d+$/.test(s) ? `${s}.0` : s }
const firstClause = (s: string) => s.split(/[;.]\s/)[0].trim()
// A roster role in the page language when it is one of the four the app knows; anything else as typed
export const roleLabel = (r: string, t: T) => { const k = ROLES.find((x) => r.toLowerCase().includes(x)); return k ? t(`wa.role.${k.replace(' ', '_')}`) : r }

export function briefing(crew: Crew, card: Assessment | undefined, notes: string, s: Settings, t: T, locale: string): string {
  const place = (notes.split(';')[1] ?? '').trim() // house notes: "B1 ; Kg Contoh Baru, 200 m from Surau ; ..."
  const village = place.split(',')[0].trim()
  const day = new Date(`${s.date}T00:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' })
  const leader = crew.members.find((m) => /team leader/i.test(m.role))?.name ?? t('wa.leader')
  const role = (r: string) => (ROLES.some((x) => r.toLowerCase().includes(x)) ? ` (${roleLabel(r, t)})` : '')
  // one line per hazard type, keeping the first (Map would keep the last)
  const hazards = (card?.hazards ?? []).filter((z, i, all) => all.findIndex((y) => y.category === z.category) === i)

  const out = [`*🏠 ${t('wa.house').toUpperCase()} ${crew.house_id}${village ? ` · ${village}` : ''}*`]
  if (place) out.push(`📍 ${place}`)
  out.push(`🗓️ ${day} · ${s.start}–${s.end}`)
  out.push('', `*👥 ${t('wa.crew')}*`, ...crew.members.map((m) => `• ${m.name}${role(m.role)}`))
  if (card?.tasks.length) out.push('', `*✅ ${t('wa.tasks')}*`, ...card.tasks.slice(0, 5).map((x, i) => `${i + 1}. ${x}`))
  if (card?.tools.length) out.push('', `*🧰 ${t('wa.bring')}*`, ...card.tools.slice(0, 8).map((x) => `• ${x}`))
  out.push('', `*⛔ ${t('wa.dont')}*`)
  if (!hazards.length) out.push(`• ${t('wa.noHazard')}`)
  for (const z of hazards) {
    out.push(`• ${t(`wa.hazard.${z.category}`)}`)
    if (z.hand_off_to) out.push(`  → ${firstClause(z.hand_off_to)}${z.sop_section ? ` (SOP ${sectionLabel(z.sop_section)})` : ''}`)
  }
  out.push('', t('wa.end', { leader }))
  return out.join('\n')
}
