<script setup lang="ts">
import { ref } from 'vue'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'

const op = useOperation()
const copied = ref('')
async function copy(key: string, text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = key
  setTimeout(() => (copied.value = ''), 1500)
}
</script>

<template>
  <div class="space-y-5">
    <p v-if="!op.approvedCrews.length" class="glass rounded-3xl p-5 text-sm text-muted">{{ $t('brief.none') }}</p>
    <div class="grid gap-5 md:grid-cols-2">
      <article v-for="b in op.briefings" :key="b.crew + b.house_id" class="glass rounded-3xl p-5">
        <h3 class="font-bold">{{ op.crewTitle(b) }}</h3>
        <pre class="mt-3 whitespace-pre-wrap rounded-2xl bg-surface-solid p-4 font-sans text-sm shadow-sm">{{ b.message }}</pre>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn-ghost" @click="copy(b.crew + b.house_id, b.message)"><Icon name="copy" />{{ copied === b.crew + b.house_id ? $t('copied') : $t('copy') }}</button>
          <a class="btn bg-[#128C7E] text-white hover:bg-[#0E6F64]" :href="`https://wa.me/?text=${encodeURIComponent(b.message)}`" target="_blank" rel="noopener"><Icon name="send" />{{ $t('brief.wa') }}</a>
        </div>
        <p class="mt-2 text-xs text-muted">{{ $t('brief.waHint') }}</p>
      </article>
    </div>
    <div class="action-bar sm:mr-auto"><!-- centred: the bar already has ml-auto -->
      <p v-if="op.briefStatus.status === 'error'" class="w-full px-2 text-sm font-semibold text-bad" role="alert">{{ op.briefStatus.error }}</p>
      <RouterLink v-if="op.briefings.length" :to="{ query: { step: 5 } }" class="btn-primary px-7 text-base"><Icon name="chat" />{{ $t('brief.toAsk') }}</RouterLink>
      <button v-else class="btn-primary px-7 text-base" :disabled="!op.approvedCrews.length || op.briefStatus.status === 'running'" @click="op.writeBriefings()">
        <Icon name="spark" />{{ op.briefStatus.status === 'running' ? $t('chat.thinking') : $t('brief.write', { n: op.approvedCrews.length }) }}
      </button>
    </div>
  </div>
</template>
