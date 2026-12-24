/** True on a phone-width screen. Read after mounting, so the server render is never guessed. */
export function useNarrowScreen() {
  const narrow = ref(false)
  onMounted(() => (narrow.value = window.matchMedia('(max-width: 639px)').matches))
  return narrow
}
