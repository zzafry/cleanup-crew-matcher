<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import SiteHeader from '../components/SiteHeader.vue'
import { api } from '../lib/api'

// M5: the public volunteer sign-up form (no account). Entries wait for a coordinator's approval.
const token = String(useRoute().params.token)
const SKILLS = ['team leader (trained)', 'first aider', 'electrician', 'driver', 'cleaning', 'cooking', 'heavy lifting']
const TRANSPORT = ['none', 'public', 'motorbike', 'car', 'van', 'lorry']
const org = ref('')
const state = ref<'loading' | 'form' | 'sent' | 'invalid'>('loading')
const error = ref('')
const busy = ref(false)
const f = reactive({ name: '', age: null as number | null, skills: [] as string[], other: '', certificate: '', transport: 'none', seats: 0,
  available: '', area: '', phone: '', consent: false, website: '' })

onMounted(async () => {
  try { org.value = (await api<{ org: string }>('signup_info', { token }, 'English')).org; state.value = 'form' } catch (e) { error.value = (e as Error).message; state.value = 'invalid' }
})
async function send() {
  busy.value = true
  error.value = ''
  try {
    await api('signup_submit', { token, form: { ...f, age: Number(f.age), seats: Number(f.seats) || 0 } }, 'English')
    state.value = 'sent'
  } catch (e) { error.value = (e as Error).message }
  busy.value = false
}
const field = 'mt-1 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 font-normal text-ink'
</script>

<template>
  <div><!-- one root element, so page transitions can animate it -->
  <SiteHeader />
  <main class="mx-auto max-w-2xl px-4 pb-16">
    <p v-if="state === 'loading'" class="glass rounded-3xl p-6 text-muted">{{ $t('inputs.loading') }}</p>
    <section v-else-if="state === 'invalid'" class="glass rounded-3xl p-7">
      <h1 class="text-2xl font-bold">{{ $t('join.invalidTitle') }}</h1>
      <p class="mt-2 text-muted">{{ error }}</p>
    </section>
    <section v-else-if="state === 'sent'" class="glass rounded-3xl p-7 text-center">
      <span class="mx-auto grid size-14 place-items-center rounded-full bg-ok-soft text-ok"><Icon name="check" :size="28" /></span>
      <h1 class="mt-4 text-2xl font-bold">{{ $t('join.thanks') }}</h1>
      <p class="mt-2 text-muted">{{ $t('join.thanksLead', { org }) }}</p>
    </section>

    <form v-else class="glass space-y-5 rounded-3xl p-6 md:p-8" @submit.prevent="send">
      <header>
        <p class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-strong"><Icon name="users" :size="16" />{{ org }}</p>
        <h1 class="mt-3 text-3xl font-extrabold tracking-normal">{{ $t('join.title') }}</h1>
        <p class="mt-2 text-muted">{{ $t('join.lead', { org }) }}</p>
      </header>

      <div class="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <label class="block text-sm font-semibold">{{ $t('join.name') }}<input v-model="f.name" required maxlength="80" autocomplete="name" :class="field" /></label>
        <label class="block text-sm font-semibold">{{ $t('join.age') }}<input v-model.number="f.age" required type="number" min="13" max="100" inputmode="numeric" :class="field" /></label>
      </div>

      <fieldset>
        <legend class="text-sm font-semibold">{{ $t('join.skills') }}</legend>
        <div class="mt-2 flex flex-wrap gap-2">
          <label v-for="s in SKILLS" :key="s" class="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm"
                 :class="f.skills.includes(s) ? 'border-accent-strong bg-accent-soft font-semibold' : 'border-line bg-canvas'">
            <input v-model="f.skills" type="checkbox" :value="s" class="size-4 accent-[var(--accent-strong)]" />{{ $t(`join.skill.${SKILLS.indexOf(s)}`) }}
          </label>
        </div>
        <label class="mt-3 block text-sm font-semibold">{{ $t('join.other') }}<input v-model="f.other" maxlength="80" :placeholder="$t('join.otherPh')" :class="field" /></label>
      </fieldset>

      <label class="block text-sm font-semibold">{{ $t('join.cert') }}<input v-model="f.certificate" maxlength="120" :placeholder="$t('join.certPh')" :class="field" /></label>

      <div class="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <label class="block text-sm font-semibold">{{ $t('join.transport') }}
          <select v-model="f.transport" :class="field"><option v-for="tr in TRANSPORT" :key="tr" :value="tr">{{ $t(`join.tr.${tr}`) }}</option></select>
        </label>
        <label class="block text-sm font-semibold">{{ $t('join.seats') }}<input v-model.number="f.seats" type="number" min="0" max="20" inputmode="numeric" :disabled="['none', 'public', 'motorbike'].includes(f.transport)" :class="field" /></label>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block text-sm font-semibold">{{ $t('join.available') }}<input v-model="f.available" required maxlength="80" :placeholder="$t('join.availablePh')" :class="field" /></label>
        <label class="block text-sm font-semibold">{{ $t('join.area') }}<input v-model="f.area" maxlength="80" :placeholder="$t('join.areaPh')" :class="field" /></label>
      </div>

      <label class="block text-sm font-semibold">{{ $t('join.phone') }}<input v-model="f.phone" type="tel" maxlength="20" autocomplete="tel" placeholder="012-345 6789" :class="field" />
        <span class="mt-1 block text-xs font-normal text-muted">{{ $t('join.phoneHint') }}</span>
      </label>
      <!-- honeypot: hidden from people, bots fill it in -->
      <input v-model="f.website" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[9999px] size-px opacity-0" />

      <label class="flex gap-3 rounded-2xl bg-surface-solid p-4 text-sm shadow-sm">
        <input v-model="f.consent" type="checkbox" required class="mt-0.5 size-5 shrink-0 accent-[var(--accent-strong)]" />{{ $t('join.consent', { org }) }}
      </label>
      <p v-if="error" class="text-sm font-semibold text-bad" role="alert">{{ error }}</p>
      <button class="btn-primary w-full text-base" :disabled="busy || !f.consent">{{ busy ? $t('join.sending') : $t('join.send') }}</button>
    </form>
  </main>
  </div>
</template>
