import { describe, expect, test } from 'bun:test'
import type {
  BenchmarkReport,
  ProductDetailResponse,
  ReviewView,
  RunScenarioResponse,
  ScenarioInfo,
  SyncEventView,
} from '../shared/types/api'
import { projectionIsTerminal, projectionState } from '../shared/utils/projection-status'
import { addReviewToProductDetail } from '../shared/utils/product-review'
import { renderReport, type ScenarioNotes } from '../server/modules/lab/report-markdown'

const pendingEvent: SyncEventView = {
  id: 'event-1',
  type: 'order.placed',
  createdAt: '2026-01-01T00:00:00.000Z',
  processedAt: null,
  lagMs: null,
  attempts: 0,
  error: null,
}

describe('cart projection status', () => {
  test('a terminal failure is reported as failed even though processedAt is set', () => {
    const failed = {
      ...pendingEvent,
      attempts: 5,
      processedAt: '2026-01-01T00:00:02.000Z',
      lagMs: 2000,
      error: 'Neo4j rejected the write',
    }
    expect(projectionState(failed)).toEqual({ state: 'failed', error: 'Neo4j rejected the write' })
    expect(projectionIsTerminal(failed)).toBe(true)
  })

  test('a successful copy is not confused with a retrying event that still has an error', () => {
    const copied = {
      ...pendingEvent,
      attempts: 1,
      processedAt: '2026-01-01T00:00:01.000Z',
      lagMs: 1000,
    }
    expect(projectionState(copied)).toEqual({
      state: 'copied',
      processedAt: '2026-01-01T00:00:01.000Z',
    })
    expect(projectionIsTerminal(copied)).toBe(true)

    const retrying = { ...pendingEvent, attempts: 2, error: 'Temporary timeout' }
    expect(projectionState(retrying)).toEqual({ state: 'waiting' })
    expect(projectionIsTerminal(retrying)).toBe(false)
  })
})

function review(id: number, rating = 5): ReviewView {
  return {
    id,
    userId: 7,
    userName: 'Test Shopper',
    rating,
    title: `Review ${id}`,
    body: 'A useful review body.',
    helpfulVotes: 0,
    createdAt: `2026-01-${String(id).padStart(2, '0')}T00:00:00.000Z`,
  }
}

function productDetail(): ProductDetailResponse {
  return {
    product: {
      id: 1,
      name: 'Test Laptop',
      brand: 'Test Brand',
      categoryId: 3,
      priceCents: 120000,
      stock: 4,
      rating: 4,
      ratingCount: 10,
      sku: 'TEST-1',
      description: 'A test laptop.',
      attributes: {},
      tags: [],
      breadcrumbs: [],
    },
    reviews: Array.from({ length: 10 }, (_, index) => review(index + 1, 4)),
    alsoBought: [],
    trace: [],
  }
}

describe('review cache update', () => {
  test('prepends the review, updates the summary, and keeps the ten newest reviews', () => {
    const detail = productDetail()
    const updated = addReviewToProductDetail(detail, review(11))

    expect(updated.product.ratingCount).toBe(11)
    expect(updated.product.rating).toBe(4.09)
    expect(updated.reviews).toHaveLength(10)
    expect(updated.reviews[0]?.id).toBe(11)
    expect(updated.reviews.at(-1)?.id).toBe(9)
    expect(detail.product.ratingCount).toBe(10)
    expect(detail.reviews).toHaveLength(10)
  })
})

function benchmarkRun(scenarioId: string, iterations: number): RunScenarioResponse {
  return {
    scenarioId,
    params: { userId: 1, depth: 5 },
    resultsMatch: true,
    results: [
      {
        engine: 'mysql',
        ok: true,
        error: null,
        timedOut: false,
        iterations,
        minMs: 1,
        medianMs: 10,
        p95Ms: 12,
        rowCount: 1,
        rows: [],
      },
    ],
  }
}

const scenarioInfo: ScenarioInfo = {
  id: 'friends-network',
  lecture: 2,
  order: 9,
  title: 'Friends network',
  question: 'How many users are first reached at each minimum follow depth?',
  relationalPain: 'SQL repeats a recursive join.',
  nosqlWin: 'Neo4j follows stored relationships.',
  talkingPoints: [],
  params: [],
  engines: [
    {
      engine: 'mysql',
      label: 'Recursive CTE',
      language: 'sql',
      query: 'SELECT 1',
      notes: [],
    },
  ],
}

describe('benchmark report run counts', () => {
  test('lecture rows use the overview run count and scaling rows show their own count', () => {
    const report: BenchmarkReport = {
      generatedAt: '2026-01-01T00:00:00.000Z',
      scale: 'medium',
      machine: 'Test machine',
      iterations: 7,
      results: [benchmarkRun('friends-network', 7)],
      scaling: [benchmarkRun('friends-network', 3)],
    }
    const notes: ScenarioNotes[] = [{ info: scenarioInfo, explains: [] }]
    const markdown = renderReport(report, notes)

    expect(markdown).toContain('Lecture tables use the median of 7 runs')
    expect(markdown).toContain('Same rows | Runs |')
    const scalingRow = markdown.split('\n').find((line) => line.startsWith('| friends-network (userId=1, depth=5)'))
    expect(scalingRow?.endsWith('| 3 |')).toBe(true)
  })
})
