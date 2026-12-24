import type { UserProfileResponse } from '#shared/types/api'
import { DEMO } from '#shared/utils/demo'
import { useActiveUser } from '~/composables/useActiveUser'

function statusOf(error: object): unknown {
  if ('statusCode' in error) return error.statusCode
  if ('status' in error) return error.status
  if (
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'status' in error.response
  )
    return error.response.status
  return undefined
}

function isNotFound(error: unknown) {
  return typeof error === 'object' && error !== null && statusOf(error) === 404
}

/**
 * A cookie saved before a reseed can point to a user that no longer exists.
 * Reset it before the page queries run so product pages still open.
 */
export default defineNuxtRouteMiddleware(async () => {
  const userId = useActiveUser()
  const verifiedUserId = useState<number | null>('active-user-verified', () => null)
  if (userId.value === DEMO.userId || verifiedUserId.value === userId.value) return

  try {
    await useRequestFetch()<UserProfileResponse>(`/api/users/${userId.value}`)
    verifiedUserId.value = userId.value
  } catch (error) {
    if (isNotFound(error)) {
      userId.value = DEMO.userId
      verifiedUserId.value = DEMO.userId
    }
  }
})
