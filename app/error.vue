<script setup lang="ts">
defineProps<{ error: { statusCode: number; statusMessage?: string; message?: string } }>()
const goHome = () => clearError({ redirect: '/' })
const goCatalog = () => clearError({ redirect: '/catalog' })
</script>

<template>
  <UApp>
    <main class="mx-auto max-w-xl space-y-4 px-4 py-16">
      <p class="text-xl font-bold">GraphMart</p>
      <h1 class="text-2xl font-semibold">
        {{ error.statusCode === 404 ? 'Page not found' : `Error ${error.statusCode}` }}
      </h1>
      <p>{{ error.statusMessage || error.message || 'The page could not be shown.' }}</p>
      <div class="flex flex-wrap gap-2">
        <UButton @click="goHome">Go to the home page</UButton>
        <UButton variant="outline" @click="goCatalog">See all products</UButton>
      </div>
    </main>
  </UApp>
</template>
