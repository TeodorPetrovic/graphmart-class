<script setup lang="ts">
import type { UserListResponse, UserProfileResponse, UserSummary } from '#shared/types/api'
import { DEMO } from '#shared/utils/demo'
import { apiErrorMessage } from '~/composables/useApiError'
import { useQuery } from '@tanstack/vue-query'

const model = defineModel<number>({ required: true })
defineProps<{ label?: string; compact?: boolean; inline?: boolean }>()

const open = ref(false)
const term = ref('')
const search = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

watch(term, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    search.value = value.trim()
  }, 200)
})
watch(open, (value) => {
  if (!value) {
    term.value = ''
    search.value = ''
  }
})
onBeforeUnmount(() => clearTimeout(timer))

const profileQuery = useQuery(() => ({
  queryKey: ['user', model.value],
  queryFn: () => $fetch<UserProfileResponse>(`/api/users/${model.value}`),
  staleTime: 60_000,
}))

const searchQuery = useQuery(() => ({
  queryKey: ['users', 'search', search.value],
  queryFn: () => $fetch<UserListResponse>('/api/users', { query: { q: search.value, limit: 20 } }),
  enabled: open.value,
  staleTime: 30_000,
}))

const QUICK_USERS = [
  { id: DEMO.userId, note: 'Default shopper' },
  { id: 9, note: 'Checkout demo' },
  { id: DEMO.distantUserId, note: 'Four steps from #1' },
  { id: DEMO.fraudRingUserIds[0]!, note: 'Fraud-ring example' },
]

const quickQueries = QUICK_USERS.map((entry) => ({
  ...entry,
  query: useQuery(() => ({
    queryKey: ['user', entry.id],
    queryFn: () => $fetch<UserProfileResponse>(`/api/users/${entry.id}`),
    enabled: open.value,
    staleTime: 60_000,
  })),
}))

const items = computed<UserSummary[]>(() => {
  const found = [...(searchQuery.data.value?.items ?? [])]
  if (model.value && !found.some((user) => user.id === model.value)) {
    const selected = profileQuery.data.value?.user
    if (selected) {
      found.unshift({
        id: selected.id,
        name: selected.name,
        email: selected.email,
        city: selected.city,
        tier: selected.tier,
      })
    }
  }
  return found
})

function pick(id: number) {
  model.value = id
  open.value = false
}
</script>

<template>
  <div :class="inline ? '' : 'space-y-1.5'">
    <span v-if="label && !inline" class="block text-xs font-medium text-ink-muted">{{ label }}</span>
    <UiButton
      variant="outline"
      class="w-full justify-between gap-2 py-2 text-left font-normal"
      :class="inline ? 'h-10 bg-surface' : 'h-auto'"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-label="`Change demo user, currently ${profileQuery.data.value?.user.name ?? `user ${model}`}`"
      @click="open = true"
    >
      <UserAvatar :user-id="model" size="xs" />
      <span class="min-w-0 flex-1">
        <span v-if="inline && label" class="block text-[11px] leading-3 text-ink-muted">{{ label }}</span>
        <span class="block truncate text-sm font-medium text-ink">
          {{ profileQuery.data.value?.user.name ?? `User #${model}` }}
        </span>
        <span v-if="!compact" class="block truncate text-xs text-ink-muted">
          #{{ model
          }}<template v-if="profileQuery.data.value">
            · {{ profileQuery.data.value.user.city }}, {{ profileQuery.data.value.user.tier }} tier</template
          >
        </span>
      </span>
      <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
    </UiButton>

    <UiDialog
      v-model:open="open"
      title="Shop as a demo user"
      description="Pick whose follows, product views and orders the shop records. There is no sign-in."
    >
      <div class="space-y-4">
        <div class="space-y-1.5">
          <div class="relative">
            <UIcon
              name="i-lucide-search"
              class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <UiInput
              v-model="term"
              type="search"
              placeholder="Search by name or email"
              aria-label="Search users"
              class="pl-9"
            />
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            <UiButton
              v-for="entry in quickQueries"
              :key="entry.id"
              variant="secondary"
              size="sm"
              class="h-auto justify-start gap-2 py-2 text-left font-normal"
              @click="pick(entry.id)"
            >
              <UserAvatar :user-id="entry.id" size="xs" />
              <span class="min-w-0">
                <span class="block truncate text-xs font-medium text-ink">
                  {{ entry.query.data.value?.user.name ?? `User #${entry.id}` }}
                </span>
                <span class="block truncate text-xs text-ink-muted">#{{ entry.id }} · {{ entry.note }}</span>
              </span>
            </UiButton>
          </div>
        </div>

        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {{ search ? `Results for “${search}”` : 'Users' }}
          </p>
          <div v-if="searchQuery.isPending.value" class="space-y-2" aria-busy="true">
            <UiSkeleton class="h-11 w-full" />
            <UiSkeleton class="h-11 w-full" />
            <UiSkeleton class="h-11 w-full" />
          </div>
          <UiAlert v-else-if="searchQuery.isError.value" variant="destructive" title="Could not search users">
            <p>{{ apiErrorMessage(searchQuery.error.value) }}</p>
            <UiButton size="sm" variant="outline" class="mt-3" @click="searchQuery.refetch()">Try again</UiButton>
          </UiAlert>
          <div
            v-else-if="items.length"
            class="max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line"
          >
            <button
              v-for="user in items"
              :key="user.id"
              type="button"
              class="gm-focus flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface"
              :class="user.id === model ? 'bg-surface' : ''"
              :aria-current="user.id === model ? 'true' : undefined"
              @click="pick(user.id)"
            >
              <UserAvatar :user-id="user.id" size="sm" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-ink">{{ user.name }}</span>
                <span class="block truncate text-xs text-ink-muted">{{ user.city }} · {{ user.tier }} tier</span>
              </span>
              <span class="shrink-0 text-xs tabular-nums text-ink-muted">#{{ user.id }}</span>
            </button>
          </div>
          <UiEmpty v-else title="No users found" description="Try another name or email." />
        </div>
      </div>
    </UiDialog>
  </div>
</template>
