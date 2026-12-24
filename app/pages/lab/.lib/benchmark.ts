// Kept in a dot directory so Nuxt's page and component file scans ignore these helpers.
import type { BenchmarkReport, EngineId, RunScenarioResponse } from '#shared/types/api'
import { SCALES } from '#shared/utils/demo'
import { ENGINE_NAMES } from '~/utils/engine-names'
import savedBenchmark from '../../../components/lab/saved-benchmark.json'

const ENGINES: EngineId[] = ['mysql', 'mongo', 'neo4j']

type SavedRun = (typeof savedBenchmark.results)[number] | (typeof savedBenchmark.scaling)[number]

function savedEngine(value: string): EngineId {
  const engine = ENGINES.find((item) => item === value)
  if (!engine) throw new Error(`Unknown engine in saved benchmark: ${value}`)
  return engine
}

function savedParams(params: object): Record<string, number | string> {
  const result: Record<string, number | string> = {}
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'number' || typeof value === 'string') result[key] = value
  }
  return result
}

function savedRun(run: SavedRun): RunScenarioResponse {
  return {
    scenarioId: run.scenarioId,
    params: savedParams(run.params),
    resultsMatch: run.resultsMatch,
    results: run.results.map((result) => ({
      engine: savedEngine(result.engine),
      ok: result.ok,
      error: result.error,
      timedOut: result.timedOut,
      iterations: result.iterations,
      minMs: result.minMs,
      medianMs: result.medianMs,
      p95Ms: result.p95Ms,
      rowCount: result.rowCount,
      rows: [],
    })),
  }
}

/**
 * The timings from the last committed `bun run bench` (row samples removed). A fresh report in
 * `.data/benchmark-report.json` wins at runtime; this copy keeps the comparison pages showing
 * measured numbers in a clean checkout, where `.data` does not exist.
 */
export const BUNDLED_REPORT: BenchmarkReport = {
  generatedAt: savedBenchmark.generatedAt,
  scale: savedBenchmark.scale,
  machine: savedBenchmark.machine,
  iterations: savedBenchmark.iterations,
  results: savedBenchmark.results.map(savedRun),
  scaling: savedBenchmark.scaling.map(savedRun),
}

/** The live report when the server has one, otherwise the bundled measurement. */
export function reportOrDefault(live: BenchmarkReport | null | undefined): BenchmarkReport {
  return live ?? BUNDLED_REPORT
}

/** Median milliseconds for one engine in one saved run, or null when it did not finish. */
export function medianFor(run: RunScenarioResponse | undefined, engine: EngineId): number | null {
  const result = run?.results.find((item) => item.engine === engine)
  return result?.ok && result.medianMs !== null ? result.medianMs : null
}

/** The engine with the smallest median among the successful ones. */
export function fastestEngine(run: RunScenarioResponse): EngineId | null {
  let fastest: { engine: EngineId; median: number } | null = null
  for (const result of run.results) {
    if (!result.ok || result.medianMs === null) continue
    if (!fastest || result.medianMs < fastest.median) {
      fastest = { engine: result.engine, median: result.medianMs }
    }
  }
  return fastest?.engine ?? null
}

/** "MySQL 1.97, MongoDB 2.44" for the engines that answered. */
export function timeList(run: RunScenarioResponse | undefined): string {
  if (!run) return ''
  return ENGINES.flatMap((engine) => {
    const median = medianFor(run, engine)
    return median === null ? [] : [`${ENGINE_NAMES[engine]} ${median.toFixed(2)}`]
  }).join(', ')
}

/** "userId=1, depth=3" for a saved run, or "default settings". */
export function paramsLabel(params: Record<string, number | string>): string {
  const entries = Object.entries(params)
  return entries.length ? entries.map(([key, value]) => `${key}=${value}`).join(', ') : 'default settings'
}

/** Dataset size for the scale name stored in the report. */
export function scaleCounts(scale: string) {
  if (scale !== 'small' && scale !== 'medium' && scale !== 'large') return null
  return SCALES[scale]
}

/** Saved runs for one scenario, keyed by parameters so the main run wins over a duplicate scaling point. */
export function savedRunsFor(report: BenchmarkReport, scenarioId: string): RunScenarioResponse[] {
  const runs = new Map<string, RunScenarioResponse>()
  for (const run of [...report.results, ...(report.scaling ?? [])]) {
    if (run.scenarioId !== scenarioId) continue
    const key = JSON.stringify(Object.entries(run.params).sort(([a], [b]) => a.localeCompare(b)))
    if (!runs.has(key)) runs.set(key, run)
  }
  return [...runs.values()]
}
