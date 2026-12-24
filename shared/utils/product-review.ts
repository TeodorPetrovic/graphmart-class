import type { ProductDetailResponse, ReviewView } from '../types/api'

const REVIEW_LIMIT = 10

/**
 * Keeps the product page in sync after a review without refetching the product GET,
 * which records another product view as a side effect.
 */
export function addReviewToProductDetail(detail: ProductDetailResponse, review: ReviewView): ProductDetailResponse {
  const product = detail.product
  const ratingCount = product.ratingCount + 1
  const rating = (product.rating * product.ratingCount + review.rating) / ratingCount
  return {
    ...detail,
    product: {
      ...product,
      ratingCount,
      rating: Math.round(rating * 100) / 100,
    },
    reviews: [review, ...detail.reviews.filter((item) => item.id !== review.id)].slice(0, REVIEW_LIMIT),
  }
}
