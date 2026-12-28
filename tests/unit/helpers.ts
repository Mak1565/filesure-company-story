import { ingestDataset } from '../../src/data/ingest'
import type { Dataset } from '../../src/data/types'

export function account(year: number, revenue: number, profit: number, extra: Record<string, unknown> = {}) {
  return {
    id: 'A' + year,
    form: 'Accounts',
    filed: (year + 1) + '-10-01',
    financial_year: year + '-' + String((year + 1) % 100).padStart(2, '0'),
    unit: 'lakhs',
    revenue,
    profit,
    ...extra,
  }
}

export function process(filings: unknown[]): Dataset {
  const result = ingestDataset({ company: 'Example', filings })
  if (!result.ok) throw new Error(result.reason)
  return result.data
}
