<template>
  <div class="gm-storefront min-h-dvh bg-canvas text-ink">
    <a
      href="#main-content"
      class="gm-focus sr-only z-50 rounded-sm bg-accent px-3 py-2 text-sm font-medium text-accent-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
    >
      Skip to content
    </a>
    <ShopNav />
    <main id="main-content" class="mx-auto w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6">
      <slot />
    </main>
  </div>
</template>
