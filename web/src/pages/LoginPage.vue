<script setup lang="ts">
import { Authenticator, AuthenticatorSignUpFormFields, useAuthenticator } from '@aws-amplify/ui-vue'
import '@aws-amplify/ui-vue/styles.css'
import { I18n } from 'aws-amplify/utils'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import PasswordRules from '../components/PasswordRules.vue'
import SiteHeader from '../components/SiteHeader.vue'
import { authReady } from '../lib/auth'
import '../lib/amplify' // configures Amplify for the Authenticator
import { toastError } from '../lib/toast'

// M4: Amplify's sign-in / sign-up / forgot-password screens (sign-up needs no emailed code: infra presignup trigger).
const router = useRouter()
const auth = useAuthenticator()
watch(() => auth.authStatus, (s) => s === 'authenticated' && router.replace('/app'), { immediate: true })

// Amplify's own labels, in Bahasa Melayu when the page is in BM.
I18n.putVocabulariesForLanguage('ms', {
  'Sign In': 'Log Masuk', 'Sign in': 'Log masuk', 'Signing in': 'Sedang log masuk', 'Create Account': 'Cipta Akaun',
  'Creating Account': 'Sedang mencipta akaun', Email: 'E-mel', 'Enter your Email': 'Masukkan e-mel anda', Password: 'Kata laluan',
  'Enter your Password': 'Masukkan kata laluan anda', 'Confirm Password': 'Sahkan kata laluan', 'Please confirm your Password': 'Sahkan kata laluan anda',
  'Forgot your password?': 'Lupa kata laluan?', 'Reset your password': 'Tetapkan semula kata laluan', 'Reset your Password': 'Tetapkan semula kata laluan',
  'Send code': 'Hantar kod', Sending: 'Sedang menghantar', 'Back to Sign In': 'Kembali ke Log Masuk', Code: 'Kod', 'Enter your code': 'Masukkan kod anda',
  'New password': 'Kata laluan baharu', Submit: 'Hantar', Submitting: 'Sedang menghantar', 'Resend Code': 'Hantar semula kod',
  'Show password': 'Tunjuk kata laluan', 'Hide password': 'Sembunyi kata laluan', 'Your passwords must match': 'Kata laluan mesti sama',
  'Incorrect username or password.': 'E-mel atau kata laluan salah.', 'User already exists': 'Akaun dengan e-mel ini sudah wujud',
})
const { t, locale, tm, rt } = useI18n()
watch(locale, (l) => I18n.setLanguage(l), { immediate: true })
const perks = computed(() => (tm('account.perks') as Parameters<typeof rt>[0][]).map((x) => rt(x)))
const ICONS = ['users', 'shield', 'cloud']
// The password being typed in Amplify's form (read from its input events), for the live checklist
const password = ref('')
const onInput = (e: Event) => { const el = e.target as HTMLInputElement; if (el.name === 'password') password.value = el.value }
const newPasswordStep = computed(() => auth.route === 'confirmResetPassword' || auth.route === 'forceNewPassword')
watch(() => auth.route, () => (password.value = ''))
// Without the Cognito IDs at build time (lib/auth.ts) Amplify is never configured, and its screens would fail
// with "No AmplifyContext available" — an error for developers, not for coordinators. Say it plainly instead.
onMounted(() => { if (!authReady) toastError(t('toast.authOff')) })
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader wide />
  <div class="kampung-skyline pointer-events-none fixed inset-x-0 bottom-0 z-0" aria-hidden="true" />
  <main class="relative z-10 mx-auto grid max-w-[1280px] items-center gap-10 px-3.5 pb-16 pt-4 sm:px-7 md:grid-cols-[1fr_minmax(0,440px)] md:pt-12">
    <section>
      <p class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-strong"><Icon name="spark" :size="16" />{{ $t('account.eyebrow') }}</p>
      <h1 class="mt-4 max-w-[18ch] text-4xl font-extrabold leading-[1.05] tracking-normal md:text-5xl">{{ $t('account.signInTitle') }}</h1>
      <p class="mt-4 max-w-[52ch] text-lg text-ink">{{ $t('account.signInLead') }}</p>
      <ul class="mt-6 space-y-3">
        <li v-for="(p, i) in perks" :key="p" class="flex items-start gap-3">
          <span class="grid size-9 shrink-0 place-items-center rounded-md bg-surface-solid text-accent-strong shadow-sm"><Icon :name="ICONS[i]" :size="18" /></span>
          <span class="pt-1.5">{{ p }}</span>
        </li>
      </ul>
      <RouterLink to="/demo" class="mt-7 inline-flex items-center gap-1.5 font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:decoration-accent-strong">{{ $t('account.noAccount') }}<Icon name="right" :size="16" /></RouterLink>
    </section>
    <div v-if="!authReady" class="usa-alert usa-alert--error order-first rounded-lg md:order-none" role="alert">
      <div class="usa-alert-title">{{ $t('account.authOffTitle') }}</div>
      <p>{{ $t('account.authOffLead') }}</p>
      <RouterLink to="/demo" class="btn-primary mt-4">{{ $t('tryDemo') }}<Icon name="right" :size="16" /></RouterLink>
    </div>
    <div v-else class="auth-card glass order-first rounded-lg md:order-none">
      <Authenticator :key="locale" :sign-up-attributes="['email']" :login-mechanisms="['email']" @input.capture="onInput">
        <template #sign-up-fields>
          <AuthenticatorSignUpFormFields />
          <PasswordRules :password="password" />
        </template>
      </Authenticator>
      <PasswordRules v-if="newPasswordStep" :password="password" class="px-7 pb-6 sm:px-8" />
    </div>
  </main>
  </div>
</template>

<style>
/* Restyle Amplify's screens with the warm-glass tokens (its own theme is teal with square fields). */
.auth-card [data-amplify-authenticator] {
  --amplify-colors-font-primary: var(--ink);
  --amplify-colors-font-secondary: var(--muted);
  --amplify-colors-font-interactive: var(--accent-strong);
  --amplify-colors-border-primary: var(--line);
  --amplify-colors-background-primary: transparent;
  --amplify-fonts-default-variable: var(--font-sans);
  --amplify-fonts-default-static: var(--font-sans);
  --amplify-components-authenticator-router-border-width: 0;
  --amplify-components-authenticator-router-box-shadow: none;
  --amplify-components-authenticator-router-background-color: transparent;
  --amplify-components-authenticator-form-padding: 1.5rem 1.75rem 1.75rem;
  --amplify-components-fieldcontrol-border-radius: 12px;
  --amplify-components-button-border-radius: 12px;
  display: block;
}
.auth-card [data-amplify-container] { width: 100%; max-width: none; }
.auth-card [data-amplify-router] { border: 0; background: transparent; box-shadow: none; }

/* tabs: a pill switch like the language toggle */
.auth-card .amplify-tabs__list { margin: 1.25rem 1.75rem 0; padding: 4px; gap: 4px; border: 0; border-radius: 999px; background: var(--surface-solid); box-shadow: 0 1px 2px rgb(30 30 30 / 0.06); }
.auth-card .amplify-tabs__item { flex: 1; padding: 0.55rem 0.5rem; white-space: nowrap; border: 0; border-radius: 999px; color: var(--muted); font-weight: 600; background: transparent; transition: color 0.15s; }
.auth-card .amplify-tabs__item:hover, .auth-card .amplify-tabs__item:focus-visible { color: var(--ink); background: transparent; }
.auth-card .amplify-tabs__item.amplify-tabs__item--active { background: var(--ink); color: var(--canvas); }
.auth-card .amplify-tabs__panel { padding: 0; }

/* fields */
.auth-card .amplify-label { color: var(--ink); font-weight: 600; font-size: 0.875rem; }
.auth-card .amplify-input, .auth-card .amplify-field__show-password {
  min-height: 2.75rem; color: var(--ink); background: var(--canvas); border: 1px solid var(--line); font-size: 1rem;
}
.auth-card .amplify-input::placeholder { color: var(--muted); opacity: 0.8; }
.auth-card .amplify-input:focus { border-color: var(--accent-strong); box-shadow: 0 0 0 3px var(--accent-soft); }
.auth-card .amplify-field__show-password { border-left: 0; color: var(--muted); }
.auth-card .amplify-field__show-password:hover { color: var(--ink); background: var(--canvas); }
.auth-card .amplify-text--error, .auth-card .amplify-field__error-message { color: var(--bad); }
.auth-card .amplify-alert--error { background: var(--bad-soft); color: var(--bad); border-radius: 12px; }

/* buttons */
.auth-card [data-amplify-authenticator] .amplify-button--primary {
  min-height: 2.75rem; border: 0; background: var(--accent-strong); color: var(--on-accent); font-weight: 600;
}
.auth-card .amplify-button--primary:hover { background: var(--accent); }
.auth-card .amplify-button--primary:focus { box-shadow: 0 0 0 3px var(--accent-soft); }
.auth-card .amplify-button--link { color: var(--accent-strong); font-weight: 600; background: transparent; }
.auth-card .amplify-button--link:hover { background: var(--accent-soft); color: var(--accent-strong); }
.auth-card .amplify-heading { color: var(--ink); }
.auth-card [data-amplify-footer] { padding-bottom: 1.25rem; }
</style>
