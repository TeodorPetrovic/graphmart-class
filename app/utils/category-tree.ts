import type { CategoryNode } from '#shared/types/api'

export function findCategory(
  nodes: CategoryNode[],
  id: number,
  ancestors: CategoryNode[] = [],
): { category: CategoryNode; ancestors: CategoryNode[] } | undefined {
  for (const category of nodes) {
    if (category.id === id) return { category, ancestors }
    const found = findCategory(category.children, id, [...ancestors, category])
    if (found) return found
  }
}

export function flattenCategories(nodes: CategoryNode[], depth = 0): { node: CategoryNode; depth: number }[] {
  return nodes.flatMap((node) => [{ node, depth }, ...flattenCategories(node.children, depth + 1)])
}
