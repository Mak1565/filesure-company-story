import { describe, expect, it } from 'vitest'
import { ingestDataset, ingestJson } from '../../src/data/ingest'
import { financialYearStart, normalizeDate, toInr } from '../../src/data/schema'
import { account, process } from './helpers'

describe('normalization', () => {
  it.each([
    ['rupees', 1840000, 1840000], ['lakhs', 18.4, 1840000], ['crores', 6.38, 63800000],
    ['lakhs', -3.1, -310000], ['rupees', 0, 0],
  ] as const)('converts %s to INR', (unit, amount, expected) => {
    expect(toInr(amount, unit)).toBeCloseTo(expected)
  })
  it('rejects numeric overflow', () => expect(toInr(Number.MAX_VALUE, 'crores')).toBeNull())
  it.each([
    ['29/10/2019', '2019-10-29'], ['2019-10-29', '2019-10-29'], ['29/02/2020', '2020-02-29'],
    ['2021-02-29', null], ['31/04/2020', null], ['2020-13-01', null], ['2020-00-01', null],
    ['1/2/2020', null], ['2020-02-30', null], ['not a date', null],
  ])('strictly parses %s', (input, expected) => expect(normalizeDate(input)).toBe(expected))
  it('validates consecutive financial years across century boundaries', () => {
    expect(financialYearStart('1999-00')).toBe(1999)
    expect(financialYearStart('2020-22')).toBeNull()
    expect(financialYearStart('2020-2021')).toBeNull()
    expect(financialYearStart('9999-00')).toBeNull()
  })
})

describe('untrusted input', () => {
  it.each(['', '   ', '{', 'null', '[]', '{}'])('rejects invalid JSON or root %j', value => {
    expect(ingestJson(value).ok).toBe(false)
  })
  it('accepts empty datasets', () => {
    expect(process([])).toMatchObject({ periods: [], events: [], issues: [], rawCount: 0 })
  })
  it('quarantines invalid individual filings while preserving valid ones and raw evidence', () => {
    const invalid = [null, {}, account(2020, 10, 1, { revenue: '10' }),
      account(2021, 10, 1, { unit: 'unknown' }), account(2022, 10, 1, { filed: '2022-02-30' }),
      account(2023, 10, 1, { financial_year: '2023-25' }), account(2024, 10, 1, { profit: null })]
    const data = process([account(2019, 10, -1), ...invalid])
    expect(data.periods.filter(p => p.state === 'available')).toHaveLength(1)
    expect(data.rejected).toHaveLength(invalid.length)
    expect(data.rejected[0]).toEqual({ index: 2, raw: null })
    expect(data.issues.filter(i => i.code === 'invalid-record')).toHaveLength(invalid.length)
  })
  it('does not substitute an older account for an invalid latest filing', () => {
    const data = process([account(2020, 10, 1), account(2021, 20, 2, { profit: null })])
    expect(data.periods[1]?.state).toBe('invalid')
    expect(data.periods[1]?.record).toBeNull()
  })
  it('does not select a valid-looking account when another filing for the year is invalid', () => {
    const data = process([account(2020, 10, 1), account(2020, 20, 2, { id: 'other', unit: 'unknown' })])
    expect(data.periods[0]?.state).toBe('invalid')
    expect(data.records[0]?.status).toBe('ambiguous')
  })
  it('does not treat unknown forms as events', () => {
    expect(process([{ id: 'X', form: 'Unknown', filed: '2020-01-01', financial_year: null }]).rejected).toHaveLength(1)
  })
  it('accepts null FY on valid dated events', () => {
    const data = process([{ id: 'X', form: 'Director joined', filed: '2020-01-01', financial_year: null, name: 'A' }])
    expect(data.events).toHaveLength(1)
    expect(data.rejected).toHaveLength(0)
  })
  it('bounds long inputs and numeric overflow', () => {
    expect(ingestJson(' '.repeat(5_000_001) + '{}').ok).toBe(false)
    const data = process([account(2020, 1, 1, { id: 'x'.repeat(5000) }),
      account(2021, Number.MAX_VALUE, 1, { unit: 'crores' })])
    expect(data.rejected).toHaveLength(2)
  })
  it('handles a large collection deterministically', () => {
    const rows = Array.from({ length: 3000 }, (_, i) => ({
      id: 'D' + i, form: 'Director joined', filed: '2020-01-01', financial_year: null, name: 'Name ' + i,
    }))
    const first = process(rows)
    const second = process(rows)
    expect(first.events).toHaveLength(3000)
    expect(first.events.map(r => r.filing.id)).toEqual(second.events.map(r => r.filing.id))
  })
  it('rejects an oversized root collection', () => {
    expect(ingestDataset({ company: 'X', filings: Array(100001).fill(null) }).ok).toBe(false)
  })
})
