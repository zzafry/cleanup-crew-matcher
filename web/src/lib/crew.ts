// "Crew B1" for house B1 reads as "Crew B1", not "Crew B1 · B1"; the house is added only when the crew name lacks it.
export function crewTitle(c: { crew: string; house_id: string }) {
  if (!c.crew || c.crew === '-') return c.house_id
  const id = c.house_id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const namesHouse = new RegExp(`(^|[^a-z0-9])${id}($|[^a-z0-9])`, 'i').test(c.crew) // whole id: "Crew B10" does not name B1
  return namesHouse ? c.crew : `${c.crew} · ${c.house_id}`
}
