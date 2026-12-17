import { toCsv } from './csv.ts'
import type { LiveCrew, Settings } from './types'

// Mission Day hours export (R5): one row per volunteer per house, for club certificates or a youth programme such as
// Sahabat MADANI. Built only from the live records, which hold no phone or IC numbers.
export const HOURS_HEADER = ['volunteer_id', 'name', 'role', 'house', 'team', 'time_in', 'time_out', 'hours', 'date', 'state', 'district']
// Malaysian states and federal territories, as written in Malay on both languages' forms
export const STATES = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak',
  'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya']

const clock = (sec?: number) =>
  sec ? new Date(sec * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' }) : ''
export const hours = (inAt?: number, outAt?: number) => (inAt && outAt && outAt > inAt ? String(Math.round((outAt - inAt) / 900) / 4) : '')
// A cell starting with = + - @ would run as a formula in Excel or Sheets; names come from a roster anyone can edit
const safe = (cell: string) => (/^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell)

export function hoursRows(crews: LiveCrew[], s: Partial<Settings>): string[][] {
  const rows = crews.flatMap((c) =>
    c.snapshot.members.map((m) => {
      const p = c.people[m.id] ?? {}
      return [m.id, m.name, m.role, c.snapshot.house_id, c.snapshot.crew, clock(p.in), clock(p.out), hours(p.in, p.out), s.date ?? '', s.state ?? '', s.district ?? '']
    }))
  return [HOURS_HEADER, ...rows.map((r) => r.map((x) => safe(String(x))))]
}

export const hoursCsv = (crews: LiveCrew[], s: Partial<Settings>) => toCsv(hoursRows(crews, s))
