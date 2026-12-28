import { datasetSchema, filingSchema, financialYearLabel, financialYearStart, normalizeDate, toInr } from './schema.js'
import type { Dataset, Evidence, IngestionResult, Issue, Period, SourceRow } from './types.js'
import { hasLossyJsonNumber } from './jsonNumbers.js'

const MAX_JSON_LENGTH = 5_000_000

export function ingestJson(text: string): IngestionResult {
  if (!text.trim()) return { ok: false, reason: 'No data was provided.' }
  if (text.length > MAX_JSON_LENGTH) return { ok: false, reason: 'The JSON exceeds the supported size.' }
  try {
    if (hasLossyJsonNumber(text)) return { ok: false, reason: 'A JSON number exceeds supported decimal precision.' }
    return ingestDataset(JSON.parse(text) as unknown)
  } catch {
    return { ok: false, reason: 'The input is not valid JSON.' }
  }
}

function indexes(records: Evidence[]): number[] {
  return [...new Set(records)].flatMap(r => r.sources.map(s => s.index)).sort((a, b) => a - b)
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function ingestDataset(input: unknown): IngestionResult {
  const root = datasetSchema.safeParse(input)
  if (!root.success) return { ok: false, reason: 'Expected a company name and an array of filings.' }
  const { company, note, filings } = root.data
  const issues: Issue[] = []
  const rejected: Dataset['rejected'] = []
  const invalidAccountYears = new Set<string>()
  const groups = new Map<string, Map<string, Evidence>>()
  const add = (issue: Issue) => { issues.push(issue) }
  let previous: Evidence | null = null
  const outOfOrder: Evidence[] = []
  const localDates: Evidence[] = []
  const nonLakh: Evidence[] = []
  function reject(raw: unknown, index: number, message: string) {
    rejected.push({ index, raw })
    const years: string[] = []
    if (typeof raw === 'object' && raw !== null && 'form' in raw && raw.form === 'Accounts' &&
      'financial_year' in raw && typeof raw.financial_year === 'string' && financialYearStart(raw.financial_year) !== null) {
      invalidAccountYears.add(raw.financial_year)
      years.push(raw.financial_year)
    }
    add({ code: 'invalid-record', kind: 'error', message, indexes: [index], years })
  }

  filings.forEach((raw, offset) => {
    const index = offset + 1
    const parsed = filingSchema.safeParse(raw)
    if (!parsed.success) {
      reject(raw, index, 'A filing has missing or unsupported fields and was excluded.')
      return
    }
    const filing = parsed.data
    const filed = normalizeDate(filing.filed)
    if (!filed || (filing.financial_year !== null && financialYearStart(filing.financial_year) === null)) {
      reject(raw, index, 'A filing has an invalid date or financial year and was excluded.')
      return
    }
    let amountsInr: Evidence['amountsInr'] = null
    if (filing.form === 'Accounts') {
      const revenue = toInr(filing.revenue, filing.unit)
      const profit = toInr(filing.profit, filing.unit)
      if (revenue === null || profit === null) {
        reject(raw, index, 'An account amount exceeds the supported range or paise precision.')
        return
      }
      amountsInr = { revenue, profit }
    }
    const source: SourceRow = { index, raw, filedRaw: filing.filed }
    // Schema parsing gives fields a stable order. Only the date is canonicalized
    // for duplicate comparison. Differences in reported units or values remain evidence.
    const signature = JSON.stringify({ ...filing, filed })
    const variants = groups.get(filing.id) ?? new Map<string, Evidence>()
    const existing = variants.get(signature)
    const record: Evidence = existing ?? { filing, filed, sources: [], status: filing.form === 'Accounts' ? 'primary' : 'event', amountsInr }
    record.sources.push(source)
    variants.set(signature, record)
    groups.set(filing.id, variants)
    if (previous && previous.filed > filed) outOfOrder.push(previous, record)
    previous = record
    if (filing.filed.includes('/')) localDates.push(record)
    if (filing.form === 'Accounts' && filing.unit !== 'lakhs') nonLakh.push(record)
  })

  const records = [...groups.values()].flatMap(variants => [...variants.values()])
  const uniqueIndexes = (rows: Evidence[]) => [...new Set(indexes(rows))]
  for (const variants of groups.values()) {
    const rows = [...variants.values()]
    if (rows.length > 1) {
      rows.forEach(r => { r.status = 'conflict' })
      add({ code: 'id-conflict', kind: 'error', message: 'The same filing ID has conflicting content. All versions were excluded.', indexes: indexes(rows), years: rows.flatMap(r => r.filing.financial_year ? [r.filing.financial_year] : []) })
    } else {
      const row = rows[0]
      if (row && row.sources.length > 1) add({ code: 'DQ-03', kind: 'resolved', message: 'Equivalent source rows are represented once; all references are retained.', indexes: indexes(rows), years: row.filing.financial_year ? [row.filing.financial_year] : [] })
    }
  }
  if (localDates.length) add({ code: 'DQ-02', kind: 'resolved', message: 'Supported date formats were normalized to ISO dates.', indexes: uniqueIndexes(localDates), years: [] })
  if (nonLakh.length) add({ code: 'DQ-01', kind: 'resolved', message: 'Reported monetary units were converted to INR. Original amounts and units are retained.', indexes: uniqueIndexes(nonLakh), years: [] })
  if (outOfOrder.length) add({ code: 'DQ-08', kind: 'resolved', message: 'Source rows are not in filing-date order. Events are sorted by date and accounts by financial year.', indexes: uniqueIndexes(outOfOrder), years: [] })

  const accountGroups = new Map<string, Evidence[]>()
  for (const record of records) {
    if (record.filing.form !== 'Accounts') continue
    const year = record.filing.financial_year
    const group = accountGroups.get(year) ?? []
    group.push(record)
    accountGroups.set(year, group)
  }
  const selected = new Map<string, Evidence>()
  for (const [year, rows] of accountGroups) {
    if (invalidAccountYears.has(year)) {
      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })
      continue
    }
    if (rows.some(r => r.status === 'conflict')) {
      rows.filter(r => r.status !== 'conflict').forEach(r => { r.status = 'ambiguous' })
      continue
    }
    if (rows.length === 1 && rows[0]) {
      selected.set(year, rows[0])
      continue
    }
    const revised = rows.filter(r => r.filing.form === 'Accounts' && r.filing.note?.trim().toLowerCase() === 'revised')
    const candidate = revised.length === 1 ? revised[0] : undefined
    if (candidate && rows.every(r => r === candidate || r.filed < candidate.filed)) {
      rows.filter(r => r !== candidate).forEach(r => { r.status = 'superseded' })
      selected.set(year, candidate)
      add({ code: 'DQ-05', kind: 'resolved', message: 'The explicitly revised, later account is primary. Earlier accounts remain available as superseded evidence.', indexes: indexes(rows), years: [year] })
    } else {
      rows.forEach(r => { r.status = 'ambiguous' })
      add({ code: 'ambiguous-accounts', kind: 'warning', message: 'Multiple accounts lack an unambiguous later revision. No account was selected.', indexes: indexes(rows), years: [year] })
    }
  }

  const starts = [...new Set([...accountGroups.keys(), ...invalidAccountYears])].map(y => financialYearStart(y) as number).sort((a, b) => a - b)
  const periods: Period[] = []
  const first = starts[0]
  const last = starts[starts.length - 1]
  if (first !== undefined && last !== undefined) {
    for (let y = first; y <= last; y++) {
      const year = financialYearLabel(y)
      const record = selected.get(year) ?? null
      const state = invalidAccountYears.has(year) ? 'invalid' : record ? 'available' : accountGroups.has(year) ? 'ambiguous' : 'missing'
      periods.push({ year, state, record, suspect: false })
      if (state === 'missing') add({ code: 'DQ-04', kind: 'warning', message: 'No Accounts filing is available for this financial year. Values are missing.', indexes: [], years: [year] })
    }
  }
  detectMagnitudeAnomalies(periods, add)
  const events = records.filter(r => r.status === 'event').sort((a, b) =>
    compareText(a.filed, b.filed) || a.sources[0]!.index - b.sources[0]!.index)
  detectLoanChronology(events, add)
  const returns = events.filter(r => r.filing.form === 'Annual return')
  if (returns.length) add({ code: 'DQ-09', kind: 'info', message: 'Annual returns describe only the financial years reported. Other years have no shareholder observation in this dataset.', indexes: indexes(returns), years: returns.flatMap(r => r.filing.financial_year ? [r.filing.financial_year] : []) })

  return { ok: true, data: { company, note: note ?? null, records, events, periods, issues, rawCount: filings.length, rejected } }
}

type AddIssue = (issue: Issue) => void

/** Group observed positive revenues into levels separated by tenfold jumps.
 * An isolated interior level suggests a run to review. A lasting step flags
 * only its first observation. Missing years never become comparison bases. */
function detectMagnitudeAnomalies(periods: Period[], add: AddIssue): void {
  const observed = periods.filter(p => p.record?.amountsInr)
  const revenue = (p: Period) => p.record!.amountsInr!.revenue
  const flag = (p: Period, message: string) => {
    if (p.suspect) return
    p.suspect = true
    add({ code: 'DQ-07', kind: 'warning', message, indexes: indexes([p.record!]), years: [p.year] })
  }
  const levels: Period[][] = []
  for (const p of observed) {
    const last = levels[levels.length - 1]
    const prior = last?.[last.length - 1]
    if (revenue(p) <= 0) {
      levels.push([p])
    } else if (!last || !prior || revenue(prior) <= 0 ||
      Math.max(revenue(p), revenue(prior)) / Math.min(revenue(p), revenue(prior)) >= 10) {
      levels.push([p])
    } else last.push(p)
  }
  const direction = (a: number, b: number) => a > 0 && b > 0 && a / b >= 10 ? 1
    : a > 0 && b > 0 && b / a >= 10 ? -1 : 0
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i]!
    const first = level[0]!
    const last = level[level.length - 1]!
    const before = levels[i - 1]?.at(-1)
    const after = levels[i + 1]?.[0]
    const a = revenue(first)
    if (a <= 0) {
      if (a < 0 || (before && after && revenue(before) > 0 && revenue(after) > 0) ||
        (before && revenue(before) > 0 && levels[i - 1]!.length >= 2)) {
        flag(first, 'Nonpositive reported revenue needs review in this context. The value remains as reported.')
      }
      continue
    }
    const left = before ? direction(a, revenue(before)) : 0
    const right = after ? direction(revenue(last), revenue(after)) : 0
    if (left !== 0 && left === right) {
      for (const p of level) flag(p, 'A reported revenue level differs at least tenfold from the levels on both sides. This run needs review.')
    } else if (i === 0 && levels.length === 2 && level.length === 1 && (levels[1]?.length ?? 0) >= 2 &&
      direction(a, revenue(levels[1]![0]!)) !== 0) {
      flag(first, 'An endpoint revenue observation differs sharply from the neighboring reported level. Its magnitude needs review.')
    } else if (before?.suspect) {
      // The prior flagged level already explains this boundary for review.
      continue
    } else if (level.length === 1 && i === levels.length - 1 && left !== 0) {
      flag(first, 'An endpoint revenue observation differs sharply from the neighboring reported level. Its magnitude needs review.')
    } else if (before && left !== 0) {
      flag(first, 'An abrupt change begins a new reported revenue level. The transition needs review and may reflect a genuine change.')
    }
  }
}

function detectLoanChronology(events: Dataset['events'], add: AddIssue): void {
  const loans = new Map<string, { registered: Evidence[]; repaid: Evidence[] }>()
  for (const event of events) {
    const f = event.filing
    if (f.form !== 'Loan registered' && f.form !== 'Loan repaid') continue
    const key = JSON.stringify([f.lender, f.amount_inr])
    const group = loans.get(key) ?? { registered: [], repaid: [] }
    if (f.form === 'Loan registered') group.registered.push(event)
    else group.repaid.push(event)
    loans.set(key, group)
  }
  for (const group of loans.values()) {
    const firstRepayment = group.repaid[0]
    const lastRegistration = group.registered[group.registered.length - 1]
    if (firstRepayment && lastRegistration && firstRepayment.filed < lastRegistration.filed) {
      add({ code: 'DQ-06', kind: 'warning', message: 'A repayment predates a registration with the same lender and amount. The records do not establish that they refer to the same loan.', indexes: indexes([...group.registered, ...group.repaid]), years: [] })
    }
  }
}
