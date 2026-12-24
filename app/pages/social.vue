<script setup lang="ts">
import type {
  FollowResponse,
  NetworkResponse,
  PathResponse,
  ReferralResponse,
  SuggestionsResponse,
  UserProfileResponse,
} from '#shared/types/api'
import { DEMO, formatPrice } from '#shared/utils/demo'
import { apiErrorMessage } from '~/composables/useApiError'
import { useActiveUser } from '~/composables/useActiveUser'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

const TABS = [
  { label: 'Suggestions', value: 'discover' },
  { label: 'Network', value: 'circle' },
  { label: 'Connect two people', value: 'path' },
  { label: 'Referrals', value: 'referrals' },
]
const DEPTHS = [1, 2, 3].map((value) => ({
  label: `${value} ${value === 1 ? 'step' : 'steps'}`,
  value: String(value),
}))

const userId = useActiveUser()
const queryClient = useQueryClient()
const toast = useToast()
const tab = ref('discover')
const depth = ref('3')
const fromUser = ref<number>(userId.value)
const toUser = ref<number>(DEMO.distantUserId)
watch(userId, (id) => {
  fromUser.value = id
})

const profileQuery = useQuery(() => ({
  queryKey: ['user', userId.value],
  queryFn: () => $fetch<UserProfileResponse>(`/api/users/${userId.value}`),
  staleTime: 60_000,
}))

const suggestionsQuery = useQuery(() => ({
  queryKey: ['social', 'suggestions', userId.value, 8],
  queryFn: () => $fetch<SuggestionsResponse>(`/api/social/${userId.value}/suggestions`, { query: { limit: 8 } }),
  enabled: tab.value === 'discover',
}))

const networkQuery = useQuery(() => ({
  queryKey: ['social', 'network', userId.value, depth.value],
  queryFn: () =>
    $fetch<NetworkResponse>(`/api/social/${userId.value}/network`, {
      query: { depth: Number(depth.value), limit: 100 },
    }),
  enabled: tab.value === 'circle',
}))

const pathQuery = useQuery(() => ({
  queryKey: ['social', 'path', fromUser.value, toUser.value],
  queryFn: () =>
    $fetch<PathResponse>('/api/social/path', {
      query: { from: fromUser.value, to: toUser.value, maxDepth: 8 },
    }),
  enabled: tab.value === 'path' && fromUser.value > 0 && toUser.value > 0 && fromUser.value !== toUser.value,
}))

const referralsQuery = useQuery(() => ({
  queryKey: ['social', 'referrals', userId.value],
  queryFn: () => $fetch<ReferralResponse>(`/api/social/${userId.value}/referrals`),
  enabled: tab.value === 'referrals',
}))

const followMutation = useMutation({
  mutationFn: (followeeId: number) =>
    $fetch<FollowResponse>('/api/social/follow', {
      method: 'POST',
      body: { followerId: userId.value, followeeId },
    }),
})
const pendingFollowId = ref<number | null>(null)
const followTrace = ref<FollowResponse['trace']>()
async function follow(followeeId: number) {
  pendingFollowId.value = followeeId
  try {
    const result = await followMutation.mutateAsync(followeeId)
    followTrace.value = result.trace
    toast.add({ title: 'Followed' })
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['social', 'suggestions', userId.value] }),
      queryClient.invalidateQueries({ queryKey: ['social', 'network', userId.value] }),
      queryClient.invalidateQueries({ queryKey: ['user', userId.value] }),
      queryClient.invalidateQueries({ queryKey: ['recommendations', userId.value] }),
    ])
  } catch (cause) {
    toast.add({
      title: 'Could not follow',
      description: apiErrorMessage(cause, 'Could not follow this person.'),
      color: 'error',
    })
  } finally {
    pendingFollowId.value = null
  }
}

const pathPeople = computed(() => pathQuery.data.value?.paths[0] ?? [])
const profile = computed(() => profileQuery.data.value)
</script>

<template>
  <div class="space-y-5">
    <ShopPageHeader title="People" :crumbs="[{ label: 'People' }]" />
    <div v-if="profileQuery.isError.value" class="mb-4">
      <ShopErrorAlert :error="profileQuery.error.value" :on-retry="() => profileQuery.refetch()" />
    </div>
    <ShopProfileCard
      v-else-if="profile"
      :user-id="profile.user.id"
      :name="profile.user.name"
      :details="`${profile.user.city}, ${profile.user.country} · ${profile.user.tier} tier`"
      :stats="[
        { label: 'Followers', value: formatCount(profile.social.followers) },
        { label: 'Following', value: formatCount(profile.social.following) },
      ]"
    />

    <UiTabs v-model="tab" :items="TABS" aria-label="People views">
      <template #discover>
        <PageSection title="People you may know">
          <template #aside>
            <InsightFeatureInsight feature="people" :trace="followTrace ?? suggestionsQuery.data.value?.trace" />
          </template>
          <ShopListSkeleton v-if="suggestionsQuery.isPending.value" :rows="4" />
          <ShopErrorAlert
            v-else-if="suggestionsQuery.isError.value"
            :error="suggestionsQuery.error.value"
            :on-retry="() => suggestionsQuery.refetch()"
          />
          <SocialSuggestionList
            v-else
            :suggestions="suggestionsQuery.data.value?.suggestions ?? []"
            :pending-id="pendingFollowId"
            @follow="follow"
          />
        </PageSection>
      </template>

      <template #circle>
        <PageSection title="People reachable through follows">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <UiField label="Depth" for="network-depth" class="w-36">
              <UiSelect id="network-depth" v-model="depth" :items="DEPTHS" />
            </UiField>
          </div>
          <ShopListSkeleton v-if="networkQuery.isPending.value" :rows="3" />
          <ShopErrorAlert
            v-else-if="networkQuery.isError.value"
            :error="networkQuery.error.value"
            :on-retry="() => networkQuery.refetch()"
          />
          <template v-else-if="networkQuery.data.value">
            <dl class="flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-4">
              <div v-for="item in networkQuery.data.value.countsByDepth" :key="item.depth">
                <dt class="text-xs text-ink-muted">{{ item.depth }} {{ item.depth === 1 ? 'step' : 'steps' }} away</dt>
                <dd class="text-lg font-semibold tabular-nums text-ink">{{ formatCount(item.users) }}</dd>
              </div>
            </dl>
            <GraphView
              v-if="networkQuery.data.value.graph.nodes.length"
              class="mt-4"
              :graph="networkQuery.data.value.graph"
              height="520px"
              :edge-labels="false"
              avatars
            />
            <UiEmpty v-else title="No connections yet" description="This account does not follow anyone yet." />
          </template>
        </PageSection>
      </template>

      <template #path>
        <PageSection title="Shortest chain of follows">
          <template #aside>
            <InsightFeatureInsight feature="connection" :trace="pathQuery.data.value?.trace" />
          </template>
          <div class="grid gap-4 sm:grid-cols-2 sm:max-w-xl">
            <ShopUserPicker v-model="fromUser" label="From" compact />
            <ShopUserPicker v-model="toUser" label="To" compact />
          </div>
          <p v-if="fromUser === toUser" class="text-sm text-ink-muted">Pick two different people.</p>
          <ShopListSkeleton v-else-if="pathQuery.isPending.value" :rows="2" />
          <ShopErrorAlert
            v-else-if="pathQuery.isError.value"
            :error="pathQuery.error.value"
            :on-retry="() => pathQuery.refetch()"
          />
          <template v-else-if="pathQuery.data.value">
            <template v-if="pathQuery.data.value.found">
              <p class="text-sm font-semibold text-ink">
                {{ pathQuery.data.value.length }} {{ pathQuery.data.value.length === 1 ? 'step' : 'steps' }}
              </p>
              <ol class="flex flex-wrap items-center gap-y-3 rounded-lg border border-line bg-surface p-4">
                <li v-for="(person, index) in pathPeople" :key="person.id" class="flex items-center">
                  <span v-if="index" class="px-3 text-ink-muted" aria-hidden="true">→</span>
                  <UserAvatar :user-id="person.id" size="sm" />
                  <span class="ml-2 text-sm font-medium text-ink">{{ person.name }}</span>
                </li>
              </ol>
              <GraphView
                v-if="pathQuery.data.value.graph.nodes.length"
                class="mt-4"
                :graph="pathQuery.data.value.graph"
                height="380px"
                avatars
              />
            </template>
            <UiEmpty
              v-else
              title="No chain found"
              description="No chain of follows connects these two people within 8 steps."
            />
          </template>
        </PageSection>
      </template>

      <template #referrals>
        <PageSection title="People referred, by level">
          <template #aside>
            <InsightFeatureInsight feature="referrals" :trace="referralsQuery.data.value?.trace" />
          </template>
          <ShopListSkeleton v-if="referralsQuery.isPending.value" :rows="3" />
          <ShopErrorAlert
            v-else-if="referralsQuery.isError.value"
            :error="referralsQuery.error.value"
            :on-retry="() => referralsQuery.refetch()"
          />
          <template v-else-if="referralsQuery.data.value">
            <div v-if="referralsQuery.data.value.levels.length" class="overflow-x-auto border-y border-line">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-line text-left text-xs text-ink-muted">
                    <th scope="col" class="py-2 pr-4 font-medium">Level</th>
                    <th scope="col" class="py-2 pr-4 text-right font-medium">People</th>
                    <th scope="col" class="py-2 text-right font-medium">Purchases</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line">
                  <tr v-for="level in referralsQuery.data.value.levels" :key="level.level">
                    <td class="py-2.5 pr-4">Level {{ level.level }}</td>
                    <td class="py-2.5 pr-4 text-right tabular-nums">{{ formatCount(level.users) }}</td>
                    <td class="py-2.5 text-right tabular-nums">{{ formatPrice(level.revenueCents) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <UiEmpty v-else title="No referrals yet" description="This account has not referred anyone." />
            <GraphView
              v-if="referralsQuery.data.value.levels.length && referralsQuery.data.value.graph.nodes.length"
              class="mt-4"
              :graph="referralsQuery.data.value.graph"
              height="480px"
              avatars
            />
          </template>
        </PageSection>
      </template>
    </UiTabs>
  </div>
</template>
