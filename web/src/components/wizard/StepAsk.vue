<script setup lang="ts">
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { CHAT_SANITIZE } from '../../lib/markdown'
import { useOperation } from '../../stores/operation'
import Icon from '../Icon.vue'

const op = useOperation()
const { t } = useI18n()
const q = ref('')
const busy = ref(false)
const error = ref('')
const log = ref<HTMLElement>()
// AI answers use Markdown; keep only text formatting (see lib/markdown.ts) so nothing from the model can run or load.
const md = (text: string) => DOMPurify.sanitize(marked.parse(text, { async: false }), CHAT_SANITIZE)

async function send() {
  if (busy.value) return
  const question = q.value.trim()
  if (!question) { error.value = t('chat.emptyError'); return }
  if (question.length > 4000) { error.value = t('chat.tooLongError'); return }
  q.value = ''
  busy.value = true
  error.value = ''
  try { await op.ask(question) } catch (e) { error.value = (e as Error).message; q.value = question }
  busy.value = false
  await nextTick()
  log.value?.scrollTo({ top: log.value.scrollHeight })
}
</script>

<template>
  <section class="glass rounded-3xl p-5">
    <h2 class="flex items-center gap-2 text-lg font-bold"><Icon name="chat" />{{ $t('chat.title') }}</h2>
    <p class="text-sm text-muted">{{ op.plan ? $t('chat.hint') : $t('chat.needPlan') }}</p>
    <div ref="log" class="mt-4 flex max-h-[28rem] flex-col gap-3 overflow-y-auto" aria-live="polite">
      <template v-for="(m, i) in op.chat" :key="i">
        <div v-if="m.role === 'user'" class="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl bg-accent-strong px-4 py-2.5 text-sm text-on-accent">{{ m.content }}</div>
        <!-- eslint-disable-next-line vue/no-v-html -- sanitised by DOMPurify -->
        <div v-else class="md max-w-[85%] self-start rounded-2xl bg-surface-solid px-4 py-2.5 text-sm shadow-sm" v-html="md(m.content)" />
      </template>
      <div v-if="busy" class="self-start rounded-2xl bg-surface-solid px-4 py-2.5 text-sm text-muted shadow-sm">{{ $t('chat.thinking') }}</div>
    </div>
    <p v-if="error" class="mt-2 text-sm font-semibold text-bad" role="alert">{{ error }}</p>
    <form class="mt-4 flex gap-2" @submit.prevent="send">
      <input v-model="q" :disabled="!op.plan || busy" :placeholder="$t('chat.placeholder')" :aria-label="$t('chat.placeholder')"
             class="min-h-11 flex-1 rounded-xl border border-line bg-canvas px-3 text-ink" />
      <button class="btn-primary" :disabled="!op.plan || busy"><Icon name="send" />{{ $t('chat.send') }}</button>
    </form>
  </section>
</template>
