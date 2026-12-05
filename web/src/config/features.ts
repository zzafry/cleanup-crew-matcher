// One switch per module in docs/v2/PLAN.md. Off = its pages and buttons are hidden.
// Modules not built yet stay false.
export const features = {
  demo: true, // M1
  hardRules: true, // M3a (code-checked rules form in the wizard)
  sonnetPlan: false, // M3c (backend also needs FEATURES=sonnetPlan)
  accounts: false, // M4
  rosterImport: false, // M5
  signupLink: false, // M5
  sop: false, // M6
  guardrail: false, // M7
  camera: false, // M8
  voice: false, // M8
  replan: false, // M9
  export: false, // M9
  pwa: false, // M10
  briefingImage: false, // M11
} as const

export type Feature = keyof typeof features
export const isOn = (f?: Feature) => !f || features[f]
