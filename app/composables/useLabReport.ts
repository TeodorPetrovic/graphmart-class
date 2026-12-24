import type { BenchmarkReportResponse } from '#shared/types/api'
import { reportOrDefault } from '~/pages/lab/.lib/benchmark'

/** The saved benchmark: a local `bun run bench` report, or else the one committed with the app. */
export function useLabReport() {
  const { data } = useFetch<BenchmarkReportResponse>('/api/lab/report')
  const report = computed(() => reportOrDefault(data.value?.report))
  /** True for the committed copy, which was measured on the author's computer. */
  const bundled = computed(() => !data.value?.report)
  return { report, bundled }
}
