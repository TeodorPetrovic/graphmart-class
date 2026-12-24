// Kept in a dot directory so Nuxt's page and component file scans ignore these helpers.
export interface ShopLink {
  to: string
  label: string
  /** One sentence that says what the student should look at there. */
  note: string
}

/**
 * Where each comparison question appears in the shop. The scenario ids are the ones in
 * `server/modules/lab/registry.ts`; the routes are the shop pages.
 */
const LINKS: Record<string, ShopLink[]> = {
  'product-page': [
    {
      to: '/products/1',
      label: 'Product 1',
      note: 'The product page loads the product document, its reviews and the "also bought" list in one screen.',
    },
  ],
  'attribute-filter': [
    {
      to: '/catalog?categoryId=3',
      label: 'Laptops',
      note: 'The colour, memory and Wi-Fi filters send the same attribute predicates.',
    },
  ],
  'order-history': [
    {
      to: '/orders',
      label: 'Orders',
      note: 'Each order row keeps the item name and price from the day it was placed.',
    },
  ],
  'faceted-search': [
    {
      to: '/catalog',
      label: 'Products',
      note: 'The filter counts next to the Products controls come from the same kind of aggregation.',
    },
  ],
  'monthly-revenue': [
    {
      to: '/admin/analytics',
      label: 'Sales',
      note: 'Revenue by month on Sales is the simpler form of the same report.',
    },
  ],
  'top-spenders': [
    {
      to: '/admin/analytics',
      label: 'Sales',
      note: 'The top customers table on Sales answers the simpler version of this question.',
    },
  ],
  'index-impact': [
    {
      to: '/orders',
      label: 'Orders',
      note: 'Orders reads one customer order history with the user and date index.',
    },
  ],
  'category-tree': [
    {
      to: '/catalog?categoryId=1',
      label: 'Electronics',
      note: 'Choosing a category in Products walks the same category subtree.',
    },
  ],
  'friends-network': [
    {
      to: '/social',
      label: 'People, Network tab',
      note: 'Network draws the people reached in one, two and three steps.',
    },
  ],
  'people-you-may-know': [
    {
      to: '/social',
      label: 'People, Suggestions tab',
      note: 'The table names the mutual friends behind each suggested account.',
    },
  ],
  'also-bought': [
    {
      to: '/products/1',
      label: 'Product 1',
      note: 'The "also bought" section asks the same two-hop question.',
    },
  ],
  'social-recommendations': [
    {
      to: '/recommendations',
      label: 'Recommendations',
      note: 'The social list shows products bought by people you follow and people they follow.',
    },
  ],
  'shortest-path': [
    {
      to: '/social',
      label: 'People, Connect two people tab',
      note: 'Pick two accounts to see the shortest chain of follows between them.',
    },
  ],
  'referral-chain': [
    {
      to: '/social',
      label: 'People, Referrals tab',
      note: 'Referrals counts the people brought in at each level of the referral tree.',
    },
  ],
  'fraud-rings': [
    {
      to: '/admin/fraud',
      label: 'Fraud review',
      note: 'Fraud review lists groups that share a card, device or address and draws their graph.',
    },
  ],
  'delivery-route': [
    {
      to: '/admin/logistics',
      label: 'Delivery',
      note: 'Delivery compares the fastest, shortest and fewest-stop route between two warehouses.',
    },
  ],
  'polyglot-recommendation': [
    {
      to: '/',
      label: 'For you',
      note: 'The lists on For you rank product ids in Neo4j and load the product details from MongoDB.',
    },
  ],
}

export function shopLinksFor(scenarioId: string): ShopLink[] {
  return LINKS[scenarioId] ?? []
}
