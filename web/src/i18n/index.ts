import { createI18n } from 'vue-i18n'
import en from './en'
import ms from './ms'

const saved = (() => { try { return localStorage.getItem('ccm-lang') } catch { return null } })()
export const i18n = createI18n({ legacy: false, locale: saved === 'ms' ? 'ms' : 'en', fallbackLocale: 'en', messages: { en, ms } })
