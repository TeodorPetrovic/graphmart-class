/** Seeded names were built by cutting the final "s" off the category, which broke these three words. */
export function productName(name: string): string {
  return name
    .replace(/\bLense\b/g, 'Lens')
    .replace(/\bWatche\b/g, 'Watch')
    .replace(/\bMice\b/g, 'Mouse')
}
