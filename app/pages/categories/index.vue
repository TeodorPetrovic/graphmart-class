<script setup lang="ts">
import { useCategories } from '~/composables/useCategories'

const { query, tree } = useCategories()
</script>

<template>
  <div class="space-y-4">
    <ShopPageHeader title="Categories" :crumbs="[{ label: 'Categories' }]" />
    <div v-if="query.isPending.value" class="grid gap-3 md:grid-cols-2" aria-busy="true">
      <UiSkeleton v-for="index in 4" :key="index" class="h-64" />
    </div>
    <ShopErrorAlert v-else-if="query.isError.value" :error="query.error.value" :on-retry="() => query.refetch()" />
    <UiEmpty v-else-if="!tree.length" title="No categories" description="There are no categories to show." />
    <div v-else class="space-y-3">
      <section v-for="root in tree" :key="root.id" class="rounded-md border border-line bg-surface p-4">
        <div class="flex items-center gap-3">
          <ShopCategoryImage :category="root" />
          <div>
            <h2 class="text-lg font-semibold">
              <NuxtLink :to="`/categories/${root.id}`" class="gm-focus rounded-sm hover:text-accent">
                {{ root.name }}
              </NuxtLink>
            </h2>
            <p class="text-sm tabular-nums text-ink-muted">{{ formatCount(root.productCount) }} products</p>
          </div>
        </div>
        <ul class="mt-4 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-3 lg:grid-cols-4">
          <li v-for="group in root.children" :key="group.id" class="min-w-0">
            <NuxtLink
              :to="`/categories/${group.id}`"
              class="gm-focus block rounded-sm text-sm font-semibold hover:text-accent"
            >
              {{ group.name }}
              <span class="font-normal tabular-nums text-ink-muted">({{ formatCount(group.productCount) }})</span>
            </NuxtLink>
            <ul class="mt-1">
              <li v-for="row in flattenCategories(group.children)" :key="row.node.id">
                <NuxtLink
                  :to="`/categories/${row.node.id}`"
                  class="gm-focus block rounded-sm py-1 text-sm text-ink-muted hover:text-accent"
                  :style="{ paddingLeft: `${row.depth * 12}px` }"
                >
                  {{ row.node.name }}
                </NuxtLink>
              </li>
            </ul>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
