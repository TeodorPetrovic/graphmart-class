<script setup lang="ts" generic="Row extends object">
/**
 * A plain HTML table. Cells print `row[key]`; a slot named after the key replaces one cell.
 * Numbers go in `align: 'right'` columns so their digits line up. On a narrow screen each row
 * becomes a block of labelled values, so no column is cut off; a cell marked `data-empty` is left out there.
 */
defineProps<{
  columns: { key: string; label: string; align?: 'right' }[]
  rows: Row[]
  rowKey?: (row: Row, index: number) => string | number
  empty?: string
}>()
defineSlots<Record<string, (props: { row: Row }) => unknown>>()
const cell = (row: Row, key: string) => (row as Record<string, unknown>)[key]
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-sm max-sm:block">
      <thead class="max-sm:sr-only">
        <tr class="border-b border-line text-xs text-ink-muted">
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            class="px-2 pb-2 font-medium first:pl-0 last:pr-0"
            :class="column.align === 'right' ? 'text-right' : 'text-left'"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-line max-sm:block">
        <tr v-for="(row, index) in rows" :key="rowKey ? rowKey(row, index) : index" class="max-sm:block max-sm:py-2.5">
          <td
            v-for="(column, position) in columns"
            :key="column.key"
            class="px-2 py-2.5 align-top first:pl-0 last:pr-0 max-sm:flex max-sm:justify-between max-sm:gap-4 max-sm:px-0 max-sm:py-0.5 max-sm:has-[[data-empty]]:hidden"
            :class="[
              column.align === 'right' ? 'text-right tabular-nums sm:whitespace-nowrap' : '',
              position === 0 ? 'max-sm:font-medium' : '',
            ]"
          >
            <span v-if="position && column.label" class="shrink-0 text-ink-muted sm:hidden" aria-hidden="true">
              {{ column.label }}
            </span>
            <div class="min-w-0 break-words max-sm:ml-auto max-sm:first:ml-0">
              <slot :name="column.key" :row="row">{{ cell(row, column.key) }}</slot>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-if="!rows.length" class="py-6 text-center text-sm text-ink-muted">{{ empty ?? 'Nothing to show.' }}</p>
  </div>
</template>
