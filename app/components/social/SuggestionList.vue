<script setup lang="ts">
import type { SuggestionsResponse } from '#shared/types/api'

type Suggestion = SuggestionsResponse['suggestions'][number]

defineProps<{
  suggestions: Suggestion[]
  pendingId?: number | null
}>()
defineEmits<{ follow: [userId: number] }>()

const mutualLabel = (count: number) => `${count} mutual ${count === 1 ? 'follower' : 'followers'}`
/** The server sends at most five names, so the rest are counted. */
function mutualText(item: Suggestion) {
  const more = item.mutualCount - item.mutualNames.length
  return `Followed by ${item.mutualNames.join(', ')}${more > 0 ? ` and ${more} more` : ''}`
}
</script>

<template>
  <ul v-if="suggestions.length" class="divide-y divide-line rounded-lg border border-line bg-surface">
    <li v-for="item in suggestions" :key="item.user.id" class="flex gap-3 p-4 sm:items-center sm:gap-4">
      <UserAvatar :user-id="item.user.id" />
      <div class="min-w-0 flex-1 space-y-1">
        <p class="text-sm font-semibold text-ink">{{ item.user.name }}</p>
        <p class="text-xs text-ink-muted">{{ item.user.city }} · {{ mutualLabel(item.mutualCount) }}</p>
        <div v-if="item.mutuals.length" class="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <span class="flex shrink-0 -space-x-2" aria-hidden="true">
            <UserAvatar
              v-for="mutual in item.mutuals"
              :key="mutual.id"
              :user-id="mutual.id"
              size="xs"
              class="ring-2 ring-surface"
            />
          </span>
          <p class="min-w-0 text-sm text-ink-muted">{{ mutualText(item) }}</p>
        </div>
      </div>
      <UiButton
        size="sm"
        variant="outline"
        class="shrink-0 self-start sm:self-center"
        :loading="pendingId === item.user.id"
        :disabled="pendingId !== null && pendingId !== undefined"
        :aria-label="`Follow ${item.user.name}`"
        @click="$emit('follow', item.user.id)"
      >
        Follow
      </UiButton>
    </li>
  </ul>
  <UiEmpty v-else title="No suggestions" description="There are no people to suggest for this account yet." />
</template>
