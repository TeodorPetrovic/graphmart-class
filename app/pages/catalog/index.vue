<script setup lang="ts">
import type { ProductSearchResponse } from '#shared/types/api'
import type { LocationQueryRaw } from 'vue-router'
import { formatPrice } from '#shared/utils/demo'
import { useCategories } from '~/composables/useCategories'
import { useQuery } from '@tanstack/vue-query'

const ANY = '__any'
const FILTER_KEYS = ['q', 'categoryId', 'brand', 'minPrice', 'maxPrice', 'attr']

const route = useRoute()
const router = useRouter()
const filtersOpen = ref(false)
const { query: categoryQuery, tree } = useCategories()

const text = (value: unknown) => String(value ?? '')
const toEuros = (value: unknown) => {
  const cents = Number(value)
  return value === undefined || value === null || !Number.isFinite(cents) ? '' : String(cents / 100)
}
const toCents = (euros: string) => (euros === '' ? '' : String(Math.round(Number(euros) * 100)))

const values = computed(() => ({
  categoryId: text(route.query.categoryId) || ANY,
  brand: text(route.query.brand) || ANY,
  minPrice: toEuros(route.query.minPrice),
  maxPrice: toEuros(route.query.maxPrice),
}))
const term = computed(() => text(route.query.q))
const page = computed(() => Math.max(1, Number(route.query.page ?? 1) || 1))
const attrs = computed(() => [route.query.attr ?? []].flat().map(String))
const query = computed(() => ({ ...route.query, attr: attrs.value }))

const productQuery = useQuery(() => ({
  queryKey: ['products', query.value],
  queryFn: () => $fetch<ProductSearchResponse>('/api/catalog/products', { query: query.value }),
}))

const sorts = computed(() => [
  { label: term.value ? 'Relevance' : 'Default order', value: 'relevance' },
  { label: 'Price, low to high', value: 'price_asc' },
  { label: 'Price, high to low', value: 'price_desc' },
  { label: 'Best rated', value: 'rating' },
  { label: 'Newest', value: 'newest' },
])

function update(patch: Record<string, string | number | string[]>) {
  const next: LocationQueryRaw = { ...route.query, page: 1, ...patch }
  const kept = Object.entries(next).filter(
    ([key, value]) =>
      // An empty attribute list turns into an empty string here and is dropped with the other blanks.
      value !== undefined && String(value) !== '' && value !== ANY && !(key === 'page' && value === 1),
  )
  return router.replace({ query: Object.fromEntries(kept) })
}
function setPage(value: number) {
  const { page: _previous, ...rest } = route.query
  router.push({ query: value > 1 ? { ...rest, page: value } : rest })
  window.scrollTo({ top: 0 })
}
function setPrice(min: string, max: string) {
  update({ minPrice: toCents(min), maxPrice: toCents(max) })
  filtersOpen.value = false
}
function clearFilters() {
  router.replace({ query: route.query.sort ? { sort: route.query.sort } : {} })
  filtersOpen.value = false
}
function toggleAttr(item: string) {
  update({ attr: attrs.value.includes(item) ? attrs.value.filter((a) => a !== item) : [...attrs.value, item] })
}

const categories = computed(() => [
  { label: 'All categories', value: ANY },
  ...flattenCategories(tree.value).map(({ node, depth }) => ({ label: node.name, value: String(node.id), depth })),
])
const brands = computed(() => [
  { label: 'Any brand', value: ANY },
  ...(productQuery.data.value?.facets.brands ?? []).map((facet) => ({
    label: `${facet.value} (${facet.count})`,
    value: facet.value,
  })),
])
const filterProps = computed(() => ({
  values: values.value,
  categories: categories.value,
  brands: brands.value,
  attributes: productQuery.data.value?.facets.attributes ?? [],
  selected: attrs.value,
  categoryError: categoryQuery.isError.value ? 'Could not load categories' : undefined,
}))

const selected = computed(() => findCategory(tree.value, Number(route.query.categoryId)))
const title = computed(() => {
  if (term.value) return `Search results for “${term.value}”`
  return selected.value?.category.name ?? 'All products'
})
const crumbs = computed(() => {
  if (!selected.value) return [{ label: term.value ? 'Search' : 'All products' }]
  return [
    { label: 'Categories', to: '/categories' },
    ...[...selected.value.ancestors, selected.value.category].map((node) => ({
      label: node.name,
      to: `/categories/${node.id}`,
    })),
    { label: term.value ? 'Search' : 'All products' },
  ]
})
const total = computed(() => productQuery.data.value?.total)
const countLabel = computed(() =>
  total.value === undefined ? undefined : `${formatCount(total.value)} ${total.value === 1 ? 'product' : 'products'}`,
)

const chips = computed(() => {
  const list: { label: string; patch: Record<string, string | string[]> }[] = []
  if (term.value) list.push({ label: `Search: ${term.value}`, patch: { q: '' } })
  if (route.query.categoryId)
    list.push({ label: selected.value?.category.name ?? 'Unknown category', patch: { categoryId: '', attr: [] } })
  if (route.query.brand) list.push({ label: text(route.query.brand), patch: { brand: '' } })
  if (route.query.minPrice)
    list.push({ label: `From ${formatPrice(Number(route.query.minPrice))}`, patch: { minPrice: '' } })
  if (route.query.maxPrice)
    list.push({ label: `Up to ${formatPrice(Number(route.query.maxPrice))}`, patch: { maxPrice: '' } })
  for (const attr of attrs.value) {
    const [key = '', value = ''] = attr.split(':')
    list.push({
      label: `${attributeLabel(key)}: ${attributeValue(value)}`,
      patch: { attr: attrs.value.filter((other) => other !== attr) },
    })
  }
  return list
})
const activeFilterCount = computed(() => FILTER_KEYS.filter((key) => key !== 'q' && route.query[key]).length)

const items = computed(() => (productQuery.data.value?.items ?? []).map((product) => ({ product })))
</script>

<template>
  <div class="space-y-4">
    <ShopPageHeader :title="title" :crumbs="crumbs" :note="countLabel" />

    <div class="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside class="hidden rounded-md border border-line bg-surface p-4 lg:block">
        <h2 class="mb-4 text-base font-semibold">Filters</h2>
        <ShopFilters id-prefix="side" v-bind="filterProps" @change="update" @price="setPrice" @toggle="toggleAttr" />
      </aside>

      <div class="min-w-0 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <UiButton
            variant="outline"
            class="bg-surface lg:hidden"
            :aria-expanded="filtersOpen"
            @click="filtersOpen = true"
          >
            <UIcon name="i-lucide-sliders-horizontal" class="size-4" aria-hidden="true" />
            Filters
            <span v-if="activeFilterCount" class="tabular-nums">({{ activeFilterCount }})</span>
          </UiButton>
          <div class="hidden lg:block">
            <InsightFeatureInsight feature="search" :trace="productQuery.data.value?.trace" />
          </div>
          <UiSelect
            :model-value="String(route.query.sort ?? 'relevance')"
            :items="sorts"
            aria-label="Sort products"
            class="ml-auto w-48"
            @update:model-value="update({ sort: String($event) })"
          />
        </div>

        <ul v-if="chips.length" class="flex flex-wrap items-center gap-2" aria-label="Active filters">
          <li v-for="chip in chips" :key="chip.label">
            <UiButton
              variant="secondary"
              size="sm"
              :aria-label="`Remove filter ${chip.label}`"
              @click="update(chip.patch)"
            >
              {{ chip.label }}
              <UIcon name="i-lucide-x" class="size-3.5" aria-hidden="true" />
            </UiButton>
          </li>
          <li>
            <UiButton variant="link" size="sm" class="text-accent" @click="clearFilters">Clear all</UiButton>
          </li>
        </ul>

        <ShopGridSkeleton v-if="productQuery.isPending.value" narrow />
        <ShopErrorAlert
          v-else-if="productQuery.isError.value"
          :error="productQuery.error.value"
          :on-retry="() => productQuery.refetch()"
        />
        <template v-else-if="productQuery.data.value">
          <ShopProductGrid v-if="items.length" :items="items" narrow />
          <UiEmpty
            v-else-if="total"
            title="This page is past the last result"
            description="There are fewer pages than the address asks for."
          >
            <UiButton variant="outline" size="sm" @click="setPage(1)">Go to the first page</UiButton>
          </UiEmpty>
          <UiEmpty v-else title="No products found" description="Try another search term or remove a filter.">
            <UiButton v-if="chips.length" variant="outline" size="sm" @click="clearFilters">
              Show all products
            </UiButton>
          </UiEmpty>

          <UiPagination
            v-if="total && total > productQuery.data.value.pageSize"
            :page="page"
            :total="total"
            :per-page="productQuery.data.value.pageSize"
            class="pt-3"
            @update:page="setPage"
          />
        </template>
      </div>
    </div>

    <UiSheet v-model:open="filtersOpen" title="Filters">
      <div class="space-y-4 overflow-y-auto px-4 pb-6 pt-12">
        <h2 class="text-base font-semibold">Filters</h2>
        <ShopFilters id-prefix="drawer" v-bind="filterProps" @change="update" @price="setPrice" @toggle="toggleAttr" />
        <UiButton class="w-full" @click="filtersOpen = false">
          {{ countLabel ? `Show ${countLabel}` : 'Show products' }}
        </UiButton>
      </div>
    </UiSheet>
  </div>
</template>
