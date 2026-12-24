<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import type { FraudRing, FraudRingsResponse, FraudUserResponse, ReferralCyclesResponse } from '#shared/types/api'
import { DEMO } from '#shared/utils/demo'

const selectedUser = ref<number>(DEMO.fraudRingUserIds[0] ?? DEMO.userId)
const drawerOpen = ref(false)
const [{ data: rings, status, error, refresh }, { data: cycles, status: cyclesStatus, error: cyclesError }] =
  await Promise.all([
    useFetch<FraudRingsResponse>('/api/fraud/rings', { query: { minUsers: 3, limit: 20 } }),
    useFetch<ReferralCyclesResponse>('/api/fraud/referral-cycles'),
  ])
const {
  data: detail,
  status: detailStatus,
  error: detailError,
} = await useFetch<FraudUserResponse>(() => `/api/fraud/users/${selectedUser.value}`)
const emptyGraph = { nodes: [], edges: [] }
const detailGraph = computed(() => placeSharedDetails(detail.value?.graph ?? emptyGraph))
const points = computed(() => (detail.value?.signals ?? []).reduce((sum, signal) => sum + signal.weight, 0))
const shared = (ring: FraudRing) =>
  [ring.sharedCards && 'payment card', ring.sharedDevices && 'device', ring.sharedAddresses && 'address']
    .filter(Boolean)
    .join(', ')
function inspect(id: number) {
  selectedUser.value = id
  drawerOpen.value = true
}
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Fraud review"
      description="Shared details are a reason to look closer. They do not prove fraud."
    />

    <AdminCard title="Accounts that share payment or delivery details">
      <template #aside><InsightFeatureInsight feature="trust" :trace="rings?.trace" /></template>
      <LoadState :status="status" :error="error" :on-retry="refresh">
        <DataTable
          :rows="rings?.rings ?? []"
          :columns="[
            { key: 'userNames', label: 'Accounts' },
            { key: 'shared', label: 'Shared' },
            { key: 'riskScore', label: 'Risk (of 100)', align: 'right' },
            { key: 'review', label: '', align: 'right' },
          ]"
          :row-key="(ring) => ring.id"
          empty="No group of three or more accounts shares details."
        >
          <template #userNames="{ row }">
            <p class="font-medium">{{ row.userNames.length }} accounts</p>
            <p class="text-ink-muted">{{ row.userNames.join(', ') }}</p>
          </template>
          <template #shared="{ row }">{{ shared(row) }}</template>
          <template #riskScore="{ row }">
            <span class="text-2xl font-semibold">{{ row.riskScore }}</span>
          </template>
          <template #review="{ row }">
            <UiButton size="sm" @click="inspect(row.userIds[0]!)">Review</UiButton>
          </template>
        </DataTable>
      </LoadState>
    </AdminCard>

    <AdminCard title="Referral loops" note="Chains of referrals that lead back to the first person.">
      <LoadState :status="cyclesStatus" :error="cyclesError">
        <ul v-if="cycles?.cycles.length" class="space-y-2 text-sm">
          <li v-for="cycle in cycles.cycles" :key="cycle.userIds.join('-')" class="font-medium">
            {{ [...cycle.userNames, cycle.userNames[0]].join(' → ') }}
          </li>
        </ul>
        <UiEmpty v-else title="No loops found" />
        <ClientOnly>
          <GraphView v-if="cycles?.cycles.length" class="mt-4" :graph="cycles.graph ?? emptyGraph" height="340px" />
          <template #fallback><UiSkeleton class="mt-4 h-80 w-full bg-line/60" /></template>
        </ClientOnly>
      </LoadState>
    </AdminCard>

    <UiSheet
      v-model:open="drawerOpen"
      side="right"
      :title="detail?.user.name ?? `User #${selectedUser}`"
      description="Shared details are a reason to look closer. They do not prove fraud."
    >
      <LoadState :status="detailStatus" :error="detailError">
        <div v-if="detail" class="space-y-4">
          <AdminCard
            :title="`Risk score ${detail.riskScore} of 100`"
            :note="points > detail.riskScore ? `The points add up to ${points}. The score stops at 100.` : undefined"
          >
            <DataTable
              :rows="detail.signals"
              :columns="[
                { key: 'label', label: 'Reason' },
                { key: 'detail', label: 'Detail' },
                { key: 'weight', label: 'Points', align: 'right' },
              ]"
            />
          </AdminCard>
          <AdminCard
            title="Connected accounts"
            note="Accounts are on the outside. A line means the account used that card, device or address."
          >
            <GraphView :graph="detailGraph" height="460px" :edge-labels="false" />
          </AdminCard>
          <InsightFeatureInsight feature="trust" :trace="detail.trace" />
        </div>
      </LoadState>
    </UiSheet>
  </div>
</template>
