<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { isSignedIn } from '../../lib/auth'
import { askToSaveDemo } from '../../lib/demoSave'
import Icon from '../Icon.vue'

// End of the demo: keep this plan in an account. Sign-in (or sign-up) comes first; AppShell then saves it.
const router = useRouter()
const name = ref('')
const signedIn = ref(false)
const needName = ref(false)
onMounted(async () => { signedIn.value = await isSignedIn() })
function save() {
  if (!name.value.trim()) { needName.value = true; document.getElementById('save-demo-name')?.focus(); return }
  askToSaveDemo(name.value.trim())
  router.push(signedIn.value ? '/app' : '/login')
}
</script>

<template>
  <section class="card-accent relative overflow-hidden rounded-[2rem] p-6 shadow-xl md:p-10" aria-labelledby="h-save-demo">
    <!-- a soft ring behind the text, so the card reads as something new after the chat -->
    <span class="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full border-[28px] border-white/10" aria-hidden="true" />
    <div class="relative grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
      <div>
        <p class="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide"><Icon name="spark" :size="14" />{{ $t('saveDemo.badge') }}</p>
        <h2 id="h-save-demo" class="mt-4 text-2xl font-extrabold leading-tight tracking-normal md:text-3xl">{{ $t('saveDemo.title') }}</h2>
        <ul class="mt-5 space-y-2.5">
          <li v-for="(x, i) in ($tm('saveDemo.perks') as string[])" :key="i" class="flex items-start gap-2.5">
            <span class="grid size-6 shrink-0 place-items-center rounded-full bg-white text-[#9A2F24]"><Icon name="check" :size="14" /></span>{{ $rt(x) }}
          </li>
        </ul>
      </div>
      <form class="rounded-3xl bg-white p-5 text-[#1F1A17] shadow-lg" @submit.prevent="save">
        <label class="block text-sm font-bold">{{ $t('saveDemo.name') }}
          <input id="save-demo-name" v-model="name" maxlength="120" :aria-invalid="needName && !name.trim()" aria-describedby="save-demo-need" :placeholder="$t('inputs.opNamePlaceholder')" class="mt-1.5 min-h-12 w-full rounded-xl border bg-[#FBF6F2] px-3 font-normal" :class="needName && !name.trim() ? 'border-2 border-[#B42318]' : 'border-[#E5D5CB]'" />
        </label>
        <p v-if="needName && !name.trim()" id="save-demo-need" class="mt-1.5 text-sm font-semibold text-[#B42318]" role="alert">{{ $t('saveDemo.needName') }}</p>
        <button class="btn-primary mt-4 min-h-12 w-full text-base" ><Icon name="cloud" />{{ signedIn ? $t('saveDemo.saveSignedIn') : $t('saveDemo.save') }}</button>
        <p class="mt-3 text-center text-xs text-[#5E524A]">{{ $t('saveDemo.note') }}</p>
      </form>
    </div>
  </section>
</template>
