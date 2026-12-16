#!/usr/bin/env node
// Profile pictures for the 18 demo volunteers (web/public/demo/roster_B.csv) -> web/public/demo/crew/W01..W18.svg
//
// Drawn with DiceBear's "Open Peeps" style (Pablo Stanley, CC0 1.0): no attribution needed, no real person's face put
// on a fictional volunteer, and small enough that the service worker can keep all 18 on the device. The app's build
// CSP is `img-src 'self' data: blob:`, so these are fetched once at build time and committed, never at runtime.
//
// Each volunteer's parts are pinned rather than seeded at random: random seeds gave angry and monster faces, and put
// the same hair on the two people the duplicate check is meant to tell apart (W04 Nadia and W10 Nadia R.).
//
// Run: node scripts/make-crew-avatars.mjs      (add --force to redraw files that already exist)

import { mkdir, writeFile, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../web/public/demo/crew')
const API = 'https://api.dicebear.com/9.x/open-peeps/svg'
const force = process.argv.includes('--force')

// skin: Open Peeps' five tones, spread across the roster's Malay, Chinese and Indian names
const [LIGHT, TAN, BROWN, DEEP] = ['ffdbb4', 'edb98a', 'd08b5b', 'ae5d29']
// hair, also the accent on a hijab or a hat. Left to the seed it draws from a list with ginger and pink in it, which
// put ginger hair on Jason and Tan; pinned, it separates the three hijab wearers and ages Rosnah and Tan.
const [BLACK, DARK, GRAY, WARM, PINK] = ['2c1b18', '4a312c', 'e8e1e1', 'd6b370', 'f59797']
// soft tints, so an avatar reads as a face and not as a block of colour at 34 px
const BG = ['f1e4d8', 'dfe7e2', 'd9e3ec', 'ece0ef', 'f6e3d7', 'e3e8d9']

/** @type {{id: string, name: string, head: string, hair: string, face: string, skinColor: string, clothingColor: string, facialHair?: string, accessories?: string}[]} */
const CREW = [
  { id: 'W01', name: 'Syafiq', head: 'short1', hair: BLACK, face: 'smile', skinColor: TAN, clothingColor: '8fa7df' },
  { id: 'W02', name: 'Grace', head: 'mediumStraight', hair: BLACK, face: 'smileBig', skinColor: LIGHT, clothingColor: '78e185' },
  { id: 'W03', name: 'Azman', head: 'short3', hair: DARK, face: 'calm', skinColor: BROWN, clothingColor: 'ffcf77', facialHair: 'moustache2' },
  { id: 'W04', name: 'Nadia', head: 'hijab', hair: PINK, face: 'smile', skinColor: TAN, clothingColor: 'e279c7' },
  { id: 'W05', name: 'Rosnah', head: 'hijab', hair: GRAY, face: 'calm', skinColor: BROWN, clothingColor: '9ddadb' },
  { id: 'W06', name: 'Ahmad', head: 'short2', hair: BLACK, face: 'cheeky', skinColor: TAN, clothingColor: 'fdea6b' },
  { id: 'W07', name: 'Kavitha', head: 'longBangs', hair: BLACK, face: 'smileBig', skinColor: DEEP, clothingColor: 'e78276' },
  { id: 'W08', name: 'Jason', head: 'short4', hair: BLACK, face: 'smile', skinColor: LIGHT, clothingColor: '9ddadb' },
  // a full beard and a blue shirt, so W09 is not W03 at 34 px: the demo turns on their electrician licences, Azman's
  // current and Farid's expired, and a coordinator has to see which man a crew got
  { id: 'W09', name: 'Farid', head: 'short5', hair: DARK, face: 'calm', skinColor: BROWN, clothingColor: '8fa7df', facialHair: 'full2' },
  { id: 'W10', name: 'Nadia R.', head: 'long', hair: BLACK, face: 'smile', skinColor: TAN, clothingColor: '78e185' },
  { id: 'W11', name: 'Hakim', head: 'flatTop', hair: BLACK, face: 'smile', skinColor: BROWN, clothingColor: 'e78276' },
  { id: 'W12', name: 'Mei Xin', head: 'bun', hair: BLACK, face: 'cute', skinColor: LIGHT, clothingColor: '9ddadb' },
  { id: 'W13', name: 'Rahman', head: 'hatBeanie', hair: DARK, face: 'calm', skinColor: BROWN, clothingColor: 'ffcf77', facialHair: 'moustache9' },
  { id: 'W14', name: 'Siti Aminah', head: 'hijab', hair: WARM, face: 'smile', skinColor: TAN, clothingColor: 'e78276' },
  { id: 'W15', name: 'Daniel', head: 'medium1', hair: DARK, face: 'smile', skinColor: LIGHT, clothingColor: '8fa7df' },
  { id: 'W16', name: 'Tan', head: 'grayShort', hair: GRAY, face: 'calm', skinColor: LIGHT, clothingColor: '9ddadb', accessories: 'glasses2' },
  { id: 'W17', name: 'Priyanka', head: 'bun2', hair: BLACK, face: 'smileBig', skinColor: DEEP, clothingColor: 'e279c7' },
  { id: 'W18', name: 'Lutfi', head: 'medium2', hair: BLACK, face: 'smile', skinColor: TAN, clothingColor: '78e185', accessories: 'glasses4' },
]

function url(person, i) {
  const q = new URLSearchParams({
    seed: person.id, // only decides the parts left unpinned
    head: person.head,
    headContrastColor: person.hair,
    face: person.face,
    skinColor: person.skinColor,
    clothingColor: person.clothingColor,
    backgroundColor: BG[i % BG.length],
    backgroundType: 'solid',
    radius: '50', // a circle on its own too, not only where the page clips it
    maskProbability: '0', // a face mask hides the face at avatar size
    facialHair: person.facialHair ?? 'chin',
    facialHairProbability: person.facialHair ? '100' : '0',
    accessories: person.accessories ?? 'glasses',
    accessoriesProbability: person.accessories ? '100' : '0',
  })
  return `${API}?${q}`
}

const exists = (p) => access(p).then(() => true, () => false)

await mkdir(OUT, { recursive: true })
let drawn = 0
for (const [i, person] of CREW.entries()) {
  const file = resolve(OUT, `${person.id}.svg`)
  if (!force && (await exists(file))) { console.log(`skip  ${person.id}.svg (exists)`); continue }
  const res = await fetch(url(person, i))
  if (!res.ok) throw new Error(`${person.id} (${person.name}): ${res.status} ${res.statusText}`)
  const svg = await res.text()
  if (!svg.startsWith('<svg')) throw new Error(`${person.id} (${person.name}): the answer is not an SVG`)
  await writeFile(file, svg)
  drawn++
  console.log(`write ${person.id}.svg  ${person.name.padEnd(12)} ${(svg.length / 1024).toFixed(1)} KB`)
}
console.log(`\n${drawn} drawn, ${CREW.length - drawn} skipped -> web/public/demo/crew/`)
