import type { Graph } from '#shared/types/api'

interface Point {
  x: number
  y: number
}

const withPositions = (graph: Graph, positions: Map<string, Point>): Graph => ({
  nodes: graph.nodes.map((node) => ({ ...node, props: { ...node.props, ...positions.get(node.id) } })),
  edges: graph.edges,
})

/**
 * Places each warehouse roughly by longitude and latitude. Cities that would sit on top of each
 * other are pushed apart so every name can be read.
 */
export function placeWarehouses(
  graph: Graph,
  warehouses: { id: number; lat: number; lng: number }[],
  /** A narrow screen gets a taller drawing, so fitting it does not shrink the names away. */
  narrow = false,
): Graph {
  if (!warehouses.length) return graph
  const minLng = Math.min(...warehouses.map((item) => item.lng))
  const maxLat = Math.max(...warehouses.map((item) => item.lat))
  const width = Math.max(...warehouses.map((item) => item.lng)) - minLng || 1
  const height = maxLat - Math.min(...warehouses.map((item) => item.lat)) || 1
  const box = narrow ? { width: 330, height: 460, gap: 62 } : { width: 760, height: 360, gap: 80 }
  const points = warehouses.map((item) => ({
    id: item.id,
    x: ((item.lng - minLng) / width) * box.width,
    y: ((maxLat - item.lat) / height) * box.height,
  }))
  const { gap } = box
  for (let pass = 0; pass < 40; pass++) {
    for (const [index, a] of points.entries()) {
      for (const b of points.slice(index + 1)) {
        const dx = b.x - a.x || 1
        const dy = b.y - a.y
        const distance = Math.hypot(dx, dy)
        if (distance >= gap) continue
        const push = (gap - distance) / 2 / distance
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
    }
  }
  const byId = new Map(points.map((point) => [`Warehouse:${point.id}`, { x: point.x, y: point.y }]))
  return withPositions(graph, byId)
}

/**
 * Accounts in two outer columns and the cards, devices and addresses they share in the middle, so
 * that no label sits on another. The kind of each middle node says what the line to it means.
 */
export function placeSharedDetails(graph: Graph): Graph {
  const accounts = graph.nodes.filter((node) => node.kind === 'User')
  const shared = graph.nodes.filter((node) => node.kind !== 'User')
  const half = Math.ceil(accounts.length / 2)
  const rowGap = 90
  const tallest = Math.max(half, shared.length)
  const column = (count: number, x: number, index: number): Point => ({
    x,
    y: (index + (tallest - count) / 2) * rowGap,
  })
  const positions = new Map<string, Point>()
  accounts.forEach((node, index) => {
    const left = index < half
    positions.set(node.id, column(left ? half : accounts.length - half, left ? 0 : 520, left ? index : index - half))
  })
  shared.forEach((node, index) => positions.set(node.id, column(shared.length, 260, index)))
  const placed = withPositions(graph, positions)
  // Stored address keys read "street|city|zip".
  return { ...placed, nodes: placed.nodes.map((node) => ({ ...node, label: node.label.replaceAll('|', ', ') })) }
}
