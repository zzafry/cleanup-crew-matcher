// "Crew B1" for house B1 reads as "Team B1", not "Crew B1 · B1"; the house is added only when the name lacks it.
// The AI names them "Crew ..."; the page says "Team" so nobody reads "crews ready" as single people.
export function crewTitle(c: { crew: string; house_id: string }, team = 'Team') {
  if (!c.crew || c.crew === '-') return c.house_id
  const name = c.crew.replace(/^(crew|krew|team|pasukan)\b/i, team)
  const id = c.house_id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const namesHouse = new RegExp(`(^|[^a-z0-9])${id}($|[^a-z0-9])`, 'i').test(name) // whole id: "Team B10" does not name B1
  return namesHouse ? name : `${name} · ${c.house_id}`
}

