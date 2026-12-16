// Roster CSV <-> rows, so the roster can be edited as a table while staying plain text for the AI (M5).
export const COLUMNS = ['id', 'name', 'age', 'role_or_skills', 'certificate_or_licence', 'transport', 'free_seats', 'available', 'lives_in']

export function parseCsv(text: string): string[][] {
  // Excel/Sheets often save UTF-8 CSV with a BOM. Left in place it becomes part of the first header
  // cell, so "id" no longer matches and imported row ids are mistaken for missing.
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim()))
}

export const toCsv = (rows: string[][]) =>
  rows.map((r) => r.map((c) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n') + '\n'

/** Append imported rows (in COLUMNS order) under the roster's own header. Empty, repeated or plain-number ids
 *  (a paper list's row numbers) get the next W-number. */
export function appendRows(current: string[][], imported: string[][]): string[][] {
  const header = current.length ? current[0] : COLUMNS
  const body = current.slice(1)
  const taken = new Set(body.map((r) => r[0]))
  let next = Math.max(0, ...[...taken].map((id) => Number(/^W(\d+)$/.exec(id)?.[1] ?? 0))) + 1
  for (const r of imported) {
    const row = header.map((h) => r[COLUMNS.indexOf(h)] ?? '')
    if (!row[0] || /^\d+$/.test(row[0]) || taken.has(row[0])) row[0] = `W${String(next++).padStart(2, '0')}`
    taken.add(row[0])
    body.push(row)
  }
  return [header, ...body]
}
