<script setup lang="ts">
import type { ProductSearchResponse } from '#shared/types/api'
import { useCategories } from '~/composables/useCategories'
import { useQuery } from '@tanstack/vue-query'

const PAGE_SIZE = 24
const SORTS = [
  { label: 'Default order', value: 'relevance' },
  { label: 'Price, low to high', value: 'price_asc' },
  { label: 'Price, high to low', value: 'price_desc' },
  { label: 'Best rated', value: 'rating' },
  { label: 'Newest', value: 'newest' },
]

const route = useRoute()
const router = useRouter()
const { query: categories, tree } = useCategories()

const categoryId = computed(() => Number(route.params.id))
const validId = computed(() => Number.isInteger(categoryId.value) && categoryId.value > 0)
const sort = computed(() => SORTS.find((item) => item.value === route.query.sort)?.value ?? 'relevance')
const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1))

const products = useQuery(() => {
  const query = { categoryId: categoryId.value, sort: sort.value, page: page.value, pageSize: PAGE_SIZE }
  return {
    queryKey: ['products', query],
    queryFn: () => $fetch<ProductSearchResponse>('/api/catalog/products', { query }),
    enabled: validId.value,
  }
})

const selected = computed(() => findCategory(tree.value, categoryId.value))
const crumbs = computed(() => [
  { label: 'Categories', to: '/categories' },
  ...(selected.value
    ? [...selected.value.ancestors, selected.value.category].map((node) => ({
        label: node.name,
        to: `/categories/${node.id}`,
      }))
    : [{ label: 'Not found' }]),
])
const rootNodes = computed(() => (selected.value ? [selected.value.ancestors[0] ?? selected.value.category] : []))
/** Small screens have no sidebar: offer the subcategories, or the neighbours of a last-level category. */
const chips = computed(() => {
  if (!selected.value) return []
  const { category, ancestors } = selected.value
  return category.children.length ? category.children : (ancestors.at(-1)?.children ?? [])
})
const total = computed(() => products.data.value?.total)
const countLabel = computed(() =>
  total.value === undefined ? undefined : `${formatCount(total.value)} ${total.value === 1 ? 'product' : 'products'}`,
)
const items = computed(() => (products.data.value?.items ?? []).map((product) => ({ product })))

function setSort(value: string | number) {
  router.replace({ query: value === 'relevance' ? {} : { sort: String(value) } })
}
function setPage(value: number) {
  const { page: _previous, ...rest } = route.query
  router.push({ query: value > 1 ? { ...rest, page: value } : rest })
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="space-y-4">
    <ShopGridSkeleton v-if="categories.isPending.value" />
    <ShopErrorAlert
      v-else-if="categories.isError.value"
      :error="categories.error.value"
      :on-retry="() => categories.refetch()"
    />
    <template v-else-if="!selected">
      <ShopPageHeader title="Category not found" :crumbs="crumbs" />
      <UiEmpty title="There is no such category" description="It may have been removed, or the address is wrong.">
        <UiButton to="/categories">See all categories</UiButton>
      </UiEmpty>
    </template>
    <template v-else>
      <ShopPageHeader :title="selected.category.name" :crumbs="crumbs" :note="countLabel" />

      <nav class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" aria-label="Subcategories">
        <UiButton
          v-for="node in chips"
          :key="node.id"
          :to="`/categories/${node.id}`"
          :variant="node.id === selected.category.id ? 'default' : 'secondary'"
          size="sm"
          :aria-current="node.id === selected.category.id ? 'page' : undefined"
        >
          {{ node.name }}
        </UiButton>
      </nav>

      <div class="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside class="hidden rounded-md border border-line bg-surface p-2 lg:block">
          <nav aria-label="Category tree">
            <ShopCategoryTree :nodes="rootNodes" :active-id="selected.category.id" />
          </nav>
        </aside>

        <div class="min-w-0 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <UiButton :to="`/catalog?categoryId=${selected.category.id}`" variant="outline" class="bg-surface">
              <UIcon name="i-lucide-sliders-horizontal" class="size-4" aria-hidden="true" />
              Filter
            </UiButton>
            <UiSelect
              :model-value="sort"
              :items="SORTS"
              aria-label="Sort products"
              class="w-48"
              @update:model-value="setSort"
            />
          </div>

          <ShopGridSkeleton v-if="products.isPending.value" narrow />
          <ShopErrorAlert
            v-else-if="products.isError.value"
            :error="products.error.value"
            :on-retry="() => products.refetch()"
          />
          <template v-else>
            <ShopProductGrid v-if="items.length" :items="items" narrow />
            <UiEmpty v-else title="No products" description="There are no products on this page." />
            <UiPagination
              v-if="total && total > PAGE_SIZE"
              :page="page"
              :total="total"
              :per-page="PAGE_SIZE"
              class="pt-3"
              @update:page="setPage"
            />
          </template>
        </div>
      </div>
    </template>
  </div>
</template>
