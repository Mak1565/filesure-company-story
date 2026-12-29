import { z } from 'zod'
import { factSchema, type Fact } from '../../src/data/assistant.js'
import { financialYearStart } from '../../src/data/schema.js'
import type { Dataset, Evidence, Issue, Period } from '../../src/data/types.js'
import { financialOverview, profitChange, reportedAmounts, reportedMargin, revenueYoY } from '../../src/lib/financials.js'
import { formatLakh, formatPercent } from '../../src/lib/format.js'
import { eventDescription } from '../../src/lib/events.js'

const period = z.string().describe('YYYY-YY, or latest for the most recent FY')
const issueCode = z.enum(['warnings','DQ-01','DQ-02','DQ-03','DQ-04','DQ-05','DQ-06','DQ-07','DQ-08','DQ-09'])
export const tools = {
  metrics: { description: 'Reported revenue, profit and margin for one FY or latest. Includes chart cautions.',
    args: z.strictObject({ year: period }) },
  compare: { description: 'Compare two FYs in chronological order. Use previous for the earlier year of a YoY question.',
    args: z.strictObject({ earlier: z.string(), later: period }) },
  events: { description: 'Corporate events by type and optional calendar filing year (four digits or all).',
    args: z.strictObject({ topic: z.enum(['all','directors','loans','shareholders','allotment','incorporation']), filed: z.string() }) },
  quality: { description: 'Investigate warnings or one issue. DQ-01 units, 02 dates, 03 duplicates, 04 gap, 05 revisions, 06 loan dates, 07 magnitude, 08 order, 09 coverage.',
    args: z.strictObject({ code: issueCode }) },
  evidence: { description: 'Find a filing by ID, FY (YYYY-YY) or "revised" for all explicitly revised accounts. Includes originals.',
    args: z.strictObject({ reference: z.string() }) },
  history: { description: 'Overview of historical performance, milestones and limitations.', args: z.strictObject({}) },
}
export type ToolName = keyof typeof tools
export class Unsupported extends Error {}

// Only server-authored summaries go to the model. Raw IDs, names, notes and source
// rows stay on this side of the boundary. An explanation is indivisible from its caveats.
export type Finding = { fact: Fact; summary: string }
function finding(text: string, records: Evidence[], summary = text): Finding {
  const refs = [...new Set(records)]
  if (refs.length > 16 || text.length > 1400) throw new Unsupported()
  const citations = refs.map(r => ({
    id: r.filing.id, filed: r.filed, status: r.status, rows: r.sources.map(s => s.index),
  }))
  return { fact: factSchema.parse({ text, citations }), summary }
}
const records = (periods: Period[]) => periods.flatMap(p => p.record ? [p.record] : [])
const fy = (p: Period) => 'FY ' + p.year.replace('-', '–')
function amounts(p: Period) {
  const values = reportedAmounts(p)
  if (!p.record) return fy(p) + ' has no accounts. The chart gap is not zero.'
  return fy(p) + (p.suspect ? ' (as reported, magnitude needs review)' : '') +
    ' · Revenue ' + formatLakh(values.revenue) + ', reported profit ' + formatLakh(values.profit) + '.'
}
function adjacent(data: Dataset, p: Period) {
  const i = data.periods.indexOf(p)
  return data.periods.slice(Math.max(0, i - 1), i + 2)
}
function metrics(data: Dataset, p: Period) {
  if (!p.record) return finding(amounts(p) + ' Growth across this gap is unavailable.', records(adjacent(data, p)))
  const margin = reportedMargin(p)
  return finding(amounts(p) + (margin.value === null ? ' ' + margin.reason
    : ' Reported profit margin was ' + formatPercent(margin.value) + '.') +
    (p.suspect ? ' Growth comparisons involving this year are withheld.' : ''), [p.record])
}
function compare(data: Dataset, before: Period, after: Period) {
  if (before.year >= after.year) throw new Unsupported()
  const revenue = revenueYoY(after, before)
  const profit = profitChange(after, before).change
  const lines = [amounts(before), amounts(after)]
  lines.push(revenue.value === null ? revenue.reason : 'Revenue change year over year was ' + formatPercent(revenue.value) + '.')
  if (profit.value !== null) lines.push('Reported profit changed by ' + formatLakh(profit.value) + '.')
  else if (profit.reason !== revenue.reason) lines.push(profit.reason)
  const periods = [before, after].flatMap(p => p.record ? [p] : adjacent(data, p))
  return finding(lines.join(' '), records(periods))
}
function issueFinding(data: Dataset, issue: Issue) {
  const prefix = issue.code + ' · '
  if (issue.code === 'DQ-04' || issue.code === 'DQ-07') {
    const p = data.periods.find(p => issue.years.includes(p.year))
    if (!p) throw new Unsupported()
    const context = adjacent(data, p)
    const note = p.suspect ? 'The chart marks the reported value for review. No correction is assumed. Adjacent growth rates are withheld.'
      : 'Growth across this gap is unavailable.'
    return finding([prefix + issue.message, ...context.map(amounts), note].join('\n'), records(context))
  }
  const indexes = new Set(issue.indexes)
  const refs = data.records.filter(r => r.sources.some(s => indexes.has(s.index)))
  const detail = issue.code === 'DQ-06' ? refs.map(r => r.filing.form + ' on ' + r.filed + '.').join(' ') : ''
  return finding(prefix + [issue.message, detail].filter(Boolean).join(' '), refs)
}
function event(data: Dataset, r: Evidence) {
  const conflict = data.issues.find(i => i.code === 'DQ-06' && r.sources.some(s => i.indexes.includes(s.index)))
  const context = conflict ? issueFinding(data, conflict) : null
  const label = r.filing.form + ' · ' + r.filed
  const item = finding(label + '. ' + eventDescription(r) + (conflict ? ' ' + conflict.message : ''), [r], label)
  if (context) item.fact.citations = context.fact.citations
  return item
}
function accountEvidence(data: Dataset, year: string) {
  const items = data.records.filter(r => r.filing.form === 'Accounts' && r.filing.financial_year === year)
  if (!items.length) throw new Unsupported()
  const p = data.periods.find(p => p.year === year)!
  const lines = items.map(r => {
    const f = r.filing
    if (f.form !== 'Accounts') throw new Unsupported()
    const kind = r.status === 'superseded' ? 'Superseded' : items.length > 1 ? 'Revised, primary' : 'Primary'
    return kind + ' (' + r.filed + ') · Revenue ' + f.revenue + ' ' + f.unit + ', profit ' + f.profit + ' ' + f.unit + '.'
  })
  return finding(fy(p) + (p.suspect ? ' · As reported, magnitude needs review.' : '') + '\n' + lines.join('\n'), items)
}

export function runTool(name: ToolName, input: unknown, data: Dataset): Finding[] {
  const lookup = (key: string) => {
    const p = key === 'latest' ? data.periods.at(-1) : data.periods.find(p => p.year === key)
    if (!p) throw new Unsupported()
    return p
  }
  switch (name) {
    case 'metrics': return [metrics(data, lookup(tools.metrics.args.parse(input).year))]
    case 'compare': {
      const args = tools.compare.args.parse(input)
      const later = lookup(args.later)
      const before = args.earlier === 'previous' ? data.periods[data.periods.indexOf(later) - 1] : lookup(args.earlier)
      if (!before) throw new Unsupported()
      return [compare(data, before, later)]
    }
    case 'events': {
      const { topic, filed } = tools.events.args.parse(input)
      if (filed !== 'all' && !/^\d{4}$/.test(filed)) throw new Unsupported()
      const forms = { all: '', directors: 'Director ', loans: 'Loan ', shareholders: 'Annual return',
        allotment: 'Share allotment', incorporation: 'Incorporation' }
      const items = data.events.filter(r => r.filing.form.startsWith(forms[topic]) && (filed === 'all' || r.filed.startsWith(filed)))
      if (!items.length || items.length > 12) throw new Unsupported()
      return items.map(r => event(data, r))
    }
    case 'quality': {
      const { code } = tools.quality.args.parse(input)
      const matches = data.issues.filter(i => code === 'warnings' ? i.kind === 'warning' : i.code === code)
      if (!matches.length || matches.length > 12) throw new Unsupported()
      return matches.map(i => issueFinding(data, i))
    }
    case 'evidence': {
      const { reference } = tools.evidence.args.parse(input)
      if (reference === 'revised') {
        const years = data.issues.filter(i => i.code === 'DQ-05').flatMap(i => i.years)
        if (!years.length || years.length > 5) throw new Unsupported()
        return years.map(year => accountEvidence(data, year))
      }
      if (financialYearStart(reference) !== null) return [accountEvidence(data, reference)]
      const r = data.records.find(r => r.filing.id === reference)
      if (!r) throw new Unsupported()
      return [r.filing.form === 'Accounts' ? accountEvidence(data, r.filing.financial_year) : event(data, r)]
    }
    case 'history': {
      tools.history.args.parse(input)
      const latest = data.periods.at(-1)
      if (!latest) throw new Unsupported()
      return [finding(financialOverview(data.periods), records(data.periods)), metrics(data, latest)]
    }
    default: throw new Unsupported()
  }
}
