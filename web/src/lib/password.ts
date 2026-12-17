// The Cognito password policy (infra/template.yaml UserPool PasswordPolicy): keep the two in step.
export const PASSWORD_RULES = [
  { key: 'length', test: (p: string) => p.length >= 10 },
  { key: 'lower', test: (p: string) => /[a-z]/.test(p) },
  { key: 'number', test: (p: string) => /[0-9]/.test(p) },
] as const

export const passwordChecks = (p: string) => PASSWORD_RULES.map((r) => ({ key: r.key, ok: r.test(p) }))
