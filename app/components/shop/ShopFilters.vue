<script setup lang="ts">
import type { FacetValue } from '#shared/types/api'

export interface FilterValues {
  categoryId: string
  brand: string
  minPrice: string
  maxPrice: string
}

const props = defineProps<{
  /** Keeps ids unique, because the sidebar and the mobile drawer can both be in the page. */
  idPrefix: string
  values: FilterValues
  categories: { label: string; value: string; depth?: number }[]
  brands: { label: string; value: string }[]
  attributes: { key: string; values: FacetValue[] }[]
  selected: string[]
  categoryError?: string
}>()
const emit = defineEmits<{
  change: [patch: Record<string, string | string[]>]
  price: [min: string, max: string]
  toggle: [attr: string]
}>()

const min = ref(props.values.minPrice)
const max = ref(props.values.maxPrice)
watch(
  () => [props.values.minPrice, props.values.maxPrice],
  ([nextMin = '', nextMax = '']) => {
    min.value = nextMin
    max.value = nextMax
  },
)

// Stored values arrive ordered by count, which reads as random for sizes such as 8, 16, 32.
function sorted(values: FacetValue[]) {
  return [...values].sort((a, b) => a.value.localeCompare(b.value, 'en', { numeric: true }))
}
</script>

<template>
  <form class="space-y-5" aria-label="Product filters" @submit.prevent="emit('price', String(min), String(max))">
    <UiField label="Category" :for="`${idPrefix}-category`" :error="categoryError">
      <UiSelect
        :id="`${idPrefix}-category`"
        :model-value="values.categoryId"
        :items="categories"
        @update:model-value="emit('change', { categoryId: String($event), attr: [] })"
      />
    </UiField>

    <UiField label="Brand" :for="`${idPrefix}-brand`">
      <UiSelect
        :id="`${idPrefix}-brand`"
        :model-value="values.brand"
        :items="brands"
        @update:model-value="emit('change', { brand: String($event) })"
      />
    </UiField>

    <fieldset class="space-y-1.5">
      <legend class="mb-1.5 text-sm font-medium text-ink">Price (€)</legend>
      <div class="flex items-center gap-2">
        <UiInput
          v-model="min"
          type="number"
          min="0"
          step="0.01"
          inputmode="decimal"
          placeholder="Min"
          aria-label="Minimum price in euros"
        />
        <UiInput
          v-model="max"
          type="number"
          min="0"
          step="0.01"
          inputmode="decimal"
          placeholder="Max"
          aria-label="Maximum price in euros"
        />
        <UiButton type="submit" variant="outline">Apply</UiButton>
      </div>
    </fieldset>

    <fieldset v-for="facet in attributes" :key="facet.key" class="space-y-1.5">
      <legend class="mb-1.5 text-sm font-medium text-ink">{{ attributeLabel(facet.key) }}</legend>
      <label
        v-for="(option, index) in sorted(facet.values)"
        :key="option.value"
        :for="`${idPrefix}-${facet.key}-${index}`"
        class="flex cursor-pointer items-center gap-2 text-sm text-ink"
      >
        <UiCheckbox
          :id="`${idPrefix}-${facet.key}-${index}`"
          :model-value="selected.includes(`${facet.key}:${option.value}`)"
          @update:model-value="emit('toggle', `${facet.key}:${option.value}`)"
        />
        <span
          >{{ attributeValue(option.value) }} <span class="text-ink-muted">({{ option.count }})</span></span
        >
      </label>
    </fieldset>
  </form>
</template>
