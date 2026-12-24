interface CartLine {
  productId: number
  name: string
  priceCents: number
  quantity: number
  categoryId?: number
}

export type AddResult = 'added' | 'stock-limit' | 'cart-full'

/** Browsers drop a cookie larger than about 4 kB without saying so. */
const MAX_COOKIE_LENGTH = 3800

/** Cookie-backed state is shared by SSR and the browser without touching window during render. */
export function useCart() {
  const lines = useCookie<CartLine[]>('graphmart-cart', { default: () => [], sameSite: 'lax' })
  const count = computed(() => lines.value.reduce((sum, line) => sum + line.quantity, 0))
  const totalCents = computed(() => lines.value.reduce((sum, line) => sum + line.priceCents * line.quantity, 0))
  function add(product: {
    id: number
    name: string
    priceCents: number
    categoryId?: number
    stock?: number
  }): AddResult {
    const found = lines.value.find((line) => line.productId === product.id)
    if ((found?.quantity ?? 0) >= Math.min(product.stock ?? 99, 99)) return 'stock-limit'
    const next = found
      ? lines.value.map((line) => (line === found ? { ...line, quantity: line.quantity + 1 } : line))
      : [
          ...lines.value,
          {
            productId: product.id,
            name: product.name,
            priceCents: product.priceCents,
            quantity: 1,
            categoryId: product.categoryId,
          },
        ]
    if (encodeURIComponent(JSON.stringify(next)).length > MAX_COOKIE_LENGTH) return 'cart-full'
    lines.value = next
    return 'added'
  }
  function setQuantity(productId: number, quantity: number) {
    if (quantity <= 0) lines.value = lines.value.filter((line) => line.productId !== productId)
    else
      lines.value = lines.value.map((line) =>
        line.productId === productId ? { ...line, quantity: Math.min(quantity, 99) } : line,
      )
  }
  function clear() {
    lines.value = []
  }
  return { lines, count, totalCents, add, setQuantity, clear }
}
