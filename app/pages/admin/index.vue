<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { RecommendationsResponse, RecommendationStrategy, UserProfileResponse } from '#shared/types/api'
import { useActiveUser } from '~/composables/useActiveUser'
import { useQuery } from '@tanstack/vue-query'

const userId = useActiveUser()
const profile = useQuery(() => ({
  queryKey: ['user', userId.value],
  queryFn: () => $fetch<UserProfileResponse>(`/api/users/${userId.value}`),
}))
const name = computed(() => profile.data.value?.user.name ?? `user #${userId.value}`)

function recommendations(strategy: RecommendationStrategy, limit: number) {
  return useQuery(() => ({
    queryKey: ['recommendations', userId.value, strategy, limit],
    queryFn: () =>
      $fetch<RecommendationsResponse>(`/api/recommendations/${userId.value}`, {
        query: { strategy, limit },
      }),
  }))
}

const social = recommendations('social', 6)
const similar = recommendations('collaborative', 4)
const category = recommendations('category', 4)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Dashboard"
      :description="`Recommendations for one shopper: ${name} (user #${userId}). Shop totals are on Sales. To see another shopper, change &quot;Shopping as&quot; in the storefront.`"
    />

    <AdminCard :title="`Bought by people ${name} follows, or people they follow`">
      <template #aside>
        <InsightFeatureInsight feature="forYou" :trace="social.data.value?.trace" />
      </template>
      <p class="max-w-prose text-sm text-ink-muted">
        Ranked by score. Each order by someone {{ name }} follows adds 1, and each order by someone one step further
        adds 0.5, so a person who ordered twice adds twice. People counts each of them once.
      </p>
      <ShopListSkeleton v-if="social.isPending.value" :rows="4" />
      <ShopErrorAlert v-else-if="social.isError.value" :error="social.error.value" :on-retry="() => social.refetch()" />
      <template v-else>
        <ShopProductList
          :items="social.data.value?.items ?? []"
          show-score
          empty-title="Nothing in this shopper's network yet"
          empty="No purchases in the network yet. Follow some people first."
        />
        <div class="flex flex-wrap gap-2">
          <UiButton to="/recommendations" variant="outline" size="sm"> See all recommendation strategies </UiButton>
          <UiButton to="/catalog" variant="ghost" size="sm"> Browse all products </UiButton>
        </div>
      </template>
    </AdminCard>

    <div class="grid items-start gap-4 lg:grid-cols-2">
      <AdminCard :title="`Bought by shoppers with orders like ${name}'s`">
        <ShopListSkeleton v-if="similar.isPending.value" :rows="3" />
        <ShopErrorAlert
          v-else-if="similar.isError.value"
          :error="similar.error.value"
          :on-retry="() => similar.refetch()"
        />
        <ShopProductList
          v-else
          :items="similar.data.value?.items ?? []"
          empty-title="Not enough orders yet"
          empty="Not enough orders to compare similar shoppers yet."
        />
      </AdminCard>

      <AdminCard :title="`From categories ${name} views`">
        <ShopListSkeleton v-if="category.isPending.value" :rows="3" />
        <ShopErrorAlert
          v-else-if="category.isError.value"
          :error="category.error.value"
          :on-retry="() => category.refetch()"
        />
        <ShopProductList
          v-else
          :items="category.data.value?.items ?? []"
          empty-title="No viewed categories yet"
          empty="View a few products first."
        />
      </AdminCard>
    </div>
  </div>
</template>
