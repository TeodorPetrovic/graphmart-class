<script setup lang="ts">
import schema from '~~/database/mysql/schema.sql?raw'

/** Read from the real schema file, so the page matches the tables used in the comparisons. */
const tables = [...schema.matchAll(/CREATE TABLE (\w+) \([\s\S]*?\n\);/g)].map((match) => ({
  name: match[1]!,
  ddl: match[0],
  foreignKeys: match[0].match(/FOREIGN KEY/g)?.length ?? 0,
}))

const openName = ref('')
const open = computed(() => tables.find((table) => table.name === openName.value))
const toggle = (name: string) => (openName.value = openName.value === name ? '' : name)
</script>

<template>
  <AdminCard :title="`MySQL: ${tables.length} tables`" note="Open a table to read its definition.">
    <ul class="grid grid-cols-1 gap-2 text-sm min-[30rem]:grid-cols-2 lg:grid-cols-3">
      <li v-for="table in tables" :key="table.name">
        <button
          type="button"
          class="gm-focus flex h-full w-full flex-wrap items-baseline justify-between gap-x-2 rounded-sm border px-3 py-2 text-left"
          :class="openName === table.name ? 'border-accent bg-accent/10' : 'border-line hover:bg-canvas'"
          :aria-expanded="openName === table.name"
          aria-controls="table-definition"
          @click="toggle(table.name)"
        >
          <span class="break-all font-mono">{{ table.name }}</span>
          <span v-if="table.foreignKeys" class="text-xs text-ink-muted">
            {{ table.foreignKeys }} foreign {{ table.foreignKeys === 1 ? 'key' : 'keys' }}
          </span>
        </button>
      </li>
    </ul>
    <div v-if="open" id="table-definition" class="space-y-1">
      <h3 class="font-mono text-sm font-semibold">{{ open.name }}</h3>
      <CodeBlock :code="open.ddl" />
    </div>
  </AdminCard>
</template>
