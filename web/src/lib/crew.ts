// "Crew B1" for house B1 reads as "Team B1", not "Crew B1 · B1"; the house is added only when the name lacks it.
// The AI names them "Crew ..."; the page says "Team" so nobody reads "crews ready" as single people.
export function crewTitle(c: { crew: string; house_id: string }, team = 'Team') {
  if (!c.crew || c.crew === '-') return c.house_id
  const name = c.crew.replace(/^(crew|krew|team|pasukan)\b/i, team)
  const id = c.house_id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const namesHouse = new RegExp(`(^|[^a-z0-9])${id}($|[^a-z0-9])`, 'i').test(name) // whole id: "Team B10" does not name B1
  return namesHouse ? name : `${name} · ${c.house_id}`
}

// A team leader's Mission Day link (FieldPage); hash routes, so it works on S3 + CloudFront without rewrites
export const fieldUrl = (token: string) => `${location.origin}${location.pathname}#/f/${token}`

// The 18 volunteers of the demo roster (public/demo/roster_B.csv). Each has a drawn profile picture in
// public/demo/crew/, redrawn by scripts/make-crew-avatars.mjs.
const DEMO_CREW = new Map(Object.entries({
  W01: 'Syafiq', W02: 'Grace', W03: 'Azman', W04: 'Nadia', W05: 'Rosnah', W06: 'Ahmad',
  W07: 'Kavitha', W08: 'Jason', W09: 'Farid', W10: 'Nadia R.', W11: 'Hakim', W12: 'Mei Xin',
  W13: 'Rahman', W14: 'Siti Aminah', W15: 'Daniel', W16: 'Tan', W17: 'Priyanka', W18: 'Lutfi',
}))
const plainName = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim() // "Nadia R." and "Nadia R" are one person

// The picture file for a crew member, relative to the app's base URL, or '' to fall back to initials. The id alone is
// not enough: a real organisation's roster may also start at W01, and its W01 must not get a stranger's face. '' for
// everyone outside the demo roster is the point, not a gap.
export function crewPhoto(id: string, name: string) {
  const key = id.trim().toUpperCase()
  const demo = DEMO_CREW.get(key)
  return demo && plainName(demo) === plainName(name) ? `demo/crew/${key}.svg` : ''
}

