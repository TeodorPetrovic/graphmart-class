<script setup lang="ts">
import type { CreateReviewResponse, ProductDetailResponse, ReviewView } from '#shared/types/api'
import { addReviewToProductDetail } from '#shared/utils/product-review'
import { apiErrorMessage } from '~/composables/useApiError'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

const props = defineProps<{ productId: number; userId: number; reviews: ReviewView[] }>()
const emit = defineEmits<{ saved: [trace: CreateReviewResponse['trace']] }>()

const toast = useToast()
const queryClient = useQueryClient()

const reviewOpen = ref(false)
const review = reactive({ rating: '5', title: '', body: '' })
const reviewMutation = useMutation({
  mutationFn: () =>
    $fetch<CreateReviewResponse>(`/api/catalog/products/${props.productId}/reviews`, {
      method: 'POST',
      body: {
        userId: props.userId,
        rating: Number(review.rating),
        title: review.title.trim(),
        body: review.body.trim(),
      },
    }),
  onSuccess: async (result) => {
    emit('saved', result.trace)
    review.title = ''
    review.body = ''
    review.rating = '5'
    reviewOpen.value = false
    reviewMutation.reset()
    queryClient.setQueryData<ProductDetailResponse>(['product', props.productId, props.userId], (current) =>
      current ? addReviewToProductDetail(current, result.review) : current,
    )
    await queryClient.invalidateQueries({ queryKey: ['products'] })
    toast.add({ title: 'Review added' })
  },
})
function submitReview() {
  if (!review.title.trim() || !review.body.trim()) return
  reviewMutation.mutate()
}
const reviewError = computed(() => {
  if (!reviewMutation.isError.value) return ''
  return apiErrorMessage(reviewMutation.error.value, 'Could not add the review.')
})

const ratingOptions = [5, 4, 3, 2, 1].map((value) => ({ label: `${value} out of 5`, value: String(value) }))
</script>

<template>
  <PageSection title="Reviews">
    <template #aside>
      <UiDialog
        v-model:open="reviewOpen"
        title="Write a review"
        description="Your review is saved in MongoDB and copied to Neo4j as a RATED relationship."
      >
        <template #trigger>
          <UiButton size="sm" variant="outline">Write a review</UiButton>
        </template>
        <form class="space-y-4" @submit.prevent="submitReview">
          <UiField label="Rating" for="review-rating" required>
            <UiSelect id="review-rating" v-model="review.rating" :items="ratingOptions" />
          </UiField>
          <UiField label="Title" for="review-title" required>
            <UiInput id="review-title" v-model="review.title" required maxlength="120" />
          </UiField>
          <UiField label="Review" for="review-body" required>
            <UiTextarea id="review-body" v-model="review.body" required maxlength="2000" />
          </UiField>
          <UiAlert v-if="reviewError" variant="destructive" title="Could not save the review">
            {{ reviewError }}
          </UiAlert>
          <div class="flex flex-wrap gap-2">
            <UiButton
              type="submit"
              :loading="reviewMutation.isPending.value"
              :disabled="reviewMutation.isPending.value"
            >
              Save review
            </UiButton>
            <UiButton variant="ghost" @click="reviewOpen = false">Cancel</UiButton>
          </div>
        </form>
      </UiDialog>
    </template>
    <ul v-if="reviews.length" class="divide-y divide-line rounded-md border border-line bg-surface px-4">
      <li v-for="item in reviews" :key="item.id" class="space-y-1 py-4 text-sm">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <p class="font-medium text-ink">{{ item.title }}</p>
          <p class="text-xs text-ink-muted">{{ item.rating }} out of 5</p>
        </div>
        <p class="leading-6 text-ink">{{ item.body }}</p>
        <p class="flex items-center gap-2 text-xs text-ink-muted">
          <UserAvatar :user-id="item.userId" size="xs" />
          <span>
            {{ item.userName }} · {{ formatTimestamp(item.createdAt).slice(0, 10) }}
            <template v-if="item.helpfulVotes"> · {{ item.helpfulVotes }} helpful votes</template>
          </span>
        </p>
      </li>
    </ul>
    <UiEmpty v-else title="No reviews yet" description="Be the first shopper to review this product." />
  </PageSection>
</template>
