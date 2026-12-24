<script setup lang="ts">
const tab = ref('social')
const tabs = [
  { label: 'People you follow', value: 'social' },
  { label: 'Similar shoppers', value: 'collaborative' },
  { label: 'Categories you view', value: 'category' },
]
</script>

<template>
  <div class="space-y-5">
    <ShopPageHeader
      title="Recommendations"
      :crumbs="[{ label: 'Recommendations' }]"
      note="For the shopper chosen under “Shopping as”"
    />

    <UiTabs v-model="tab" :items="tabs" aria-label="Recommendation strategy">
      <template #social>
        <ShopRecommendationPanel
          strategy="social"
          description="Products bought by people you follow, or by people they follow."
          empty-title="Nothing in your network yet"
          empty="No purchases in your network yet. Follow some people on the People page first."
          :limit="8"
        />
      </template>
      <template #collaborative>
        <ShopRecommendationPanel
          strategy="collaborative"
          description="Products bought by shoppers with similar orders."
          empty-title="Not enough orders yet"
          empty="Not enough orders to compare similar shoppers yet."
          :limit="8"
        />
      </template>
      <template #category>
        <ShopRecommendationPanel
          strategy="category"
          description="Products from categories you view."
          empty-title="No viewed categories yet"
          empty="View a few products first."
          :limit="8"
        />
      </template>
    </UiTabs>
  </div>
</template>
