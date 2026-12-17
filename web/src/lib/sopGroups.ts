import type { Sop } from './types'

// Turn an SOP's flat numbered sections (1, 2.1, 2.2, 3.1 ... 8) into chapters 1.0-8.0 for the
// Contents outline and the reader. Numbering stays exactly as stored: citations use the section id.
export interface SopClause { id: string; label: string; title: string; text: string }
export interface SopChapter { key: string; label: string; title: string; heading: SopClause | null; clauses: SopClause[] }

export const cleanId = (id: string) => String(id ?? '').trim().replace(/^§\s*/, '')
export const clauseLabel = (id: string) => { const s = cleanId(id); return /^\d+$/.test(s) ? `${s}.0` : s }

export function groupSop(sop: Sop | null | undefined): SopChapter[] {
  if (!sop?.sections?.length) return []
  const titles = new Map((sop.chapters ?? []).map((c) => [cleanId(c.id), String(c.title ?? '').trim()]))
  const out: SopChapter[] = []
  const byKey = new Map<string, SopChapter>()
  for (const raw of sop.sections) {
    const id = cleanId(raw.id)
    const major = id.match(/^\d+/)?.[0] ?? id
    const label = /^\d+$/.test(major) ? `${major}.0` : major
    const key = major || id
    const clause: SopClause = { id, label: /^\d+$/.test(id) ? `${id}.0` : id, title: raw.title ?? '', text: String(raw.text ?? '') }
    let ch = byKey.get(key)
    if (!ch) {
      ch = { key, label, title: titles.get(major) ?? titles.get(label) ?? '', heading: null, clauses: [] }
      byKey.set(key, ch)
      out.push(ch)
    }
    // A section numbered exactly like its chapter (1, 1.0, 2.0 ...) is the chapter heading; its text is the intro.
    if (id === major || id === `${major}.0`) {
      ch.heading = clause
      if (!ch.title) ch.title = clause.title
    } else {
      ch.clauses.push(clause)
    }
  }
  return out
}

// Clauses shown under an expanded chapter in the outline (all clauses, plus the heading when it has sub-clauses).
export const outlineClauses = (ch: SopChapter): SopClause[] => ch.clauses.length ? ch.clauses : (ch.heading ? [ch.heading] : [])

export function matchesQuery(ch: SopChapter, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const hay = [ch.label, ch.title, ch.heading?.title, ch.heading?.text, ...ch.clauses.flatMap((c) => [c.label, c.title, c.text])]
  return hay.some((t) => (t ?? '').toLowerCase().includes(q))
}

export function filterChapters(chapters: SopChapter[], query: string): SopChapter[] {
  const q = query.trim().toLowerCase()
  if (!q) return chapters
  return chapters.filter((ch) => matchesQuery(ch, q))
}

// Sections whose text opens with a prohibition get the amber warning treatment.
const PROHIBITION = /^(Do not\b|Never\b|Nobody\b|No one\b)/
export const isProhibition = (text: string) => PROHIBITION.test(text.trim())
export function splitLead(text: string): { lead: string; rest: string } {
  const m = text.trim().match(PROHIBITION)
  return m ? { lead: m[0], rest: text.trim().slice(m[0].length) } : { lead: '', rest: text }
}
