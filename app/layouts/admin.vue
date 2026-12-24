<script setup lang="ts">
const route = useRoute()
const collapsed = ref(false)
const mobileOpen = ref(false)

const groups = [
  {
    label: 'Operations',
    items: [
      { label: 'Dashboard', to: '/admin', icon: 'i-lucide-layout-dashboard' },
      { label: 'Sales', to: '/admin/analytics', icon: 'i-lucide-chart-column' },
      { label: 'Fraud review', to: '/admin/fraud', icon: 'i-lucide-shield-check' },
      { label: 'Delivery', to: '/admin/logistics', icon: 'i-lucide-truck' },
    ],
  },
  {
    label: 'Data',
    items: [
      { label: 'Comparisons', to: '/admin/lab', icon: 'i-lucide-gauge' },
      { label: 'Data model', to: '/admin/model', icon: 'i-lucide-database' },
      { label: 'Sync', to: '/admin/sync', icon: 'i-lucide-refresh-cw' },
    ],
  },
  {
    label: 'Teaching',
    items: [{ label: 'Lecture plan', to: '/admin/present', icon: 'i-lucide-list-checks' }],
  },
]

/** Where the open page sits in the menu, shown in the top bar. */
const location = computed(() => {
  for (const group of groups) {
    const item = group.items.find((entry) => isActive(entry.to))
    if (item) return { group: group.label, page: item.label, to: item.to }
  }
  return { group: 'Admin', page: '', to: '/admin' }
})

// On <body>, so that select lists and side panels drawn outside the layout get the same colours.
useHead({ bodyAttrs: { class: 'gm-admin' } })

function isActive(to: string) {
  return to === '/admin' ? route.path === '/admin' : route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <div class="min-h-dvh bg-canvas text-ink md:flex">
    <aside
      class="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] md:flex"
      :class="collapsed ? 'w-[4.5rem]' : 'w-60'"
    >
      <div
        class="flex h-14 shrink-0 items-center border-b border-line px-3"
        :class="collapsed ? 'justify-center' : 'justify-between'"
      >
        <NuxtLink v-if="!collapsed" to="/admin" class="gm-focus truncate rounded-sm px-2.5 text-sm font-semibold">
          GraphMart
        </NuxtLink>
        <UiButton
          variant="ghost"
          size="icon"
          :aria-label="collapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'"
          :aria-expanded="!collapsed"
          @click="collapsed = !collapsed"
        >
          <UIcon
            :name="collapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'"
            class="size-4"
            aria-hidden="true"
          />
        </UiButton>
      </div>

      <AdminNav :groups="groups" :is-active="isActive" :collapsed="collapsed" class="min-h-0 flex-1 overflow-y-auto" />

      <div class="border-t border-line p-2">
        <NuxtLink
          to="/"
          class="gm-focus flex min-h-9 items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm text-ink-muted hover:bg-canvas hover:text-ink"
          :class="collapsed ? 'justify-center' : ''"
          :title="collapsed ? 'Storefront' : undefined"
          :aria-label="collapsed ? 'Storefront' : undefined"
        >
          <UIcon name="i-lucide-store" class="size-4 shrink-0" aria-hidden="true" />
          <span v-if="!collapsed">Storefront</span>
        </NuxtLink>
      </div>
    </aside>

    <UiSheet v-model:open="mobileOpen" title="Admin navigation">
      <p class="flex h-14 shrink-0 items-center border-b border-line px-4 text-sm font-semibold">GraphMart</p>
      <AdminNav
        :groups="groups"
        :is-active="isActive"
        class="min-h-0 flex-1 overflow-y-auto"
        @go="mobileOpen = false"
      />
      <div class="border-t border-line p-2">
        <NuxtLink
          to="/"
          class="gm-focus flex min-h-9 items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm text-ink-muted"
          @click="mobileOpen = false"
        >
          <UIcon name="i-lucide-store" class="size-4" aria-hidden="true" />
          Storefront
        </NuxtLink>
      </div>
    </UiSheet>

    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6"
      >
        <UiButton
          variant="outline"
          size="sm"
          class="md:hidden"
          aria-label="Open admin navigation"
          :aria-expanded="mobileOpen"
          @click="mobileOpen = true"
        >
          Menu
        </UiButton>
        <p class="min-w-0 flex-1 truncate text-sm text-ink-muted">
          {{ location.group }}
          <template v-if="location.page">
            <span aria-hidden="true"> / </span>
            <NuxtLink :to="location.to" class="gm-focus rounded-sm font-medium text-ink hover:underline">
              {{ location.page }}
            </NuxtLink>
          </template>
        </p>
        <NuxtLink to="/" class="gm-focus rounded-sm text-sm text-ink-muted hover:text-ink">Storefront</NuxtLink>
      </header>
      <main id="main-content" class="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <slot />
      </main>
    </div>
  </div>
</template>
