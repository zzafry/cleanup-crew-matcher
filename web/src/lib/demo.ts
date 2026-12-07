import type { Settings } from './types'

// M1 demo sets. Files live in web/public/demo/ (credits for real photos: public/demo/real/CREDITS.md).
// The demo roster's availability is written for Sundays: the demo uses the next Sunday (today if it is Sunday),
// so its date is never in the past.
export function nextSunday(from = new Date()) {
  const d = new Date(from)
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7))
  return d.toLocaleDateString('en-CA')
}

export const SUNDAY: Settings = {
  date: '2026-11-15', start: '08:00', end: '12:00', min_age: 18, exact_age_required: true, max_crew_size: 5,
  required_roles: ['team leader', 'first aider'], other_needs: [], structural_not_ready: true, electrical_needs_electrician: true, bulky_needs_vehicle: true,
}

const CC_BY_SA_4 = 'CC BY-SA 4.0'
export const DEMO_SETS = {
  kampung: {
    houses: [
      { id: 'B1', file: 'ai/B1.jpg', notes: 'B1 ; Kg Contoh Baru, 200 m from Surau Contoh Baru ; double-storey terrace, ground floor flooded ; young family with a 6-month-old baby ; mud in the living room, wet carpet and rattan chairs to remove' },
      { id: 'B2', file: 'ai/B2.jpg', notes: 'B2 ; Kg Contoh Baru, 500 m from Surau Contoh Baru ; old wooden house on stilts ; retired teacher living alone, walks with a stick ; clean the main room and kitchen' },
      { id: 'B3', file: 'ai/B3.jpg', notes: 'B3 ; Taman Contoh Permai, 3 km from Surau Contoh Baru ; single-storey link house ; couple and teenage son ; kitchen and back room muddy, switchboard got wet, residents want the power back on today' },
      { id: 'B4', file: 'ai/B4.jpg', notes: 'B4 ; Kg Contoh Baru, 800 m from Surau Contoh Baru ; single-storey brick house ; family of 4 ; porch and yard covered with broken furniture, a damaged mattress and rubbish bags' },
    ],
  },
  real: {
    houses: [
      { id: 'R1', file: 'real/R1.jpg', credit: `Photo: Abdul Hanif Arromy, Wikimedia Commons, ${CC_BY_SA_4}`, notes: 'R1 ; Kg Contoh Seberang, 400 m from Surau Contoh Baru ; single-storey brick house ; elderly couple ; mud and debris in the front yard and living room ; structure checked by the district engineer: no damage' },
      { id: 'R2', file: 'real/R2.jpg', credit: `Photo: Ceball1923, Wikimedia Commons, ${CC_BY_SA_4}`, notes: 'R2 ; Kg Contoh Baru, 250 m from Surau Contoh Baru ; single-storey house ; family with a toddler ; yard still flooded, debris and rubbish around the house' },
      { id: 'R3', file: 'real/R3.jpg', credit: 'Photo: Ab Rahman, Wikimedia Commons, CC BY-SA 3.0', notes: 'R3 ; Kg Contoh Air, 2 km from Surau Contoh Baru ; wooden house on stilts over water ; fisherman family of 5 ; roof thatch damaged, walkway planks loose' },
    ],
  },
} as const

export type DemoSet = keyof typeof DEMO_SETS
