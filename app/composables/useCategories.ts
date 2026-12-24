import type { CategoryTreeResponse } from '#shared/types/api'
import { useQuery } from '@tanstack/vue-query'

export function useCategories() {
  const query = useQuery({
    queryKey: ['categories'],
    queryFn: () => $fetch<CategoryTreeResponse>('/api/catalog/categories'),
  })
  const tree = computed(() => query.data.value?.tree ?? [])
  return { query, tree }
}
