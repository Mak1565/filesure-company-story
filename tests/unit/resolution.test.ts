import { describe, expect, it } from 'vitest'
import { account, process } from './helpers'

describe('evidence resolution', () => {
  it('deduplicates equivalent dates and preserves all raw rows', () => {
    const data = process([account(2020, 50, 3, { filed: '29/10/2021' }), account(2020, 50, 3, { filed: '2021-10-29' })])
    expect(data.records).toHaveLength(1)
    expect(data.records[0]?.sources.map(s => s.index)).toEqual([1, 2])
    expect(data.issues.map(i => i.code)).toContain('DQ-03')
  })
  it('quarantines conflicting versions of an ID', () => {
    const data = process([account(2020, 50, 3), account(2020, 51, 3)])
    expect(data.records.map(r => r.status)).toEqual(['conflict', 'conflict'])
    expect(data.periods[0]?.state).toBe('ambiguous')
    expect(data.periods[0]?.record).toBeNull()
    expect(data.issues.some(i => i.code === 'id-conflict')).toBe(true)
  })
  it('selects an explicitly revised later filing without summation', () => {
    const data = process([account(2020, 50, 3), account(2020, 60, 2, {
      id: 'revision', note: 'Revised', filed: '2021-12-01',
    })])
    expect(data.periods[0]?.record?.filing.id).toBe('revision')
    expect(data.records[0]?.status).toBe('superseded')
    expect(data.records[0]?.amountsInr?.revenue).toBe(5_000_000)
  })
  it.each([
    { id: 'other', filed: '2021-12-01' },
    { id: 'other', filed: '2021-09-01', note: 'Revised' },
    { id: 'other', filed: '2021-10-01', note: 'Revised' },
  ])('leaves unproven revisions ambiguous', extra => {
    const data = process([account(2020, 50, 3), account(2020, 60, 2, extra)])
    expect(data.periods[0]?.state).toBe('ambiguous')
    expect(data.records.every(r => r.status === 'ambiguous')).toBe(true)
  })
  it('blocks a year with an ID conflict even if another candidate exists', () => {
    const data = process([account(2020, 50, 3), account(2020, 51, 3), account(2020, 60, 2, { id: 'other' })])
    expect(data.periods[0]?.state).toBe('ambiguous')
    expect(data.records[2]?.status).toBe('ambiguous')
  })
  it('orders periods by FY and events by date with stable ties', () => {
    const data = process([
      account(2022, 30, 2), account(2020, 20, 1),
      { id: 'B', form: 'Director joined', filed: '2020-02-01', financial_year: null, name: 'B' },
      { id: 'A', form: 'Director left', filed: '2020-02-01', financial_year: null, name: 'A' },
      { id: 'C', form: 'Director joined', filed: '2019-02-01', financial_year: null, name: 'C' },
    ])
    expect(data.periods.map(p => p.year)).toEqual(['2020-21', '2021-22', '2022-23'])
    expect(data.periods[1]?.state).toBe('missing')
    expect(data.events.map(r => r.filing.id)).toEqual(['C', 'B', 'A'])
    expect(data.issues.some(i => i.code === 'DQ-08')).toBe(true)
  })
  it('flags a possible loan chronology conflict without asserting identity', () => {
    const loan = { lender: 'Bank', amount_inr: 100, financial_year: null }
    const data = process([
      { ...loan, id: 'R', form: 'Loan repaid', filed: '2020-01-01' },
      { ...loan, id: 'L', form: 'Loan registered', filed: '2020-03-01' },
    ])
    expect(data.issues.find(i => i.code === 'DQ-06')).toMatchObject({ kind: 'warning', indexes: [1, 2] })
    expect(data.events).toHaveLength(2)
  })
  it('does not flag unrelated or correctly ordered loan records', () => {
    const data = process([
      { id: 'L', form: 'Loan registered', filed: '2020-01-01', financial_year: null, lender: 'Bank', amount_inr: 100 },
      { id: 'R', form: 'Loan repaid', filed: '2020-03-01', financial_year: null, lender: 'Bank', amount_inr: 100 },
      { id: 'Q', form: 'Loan repaid', filed: '2019-03-01', financial_year: null, lender: 'Other', amount_inr: 100 },
    ])
    expect(data.issues.some(i => i.code === 'DQ-06')).toBe(false)
  })
  it('produces deterministic results without mutating the input', () => {
    const rows = [account(2022, 10, 1), account(2020, 1000, -10), account(2021, 1, 0)]
    const original = JSON.stringify(rows)
    expect(process(rows)).toEqual(process(rows))
    expect(JSON.stringify(rows)).toBe(original)
  })
})
