// Switches for modules whose pages or buttons can be hidden (docs/v2/PLAN.md). Off = hidden.
// Modules without a switch here are always on (M3, M7-M10); voice (M8) and the briefing image (M11) were not built.
export const features = {
  demo: true, // M1
  accounts: true, // M4
  rosterImport: true, // M5
  signupLink: true, // M5
  sop: true, // M6
} as const

export type Feature = keyof typeof features
export const isOn = (f?: Feature) => !f || features[f]
