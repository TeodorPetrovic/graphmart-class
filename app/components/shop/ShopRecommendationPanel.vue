<script setup lang="ts">
import type { RecommendationsResponse, RecommendationStrategy } from '#shared/types/api'
import { useActiveUser } from '~/composables/useActiveUser'
import { useQuery } from '@tanstack/vue-query'

const props = withDefaults(
  defineProps<{
    strategy: RecommendationStrategy
    description: string
    emptyTitle: string
    empty: string
    limit?: number
    /** Leaves out the graph and the query list, for pages where the products are one section of many. */
    compact?: boolean
  }>(),
  { limit: 8 },
)

const userId = useActiveUser()
const visibleCount = ref(props.limit)
const requestLimit = computed(() => Math.min(40, visibleCount.value + 1))
const query = useQuery(() => ({
  queryKey: ['recommendations', userId.value, props.strategy, requestLimit.value],
  queryFn: () =>
    $fetch<RecommendationsResponse>(`/api/recommendations/${userId.value}`, {
      query: { strategy: props.strategy, limit: requestLimit.value },
    }),
  placeholderData: (previous, previousQuery) =>
    previousQuery?.queryKey[1] === userId.value && previousQuery.queryKey[2] === props.strategy ? previous : undefined,
}))

const graphNodes = computed(() => query.data.value?.graph.nodes.length ?? 0)
const items = computed(() => query.data.value?.items.slice(0, visibleCount.value) ?? [])
const hasMore = computed(
  () =>
    query.isFetching.value || ((query.data.value?.items.length ?? 0) > visibleCount.value && visibleCount.value < 40),
)

watch(userId, () => (visibleCount.value = props.limit))

function loadMore() {
  visibleCount.value = Math.min(40, visibleCount.value + props.limit)
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <p class="max-w-prose text-sm text-ink-muted">{{ props.description }}</p>
      <InsightFeatureInsight v-if="props.strategy === 'social'" feature="forYou" :trace="query.data.value?.trace" />
    </div>

    <ShopGridSkeleton v-if="query.isPending.value" :count="props.limit" />
    <ShopErrorAlert v-else-if="query.isError.value" :error="query.error.value" :on-retry="() => query.refetch()" />
    <template v-else>
      <ShopProductGrid v-if="items.length" :items="items" />
      <UiEmpty v-else :title="props.emptyTitle" :description="props.empty" />
      <div v-if="hasMore" class="flex justify-center">
        <UiButton variant="outline" :disabled="query.isFetching.value" @click="loadMore">
          {{ query.isFetching.value ? 'Loading more…' : 'Load more' }}
        </UiButton>
      </div>
      <details v-if="graphNodes && !props.compact" class="text-sm">
        <summary
          class="gm-focus inline cursor-pointer rounded-sm font-medium text-ink underline underline-offset-4 hover:text-ink-muted"
        >
          Show the graph behind these suggestions
        </summary>
        <GraphView class="mt-3" :graph="query.data.value!.graph" height="380px" />
      </details>
      <QueryTracePanel v-if="!props.compact" :trace="query.data.value?.trace" />
    </template>
  </div>
</template>
