<script setup lang="ts">
import type { CategoryNode } from '#shared/types/api'

defineProps<{ category: CategoryNode }>()
</script>

<template>
  <UiDropdownMenuSub v-if="category.children.length">
    <UiDropdownMenuSubTrigger class="w-full justify-between gap-4">
      {{ category.name }}
    </UiDropdownMenuSubTrigger>
    <UiDropdownMenuSubContent>
      <UiDropdownMenuItem as-child>
        <NuxtLink :to="`/categories/${category.id}`">All {{ category.name }}</NuxtLink>
      </UiDropdownMenuItem>
      <UiDropdownMenuSeparator />
      <ShopCategoryMenuItem v-for="child in category.children" :key="child.id" :category="child" />
    </UiDropdownMenuSubContent>
  </UiDropdownMenuSub>
  <UiDropdownMenuItem v-else as-child>
    <NuxtLink :to="`/categories/${category.id}`">{{ category.name }}</NuxtLink>
  </UiDropdownMenuItem>
</template>
