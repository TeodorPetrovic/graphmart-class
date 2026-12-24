/** Photo sets per product category: [file prefix, number of photos, what the photo shows]. */
const PHOTO_SETS: Record<number, [string, number, string]> = {
  3: ['laptop', 10, 'laptop'],
  4: ['desktop', 6, 'desktop computer'],
  6: ['processor', 6, 'processor'],
  9: ['case-fan', 6, 'case fan'],
  11: ['smartphone', 12, 'smartphone'],
  12: ['tablet', 6, 'tablet'],
  14: ['headphones', 6, 'headphones'],
  15: ['speaker', 6, 'speaker'],
  17: ['camera', 5, 'camera'],
  18: ['lens', 6, 'camera lens'],
  20: ['console', 2, 'game console'],
  21: ['controller', 6, 'game controller'],
  23: ['router', 6, 'router'],
  24: ['mesh', 5, 'mesh system'],
  27: ['lighting', 6, 'lamp'],
  28: ['security', 6, 'security camera'],
  30: ['coffee-maker', 6, 'coffee maker'],
  32: ['air-purifier', 6, 'air purifier'],
  35: ['book', 6, 'book'],
  37: ['vinyl', 6, 'vinyl record sleeve'],
  39: ['printer', 6, 'printer'],
  40: ['monitor', 6, 'monitor'],
  41: ['keyboard', 6, 'keyboard'],
  42: ['mouse', 6, 'mouse'],
  44: ['ssd', 6, 'solid state drive'],
  46: ['fitness-tracker', 6, 'fitness tracker'],
  47: ['watch', 6, 'watch'],
  49: ['camera-bag', 6, 'camera bag'],
  51: ['charger', 6, 'charger'],
}

/** The same product always gets the same photo. A category without photos gets none, never a wrong one. */
export function productPhoto(categoryId: number, productId: number): { src: string; kind: string } | undefined {
  const set = PHOTO_SETS[categoryId]
  if (!set) return undefined
  const [prefix, count, kind] = set
  // Spread consecutive and even-only ids over the whole set.
  const variant = ((Math.imul(productId, 0x9e3779b1) >>> 16) % count) + 1
  return { src: `/images/products/${prefix}-${variant}.webp`, kind }
}
