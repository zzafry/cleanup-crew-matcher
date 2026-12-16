<script setup lang="ts">
import { computed, h } from 'vue'
import { useI18n } from 'vue-i18n'

type Kind = 'yes' | 'partial' | 'no'
const KINDS: Kind[] = ['yes', 'partial', 'no']

const { t, tm, rt } = useI18n()
type Msg = Parameters<typeof rt>[0]

const cols = computed(() => (tm('landing.compare.cols') as Msg[]).map((x) => rt(x)))

/** One row: the capability, then four short cells, each with its own yes/partly/no mark. */
const rows = computed(() =>
  (tm('landing.compare.rows') as Record<'f' | 'k' | 'us' | 'a' | 'b' | 'c', Msg>[]).map((r) => {
    const marks = rt(r.k).split(',').map((s) => s.trim())
    return {
      f: rt(r.f),
      cells: (['us', 'a', 'b', 'c'] as const).map((key, i) => ({
        key,
        text: rt(r[key]),
        kind: (KINDS.includes(marks[i] as Kind) ? marks[i] : 'no') as Kind,
      })),
    }
  }),
)

const SHAPES: Record<Kind, ReturnType<typeof h>[]> = {
  yes: [
    h('circle', { cx: 8, cy: 8, r: 7, fill: 'currentColor' }),
    h('path', { d: 'M5 8.2 7.1 10.3 11.2 5.8', fill: 'none', stroke: 'var(--surface)', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
  ],
  partial: [
    h('circle', { cx: 8, cy: 8, r: 7, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    h('path', { d: 'M8 1a7 7 0 0 1 0 14Z', fill: 'currentColor' }),
  ],
  no: [
    h('circle', { cx: 8, cy: 8, r: 7, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    h('path', { d: 'M5.3 5.3 10.7 10.7', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
  ],
}

/** The yes/partly/no mark, with the word itself available to screen readers. */
const Mark = (props: { kind: Kind }) =>
  h('span', { class: 'cmp-mark', 'data-kind': props.kind }, [
    h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, SHAPES[props.kind]),
    h('span', { class: 'sr-only' }, `${t(`landing.compare.legend.${props.kind}`)}.`),
  ])
</script>

<template>
  <section id="compare" class="scroll-mt-16 border-b border-line bg-canvas py-14 md:py-18" aria-labelledby="h-compare">
    <div class="mx-auto max-w-[1280px] px-4 sm:px-7">
      <div class="reveal mb-7 max-w-[56ch]">
        <h2 id="h-compare" class="text-[clamp(1.6rem,3vw,2.2rem)] font-bold leading-tight tracking-tight text-ink">
          {{ $t('landing.compare.title') }}
        </h2>
        <p class="mt-3 text-base text-[var(--ink-2)]">{{ $t('landing.compare.lead') }}</p>
      </div>

      <!-- Wide screens: one table, our column highlighted -->
      <div class="reveal hidden md:block" style="--d: 80ms;">
        <table class="cmp-table">
          <caption class="sr-only">{{ $t('landing.compare.title') }}</caption>
          <thead>
            <tr>
              <th scope="col" class="cmp-feature-head">{{ $t('landing.compare.feature') }}</th>
              <th v-for="(c, i) in cols" :key="c" scope="col" :class="['cmp-col-head', { 'is-us': i === 0 }]">{{ c }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.f">
              <th scope="row" class="cmp-feature">{{ row.f }}</th>
              <td v-for="(cell, i) in row.cells" :key="cell.key" :class="['cmp-cell', { 'is-us': i === 0 }]">
                <Mark :kind="cell.kind" />
                <span>{{ cell.text }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Phones: one card per capability, ours first -->
      <ul class="reveal grid gap-3.5 md:hidden" style="--d: 80ms;">
        <li v-for="row in rows" :key="row.f" class="rounded-md border border-line bg-surface p-4">
          <h3 class="text-[1.02rem] font-bold leading-snug text-ink" style="font-family: var(--font-display)">{{ row.f }}</h3>
          <dl class="mt-3 grid gap-2">
            <div v-for="(cell, i) in row.cells" :key="cell.key" :class="['cmp-m-row', { 'is-us': i === 0 }]">
              <dt class="flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-wide" :class="i === 0 ? 'text-accent-strong' : 'text-muted'">
                <Mark :kind="cell.kind" />
                <span>{{ cols[i] }}</span>
              </dt>
              <dd class="pl-[26px] text-[0.9rem] leading-snug text-[var(--ink-2)]">{{ cell.text }}</dd>
            </div>
          </dl>
        </li>
      </ul>

      <!-- What we do not do, and where the competitor column comes from -->
      <div class="reveal mt-7 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-line pt-6">
        <p class="max-w-[72ch] text-sm leading-relaxed text-muted">{{ $t('landing.compare.note') }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cmp-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
}
.cmp-feature-head,
.cmp-col-head {
  padding: 11px 14px;
  vertical-align: bottom;
  border-bottom: 2px solid var(--ink);
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--ink);
}
.cmp-feature-head {
  width: 26%;
  color: var(--muted);
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.cmp-col-head.is-us {
  border-bottom-color: var(--accent);
  color: var(--accent-strong);
  background: var(--accent-soft);
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
}
.cmp-feature {
  padding: 15px 14px;
  vertical-align: middle;
  border-bottom: 1px solid var(--line);
  font-family: var(--font-display);
  font-size: 0.97rem;
  font-weight: 700;
  color: var(--ink);
}
.cmp-cell {
  display: table-cell;
  padding: 15px 14px;
  vertical-align: middle;
  border-bottom: 1px solid var(--line);
  font-size: 0.9rem;
  line-height: 1.4;
  color: var(--ink-2);
}
.cmp-cell.is-us {
  background: var(--accent-soft);
  color: var(--ink);
  font-weight: 600;
}
.cmp-table tbody tr:last-child .cmp-cell.is-us {
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}
.cmp-mark {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
}
.cmp-mark svg { width: 15px; height: 15px; }
.cmp-mark[data-kind='yes'] { color: var(--ok); }
.cmp-mark[data-kind='partial'] { color: var(--warn); }
.cmp-mark[data-kind='no'] { color: var(--muted); }
.cmp-cell .cmp-mark { float: left; margin: 1px 7px 0 0; }
.cmp-cell > span:last-child { display: block; overflow: hidden; }
.cmp-m-row.is-us {
  border-left: 3px solid var(--accent);
  padding-left: 9px;
  margin-left: -12px;
}
</style>
