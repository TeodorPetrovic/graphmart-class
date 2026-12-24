# Interface rules

Follow these when changing pages.

## Layout

- One title per page, in the top bar. No eyebrow label, hero banner or greeting.
- A section is a heading and its content (`PageSection`). Do not wrap sections in cards.
- Lists of records are tables (`DataTable`) or divided rows (`ProductList`). No card grids.
- Numbers go in a `StatRow` or a right-aligned column with tabular figures.
- Show one primary button per task. Other actions are outline or link buttons.

## Style

- Black, white and zinc grey. Colour only for errors, warnings and graph node kinds.
- Small corner radius. No gradients, shadows or tinted panels.
- Icons only in the sidebar. No decorative icons beside headings, buttons or messages.
- No badges for ordinary values. Write them as text.
- Use Nuxt UI components for controls.

## Storefront

The customer pages (everything outside `/admin`) follow a normal retail layout, which was asked for
and overrides the rules above:

- Products are a card grid with a photo, name, rating, price and Add to cart.
- One muted blue accent. Icons for search, cart, menu, categories and filters.
- Controls are the shadcn-vue components in `app/components/ui`.
- Each page starts with breadcrumbs and its own title.
- No discounts, badges or stock claims that the data does not contain.

## Admin

The `/admin` pages use the storefront's colours and controls, which was asked for and overrides the
layout and style rules above:

- Each page starts with its own title (`AdminPageHeader`). The top bar shows where it sits in the menu.
- Each group of related content is a card (`AdminCard`). A dashed card holds saved measurements,
  so they cannot be taken for numbers measured just now.
- Results that compare databases sit in matching columns or cards with units, in the same order:
  MySQL, MongoDB, Neo4j. The lowest median is highlighted. Long output sits behind a collapsible.

## Text

- Name things plainly: "Products", "Check order". No slogans.
- Add a description only when someone needs it to use the page.
- Every sentence states a fact the reader does not already see on screen.
- No em dashes, no groups of three for rhythm, no "not X but Y".
- Explanations of how a feature works go behind "How this works", not on the page.
