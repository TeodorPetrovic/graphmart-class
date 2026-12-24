import type { ProductSummary } from '#shared/types/api'
import { useCart } from '~/composables/useCart'

/** Adds one item and reports the outcome in a toast. */
export function useAddToCart() {
  const cart = useCart()
  const toast = useToast()
  return (product: ProductSummary) => {
    const name = productName(product.name)
    const result = cart.add(product)
    const viewCart = [{ label: 'View cart', to: '/cart' }]
    if (result === 'added') toast.add({ title: 'Added to cart', description: name, actions: viewCart })
    else if (result === 'stock-limit')
      toast.add({
        title: 'No more in stock',
        description: `Your cart already has all available units of ${name}.`,
        color: 'error',
        actions: viewCart,
      })
    else
      toast.add({
        title: 'Cart is full',
        description: 'Check out or remove a product before adding another.',
        color: 'error',
        actions: viewCart,
      })
    return result
  }
}
