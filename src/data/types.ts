import type { Filing } from './schema.js'

export type IssueCode = 'DQ-01' | 'DQ-02' | 'DQ-03' | 'DQ-04' | 'DQ-05' |
  'DQ-06' | 'DQ-07' | 'DQ-08' | 'DQ-09' | 'invalid-record' | 'id-conflict' | 'ambiguous-accounts'
export type Issue = {
  code: IssueCode
  kind: 'resolved' | 'warning' | 'error' | 'info'
  message: string
  indexes: number[]
  years: string[]
}
export type SourceRow = { index: number; raw: unknown; filedRaw: string }
export type RecordStatus = 'primary' | 'event' | 'superseded' | 'ambiguous' | 'conflict'
export type Evidence = {
  filing: Filing
  filed: string
  sources: SourceRow[]
  status: RecordStatus
  amountsInr: { revenue: number; profit: number } | null
}
export type Period = {
  year: string
  state: 'available' | 'missing' | 'ambiguous' | 'invalid'
  record: Evidence | null
  suspect: boolean
}
export type Dataset = {
  company: string
  note: string | null
  records: Evidence[]
  events: Evidence[]
  periods: Period[]
  issues: Issue[]
  rawCount: number
  rejected: { index: number; raw: unknown }[]
}
export type IngestionResult =
  | { ok: true; data: Dataset }
  | { ok: false; reason: string }
