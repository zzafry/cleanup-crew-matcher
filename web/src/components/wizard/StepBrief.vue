<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toastError } from '../../lib/toast'
import { useOperation } from '../../stores/operation'

const op = useOperation()
const { t } = useI18n()
const copied = ref('')
async function copy(key: string, text: string) {
  // the clipboard can be refused by the browser, and does not exist at all on an insecure origin
  try { await navigator.clipboard.writeText(text) } catch { toastError(t('toast.copyFailed')); return }
  copied.value = key
  setTimeout(() => (copied.value = ''), 1500)
}
</script>

<template>
  <div class="space-y-6">
    <p v-if="!op.approvedCrews.length" class="rounded-lg border border-line bg-surface p-5 text-sm text-muted">{{ $t('brief.none') }}</p>
    <div class="grid gap-6 md:grid-cols-2">
      <article v-for="b in op.briefings" :key="b.crew + b.house_id" class="wa-phone">
        <div class="wa-phone-head">
          <div>
            <strong class="block text-sm" style="font-family: var(--font-display)">{{ op.crewTitle(b) }}</strong>
            <span class="text-xs opacity-85">{{ $t('brief.waHint') }}</span>
          </div>
          <span class="text-xs opacity-90">WhatsApp</span>
        </div>
        <div class="wa-chat-body">
          <div class="wa-bubble">
            <pre class="whitespace-pre-wrap font-sans text-sm leading-relaxed">{{ b.message }}</pre>
          </div>
        </div>
        <div class="wa-actions">
          <a
            class="btn flex-1 border-[#117A6E] bg-[#117A6E] text-white hover:brightness-95"
            :href="`https://wa.me/?text=${encodeURIComponent(b.message)}`"
            target="_blank"
            rel="noopener"
          >{{ $t('brief.wa') }}</a>
          <button class="btn-ghost" @click="copy(b.crew + b.house_id, b.message)">
            {{ copied === b.crew + b.house_id ? $t('copied') : $t('copy') }}
          </button>
        </div>
      </article>
    </div>

    <div class="action-bar sm:mr-auto">
      <p v-if="op.briefStatus.status === 'error'" class="w-full px-2 text-sm font-semibold text-bad" role="alert">{{ op.briefStatus.error }}</p>
      <RouterLink v-if="op.briefings.length" :to="{ query: { step: 5 } }" class="btn-primary px-7 text-base">{{ $t('brief.toAsk') }}</RouterLink>
      <button v-else class="btn-primary px-7 text-base" :disabled="!op.approvedCrews.length || op.briefStatus.status === 'running'" @click="op.writeBriefings()">
        {{ op.briefStatus.status === 'running' ? $t('chat.thinking') : $t('brief.write', { n: op.approvedCrews.length }) }}
      </button>
    </div>
  </div>
</template>
