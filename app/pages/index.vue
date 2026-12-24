<script setup lang="ts">
import type { ProductSearchResponse } from '#shared/types/api'
import { useCategories } from '~/composables/useCategories'
import { useQuery } from '@tanstack/vue-query'

const { query: categories, tree } = useCategories()
const products = useQuery({
  queryKey: ['home-products'],
  queryFn: () => $fetch<ProductSearchResponse>('/api/catalog/products', { query: { sort: 'rating', pageSize: 8 } }),
})

const productItems = computed(() => (products.data.value?.items ?? []).map((product) => ({ product })))
</script>

<template>
  <div class="space-y-8">
    <h1 class="sr-only">GraphMart</h1>

    <section aria-labelledby="home-categories" class="space-y-3">
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="home-categories" class="text-lg font-semibold">Shop by category</h2>
        <NuxtLink to="/categories" class="gm-focus rounded-sm text-sm text-accent hover:underline">
          All categories
        </NuxtLink>
      </div>
      <ShopErrorAlert
        v-if="categories.isError.value"
        :error="categories.error.value"
        :on-retry="() => categories.refetch()"
      />
      <ul v-else class="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4">
        <template v-if="categories.isPending.value">
          <UiSkeleton v-for="index in 4" :key="index" class="h-28" />
        </template>
        <li v-for="category in tree" :key="category.id">
          <NuxtLink
            :to="`/categories/${category.id}`"
            class="gm-focus flex h-full items-center gap-3 rounded-md border border-line bg-surface p-3 hover:border-accent"
          >
            <ShopCategoryImage :category="category" />
            <span class="min-w-0">
              <span class="block font-semibold text-ink">{{ category.name }}</span>
              <span class="line-clamp-2 text-xs text-ink-muted">
                {{ category.children.map((child) => child.name).join(', ') }}
              </span>
              <span class="mt-1 block text-xs tabular-nums text-ink-muted">
                {{ formatCount(category.productCount) }} products
              </span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section aria-labelledby="home-top" class="space-y-3">
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="home-top" class="text-lg font-semibold">Top rated</h2>
        <NuxtLink to="/catalog?sort=rating" class="gm-focus rounded-sm text-sm text-accent hover:underline">
          See all
        </NuxtLink>
      </div>
      <ShopGridSkeleton v-if="products.isPending.value" />
      <ShopErrorAlert
        v-else-if="products.isError.value"
        :error="products.error.value"
        :on-retry="() => products.refetch()"
      />
      <ShopProductGrid v-else-if="productItems.length" :items="productItems" />
      <UiEmpty v-else title="No products" description="There are no products to show." />
    </section>

    <section aria-labelledby="home-recommended" class="space-y-3">
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="home-recommended" class="text-lg font-semibold">Recommended for you</h2>
        <NuxtLink to="/recommendations" class="gm-focus rounded-sm text-sm text-accent hover:underline">
          All recommendations
        </NuxtLink>
      </div>
      <ShopRecommendationPanel
        strategy="social"
        description="Bought by people you follow."
        empty-title="Nothing in your network yet"
        empty="Follow people to see their purchases here."
        :limit="4"
        compact
      />
    </section>
  </div>
</template>
