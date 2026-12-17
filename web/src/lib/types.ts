export type Lang = 'English' | 'Malay'

export interface Settings {
  date: string; start: string; end: string; min_age: number; exact_age_required: boolean; max_crew_size: number
  required_roles: string[]; other_needs?: string[]; state?: string; district?: string; structural_not_ready: boolean; electrical_needs_electrician: boolean; bulky_needs_vehicle: boolean
}

export interface HouseInput { id: string; notes: string; photoName: string; photoData: string; photoUrl: string; credit?: string; photoKey?: string }

export interface Hazard { category: 'electrical' | 'structural' | 'gas' | 'health'; certainty: 'possible' | 'reported'; seen_or_reported: string; why_it_matters: string; hand_off_to: string; sop_section?: string; sop_quote?: string }
export interface Assessment {
  house_id: string; area: string; photo: string; seen_in_photo: string; from_notes: string; tasks: string[]; tools: string[]
  crew_size_hours: string; bulky_waste: boolean; bulky_items: string; priority: 'High' | 'Medium' | 'Low'; priority_reason: string; hazards: Hazard[]
}

export interface VolunteerCheck { id: string; name: string; can_be_assigned: boolean; needs_question: string | null; counts_as: string[]; vehicle: string; reasons: string[] }
export interface CodeCheck { check: string; pass: boolean; note: string }
export interface Crew {
  crew: string; house_id: string; day: string; status: 'ready' | 'not_ready'; transport: string; missing: string
  members: { id: string; name: string; role: string }[]; code_checks: CodeCheck[]
  changed?: boolean // M9: set on a re-plan when the crew differs from the plan before
}
export interface Plan {
  volunteer_checks: VolunteerCheck[]; possible_duplicates: string[][]; crews: Crew[]; gaps: { house_id: string; what_is_needed: string }[]
  model: string; fallback_reason: string | null; seconds: number
  replan?: { instruction: string; summary: string }
}
export interface Briefing { crew: string; house_id: string; message: string }
export interface Sop {
  title: string
  sections: { id: string; title: string; text: string }[] // M6
  chapters?: { id: string; title: string }[] // optional chapter headings (2.0 ...), when the source SOP has them
  pdfUrl?: string // original PDF when it is bundled with the app (demo sample)
}
export interface ChatMsg { role: 'user' | 'assistant'; content: string }

// Mission Day (backend/lambda/org.py): one approved crew's live record, as the board and the team-leader link see it
export type LiveStatus = 'not_started' | 'on_site' | 'done' | 'need_help'
export interface HazardCheck {
  at: number; note: string; severity: 'stop_work' | 'caution'; category: string; action: string; call: string
  sop_section: string; sop_quote: string; by_ai: boolean; floor?: string
}
export interface LiveCrew {
  crew_id: string; status: LiveStatus; status_at: number; updated: number; expires: number
  snapshot: { crew: string; house_id: string; day: string; area: string; tasks: string[]; tools: string[]; hazards: Hazard[]; members: { id: string; name: string; role: string }[] }
  people: Record<string, { in?: number; out?: number }>
  hazards: HazardCheck[]
  token?: string // the board only
}
