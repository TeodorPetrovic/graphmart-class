<script setup lang="ts">
import type { CreateReviewResponse, ProductDetailResponse, ProductSummary } from '#shared/types/api'
import { formatPrice } from '#shared/utils/demo'
import { useActiveUser } from '~/composables/useActiveUser'
import { useAddToCart } from '~/composables/useAddToCart'
import { useQuery } from '@tanstack/vue-query'

const route = useRoute()
const userId = useActiveUser()
const add = useAddToCart()

const productId = computed(() => Number(route.params.id))
const validId = computed(() => Number.isInteger(productId.value) && productId.value > 0)

const productQuery = useQuery(() => ({
  queryKey: ['product', productId.value, userId.value],
  queryFn: () =>
    $fetch<ProductDetailResponse>(`/api/catalog/products/${productId.value}`, {
      query: { userId: userId.value },
    }),
  enabled: validId.value,
}))

const product = computed(() => productQuery.data.value?.product)
const notFound = computed(() => {
  const error: unknown = productQuery.error.value
  const missing = typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 404
  return !validId.value || missing
})

// The header underlines the top category this product belongs to.
const headerCategory = useState<number | null>('gm-product-category', () => null)
watch(product, (value) => (headerCategory.value = value?.categoryId ?? null), { immediate: true })

const crumbs = computed(() => [
  ...(product.value?.breadcrumbs ?? []).map((crumb) => ({ label: crumb.name, to: `/categories/${crumb.id}` })),
  { label: product.value ? productName(product.value.name) : 'Product' },
])

const reviewTrace = ref<CreateReviewResponse['trace']>()
watch(productId, () => (reviewTrace.value = undefined))

function buyNow(item: ProductSummary) {
  if (add(item) !== 'cart-full') return navigateTo('/cart')
}
</script>

<template>
  <div class="space-y-8">
    <template v-if="notFound">
      <div class="space-y-4">
        <ShopPageHeader title="Product not found" :crumbs="[{ label: 'Product not found' }]" />
        <UiEmpty title="There is no such product" description="It may have been removed, or the address is wrong.">
          <UiButton to="/catalog">See all products</UiButton>
        </UiEmpty>
      </div>
    </template>
    <div v-else-if="productQuery.isPending.value" class="grid gap-6 md:grid-cols-2" aria-busy="true">
      <span class="sr-only">Loading product</span>
      <UiSkeleton class="aspect-square w-full" />
      <div class="space-y-4">
        <UiSkeleton class="h-8 w-3/4" />
        <UiSkeleton class="h-4 w-1/3" />
        <UiSkeleton class="h-32 w-full" />
      </div>
    </div>
    <ShopErrorAlert
      v-else-if="productQuery.isError.value"
      :error="productQuery.error.value"
      :on-retry="() => productQuery.refetch()"
    />

    <template v-else-if="productQuery.data.value && product">
      <div class="space-y-4">
        <UiBreadcrumb :items="[{ label: 'Home', to: '/' }, ...crumbs]" />

        <div class="grid items-start gap-5 md:grid-cols-2">
          <figure class="rounded-md border border-line bg-white p-3 sm:p-6">
            <div class="mx-auto max-w-md">
              <ShopProductImage :product-id="product.id" :category-id="product.categoryId" />
            </div>
            <figcaption class="mt-2 text-center text-xs text-zinc-500">Representative photo</figcaption>
          </figure>

          <div class="space-y-4">
            <div class="space-y-1">
              <h1 class="text-2xl font-semibold tracking-tight text-ink">{{ productName(product.name) }}</h1>
              <p class="text-sm text-ink-muted">Brand: {{ product.brand }} · Code: {{ product.sku }}</p>
              <p class="text-sm">
                <a href="#reviews" class="gm-focus rounded-sm text-accent hover:underline">
                  <template v-if="product.ratingCount">
                    Rated {{ product.rating.toFixed(1) }} from {{ formatCount(product.ratingCount) }}
                    {{ product.ratingCount === 1 ? 'review' : 'reviews' }}
                  </template>
                  <template v-else>No reviews yet</template>
                </a>
              </p>
            </div>

            <div class="space-y-3 rounded-md border border-line bg-surface p-4">
              <p class="text-3xl font-bold tabular-nums text-ink">{{ formatPrice(product.priceCents) }}</p>
              <p class="text-sm font-medium" :class="product.stock ? 'text-success' : 'text-danger'">
                {{ product.stock ? `In stock: ${product.stock}` : 'Out of stock' }}
              </p>
              <div class="flex flex-wrap gap-2">
                <UiButton size="lg" class="min-w-44 flex-1" :disabled="!product.stock" @click="add(product)">
                  <UIcon name="i-lucide-shopping-cart" class="size-4" aria-hidden="true" />
                  Add to cart
                </UiButton>
                <UiButton size="lg" variant="outline" :disabled="!product.stock" @click="buyNow(product)">
                  Buy now
                </UiButton>
              </div>
            </div>

            <PageSection title="Specifications">
              <template #aside>
                <InsightFeatureInsight feature="productPage" :trace="reviewTrace ?? productQuery.data.value.trace" />
              </template>
              <dl class="divide-y divide-line rounded-md border border-line bg-surface px-4 text-sm">
                <div
                  v-for="(value, key) in product.attributes"
                  :key="key"
                  class="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 py-2"
                >
                  <dt class="text-ink-muted">{{ attributeLabel(String(key)) }}</dt>
                  <dd class="text-ink">{{ attributeValue(value) }}</dd>
                </div>
              </dl>
              <p class="text-sm leading-6 text-ink">{{ product.description }}</p>
              <p v-if="product.tags.length" class="text-sm text-ink-muted">Tags: {{ product.tags.join(', ') }}</p>
            </PageSection>
          </div>
        </div>
      </div>

      <PageSection title="Buyers also bought">
        <template #aside>
          <InsightFeatureInsight feature="alsoBought" :trace="productQuery.data.value.trace" />
        </template>
        <ShopProductGrid v-if="productQuery.data.value.alsoBought.length" :items="productQuery.data.value.alsoBought" />
        <UiEmpty v-else title="Nothing else yet" description="No other purchases to show for this product." />
      </PageSection>

      <ShopNetworkBuyers :product-id="product.id" :user-id="userId" />

      <ShopReviews
        id="reviews"
        class="scroll-mt-32"
        :product-id="product.id"
        :user-id="userId"
        :reviews="productQuery.data.value.reviews"
        @saved="reviewTrace = $event"
      />
    </template>
  </div>
</template>
