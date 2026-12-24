<script setup lang="ts">
import { useActiveUser } from '~/composables/useActiveUser'
import { useCart } from '~/composables/useCart'
import { useCategories } from '~/composables/useCategories'
import { buttonVariants } from '~/components/ui/button-variants'

const route = useRoute()
const userId = useActiveUser()
const cart = useCart()
const colorMode = useColorMode()
const mobileOpen = ref(false)
const cartCount = computed(() => cart.count.value)
const search = ref(String(route.query.q ?? ''))
const { tree: categories } = useCategories()

const links = [
  { label: 'All products', to: '/catalog' },
  { label: 'Recommendations', to: '/recommendations' },
  { label: 'People', to: '/social' },
  { label: 'Orders', to: '/orders' },
  { label: 'Admin', to: '/admin' },
]
const mobileLinks = [{ label: 'Home', to: '/' }, { label: 'Categories', to: '/categories' }, ...links]

// The product page reports its category here, because the URL only holds the product id.
const productCategory = useState<number | null>('gm-product-category', () => null)
const activeCategoryId = computed(() => {
  if (route.path.startsWith('/categories/')) return Number(route.params.id)
  if (route.path === '/catalog') return Number(route.query.categoryId)
  if (route.path.startsWith('/products/')) return productCategory.value
  return null
})
const activeRootId = computed(() => {
  const id = activeCategoryId.value
  if (!id) return null
  return categories.value.find((root) => findCategory([root], id))?.id ?? null
})

watch(
  () => [route.path, route.query.q],
  () => (search.value = String(route.query.q ?? '')),
)
watch(
  () => route.fullPath,
  () => (mobileOpen.value = false),
)

function isActive(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}

function submitSearch() {
  const q = search.value.trim()
  return navigateTo({ path: '/catalog', query: q ? { q } : {} })
}

function toggleColorMode() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <header class="z-30 border-b border-line bg-surface lg:sticky lg:top-0">
    <div
      class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6 md:flex-nowrap md:gap-x-6"
    >
      <UiButton
        variant="ghost"
        size="icon"
        class="-ml-2 lg:hidden"
        aria-label="Open menu"
        :aria-expanded="mobileOpen"
        @click="mobileOpen = true"
      >
        <UIcon name="i-lucide-menu" class="size-5" aria-hidden="true" />
      </UiButton>
      <NuxtLink to="/" class="gm-focus shrink-0 rounded-sm text-xl font-bold tracking-tight text-accent">
        GraphMart
      </NuxtLink>

      <form class="order-last flex w-full md:order-none md:flex-1" role="search" @submit.prevent="submitSearch">
        <UiInput
          v-model="search"
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          class="h-10 rounded-r-none bg-canvas"
        />
        <UiButton type="submit" class="h-10 rounded-l-none px-3 sm:px-4" aria-label="Search">
          <UIcon name="i-lucide-search" class="size-4" aria-hidden="true" />
          <span class="hidden sm:inline">Search</span>
        </UiButton>
      </form>

      <div class="ml-auto flex shrink-0 items-center gap-3">
        <div class="hidden w-52 lg:block">
          <ShopUserPicker v-model="userId" compact label="Shopping as" inline />
        </div>
        <NuxtLink
          to="/cart"
          :class="[
            buttonVariants({ variant: 'outline' }),
            'relative h-10 bg-surface',
            isActive('/cart') && 'border-accent',
          ]"
          :aria-current="isActive('/cart') ? 'page' : undefined"
          :aria-label="`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`"
        >
          <UIcon name="i-lucide-shopping-cart" class="size-5" aria-hidden="true" />
          <span class="hidden sm:inline">Cart</span>
          <span
            v-if="cartCount"
            class="min-w-5 rounded-full bg-accent px-1.5 text-center text-xs font-semibold leading-5 text-accent-ink tabular-nums"
          >
            {{ cartCount }}
          </span>
        </NuxtLink>
      </div>
    </div>

    <div class="mx-auto hidden max-w-7xl items-center gap-6 px-4 pb-2 sm:px-6 lg:flex">
      <UiDropdownMenu>
        <UiDropdownMenuTrigger as-child>
          <UiButton>
            <UIcon name="i-lucide-layout-grid" class="size-4" aria-hidden="true" />
            Categories
            <UIcon name="i-lucide-chevron-down" class="size-4" aria-hidden="true" />
          </UiButton>
        </UiDropdownMenuTrigger>
        <UiDropdownMenuContent class="max-h-[min(70vh,32rem)] min-w-56 overflow-y-auto">
          <UiDropdownMenuItem as-child>
            <NuxtLink to="/categories">All categories</NuxtLink>
          </UiDropdownMenuItem>
          <UiDropdownMenuSeparator />
          <ShopCategoryMenuItem v-for="category in categories" :key="category.id" :category="category" />
        </UiDropdownMenuContent>
      </UiDropdownMenu>

      <nav class="flex min-w-0 flex-1 items-center gap-5" aria-label="Main categories">
        <NuxtLink
          v-for="category in categories"
          :key="category.id"
          :to="`/categories/${category.id}`"
          class="gm-focus whitespace-nowrap border-b-2 py-1.5 text-sm font-medium hover:text-accent"
          :class="category.id === activeRootId ? 'border-accent text-accent' : 'border-transparent text-ink'"
          :aria-current="category.id === activeRootId ? 'true' : undefined"
        >
          {{ category.name }}
        </NuxtLink>
      </nav>

      <nav class="flex shrink-0 items-center gap-4" aria-label="Shop pages">
        <NuxtLink
          v-for="item in links"
          :key="item.to"
          :to="item.to"
          class="gm-focus whitespace-nowrap border-b-2 py-1.5 text-sm hover:text-accent"
          :class="isActive(item.to) ? 'border-accent font-semibold text-accent' : 'border-transparent text-ink-muted'"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </NuxtLink>
        <!-- The saved theme is only known in the browser. -->
        <ClientOnly>
          <UiButton
            variant="ghost"
            size="icon"
            :aria-label="colorMode.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleColorMode"
          >
            <UIcon
              :name="colorMode.value === 'dark' ? 'i-lucide-sun' : 'i-lucide-moon'"
              class="size-4"
              aria-hidden="true"
            />
          </UiButton>
          <template #fallback><span class="size-9" /></template>
        </ClientOnly>
      </nav>
    </div>

    <UiSheet v-model:open="mobileOpen" title="Menu">
      <div class="space-y-5 overflow-y-auto px-4 pb-6 pt-12">
        <ShopUserPicker v-model="userId" label="Shopping as" />
        <nav class="grid gap-0.5" aria-label="Shop pages">
          <NuxtLink
            v-for="item in mobileLinks"
            :key="item.to"
            :to="item.to"
            class="gm-focus rounded-sm px-3 py-2 text-sm"
            :class="route.path === item.to ? 'bg-surface font-semibold text-accent' : 'text-ink hover:bg-surface'"
            :aria-current="route.path === item.to ? 'page' : undefined"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
        <ShopMobileCategories :categories="categories" :active-id="activeCategoryId" />
        <ClientOnly>
          <UiButton variant="outline" size="sm" @click="toggleColorMode">
            {{ colorMode.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode' }}
          </UiButton>
        </ClientOnly>
      </div>
    </UiSheet>
  </header>
</template>
