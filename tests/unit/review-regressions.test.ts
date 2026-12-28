import { describe, expect, it } from 'vitest'
import { ingestJson } from '../../src/data/ingest'
import { toInr, toPaise } from '../../src/data/schema'
import { financialOverview, financialStory, profitChange, revenueYoY } from '../../src/lib/financials'
import { formatLakh } from '../../src/lib/format'
import { account, process } from './helpers'

describe('independent review regression cases', () => {
  it('flags an extreme latest observation without publishing its growth', () => {
    const data = process([account(2022, 638, 54), account(2023, 8.91, 0.77)])
    expect(data.periods.map(p => p.suspect)).toEqual([false, true])
    expect(revenueYoY(data.periods[1]!, data.periods[0]).value).toBeNull()
    expect(data.periods[1]?.record?.amountsInr?.revenue).toBe(891000)
  })
  it('also reviews an unusual first observation beside a stable level', () => {
    const periods = process([account(2020, 8.91, 1), account(2021, 638, 5), account(2022, 650, 6)]).periods
    expect(periods.map(p => p.suspect)).toEqual([true, false, false])
    expect(revenueYoY(periods[1]!, periods[0]).value).toBeNull()
  })
  it('flags a bounded multi-year unusual level without flagging the return to normal', () => {
    const data = process([account(2022, 638, 54), account(2023, 8.91, 0.77),
      account(2024, 9, 1), account(2025, 1124.6, 102.3)])
    expect(data.periods.map(p => p.suspect)).toEqual([false, true, true, false])
    expect(financialStory(data.periods).slice(1).every(s => s.yoy.value === null)).toBe(true)
  })
  it('uses available context around gaps for review without computing cross-gap growth', () => {
    const data = process([account(2022, 638, 54), account(2024, 8.91, 0.77)])
    expect(data.periods.map(p => p.suspect)).toEqual([false, false, true])
    expect(financialStory(data.periods)[2]?.yoy.value).toBeNull()
  })
  it('treats a sustained step as a transition for review, not a proven error', () => {
    const data = process([account(2020, 100, 5), account(2021, 105, 6),
      account(2022, 1200, 8), account(2023, 1250, 9)])
    expect(data.periods.map(p => p.suspect)).toEqual([false, false, true, false])
    expect(data.issues.find(i => i.code === 'DQ-07')?.message).toContain('may reflect a genuine change')
  })
  it('reviews nonpositive revenue in context while retaining the reported sign', () => {
    const data = process([account(2020, 100, 5), account(2021, 0, -1), account(2022, 110, 6)])
    expect(data.periods[1]?.suspect).toBe(true)
    expect(data.periods[1]?.record?.amountsInr?.revenue).toBe(0)
    expect(process([account(2020, -1, -2)]).periods[0]?.suspect).toBe(true)
  })
  it('uses loss-aware historical highs in loss-only histories', () => {
    const periods = process([account(2020, 10, -5), account(2021, 20, -1)]).periods
    const story = financialStory(periods)
    expect(story[1]?.milestone).toBe('Highest revenue with a reported loss')
    expect(story[1]?.insight).toContain('reported loss of INR 1 lakh')
    expect(financialOverview(periods)).toContain('loss among the smallest')
    expect(financialOverview(periods)).not.toMatch(/returned|profitability|highest revenue and profit/)
  })
  it('describes zero separately and respects profit transitions and missing records', () => {
    const periods = process([account(2020, 10, 5), account(2021, 15, -2),
      account(2022, 20, 0), account(2024, 25, 3)]).periods
    const story = financialStory(periods)
    expect(story[1]?.milestone).toBe('Financial setback')
    expect(story[2]?.milestone).not.toBe('Return to profitability')
    expect(story[3]?.milestone).toBe('Reporting gap')
    expect(story[4]?.yoy.value).toBeNull()
    expect(financialStory(process([account(2020, 10, -2), account(2021, 11, 3)]).periods)[1]?.insight)
      .toContain('previous year reported a loss')
    const zero = process([account(2020, 10, 0), account(2021, 20, 0)]).periods
    expect(financialStory(zero)[1]?.milestone).toBe('Highest revenue at break-even')
    expect(financialOverview(zero)).toContain('zero reported profit')
  })
  it('withholds comparisons involving flagged records', () => {
    const periods = process([account(2020, 100, -5), account(2021, 1, 1), account(2022, 110, 3)]).periods
    expect(financialStory(periods)[1]?.milestone).toBe('Figures requiring review')
    expect(profitChange(periods[2]!, periods[1]).change.value).toBeNull()
  })
})

describe('monetary precision boundaries', () => {
  it('converts exact decimal units to paise before returning INR', () => {
    expect(toInr(1124.6, 'lakhs')).toBe(112460000)
    expect(toInr(6.38, 'crores')).toBe(63800000)
    expect(toPaise(0.0000001, 'lakhs')).toBe(1n)
    expect(toPaise(-0.01, 'rupees')).toBe(-1n)
    expect(formatLakh(0.0000001)).toBe('INR 0.0000001 lakh')
  })
  it('accepts the magnitude boundary and rejects excess precision or magnitude', () => {
    expect(toInr(1e12, 'rupees')).toBe(1e12)
    expect(toInr(-1e12, 'rupees')).toBe(-1e12)
    expect(toInr(1e12 + 0.01, 'rupees')).toBeNull()
    expect(toInr(0.001, 'rupees')).toBeNull()
    expect(toInr(Infinity, 'lakhs')).toBeNull()
    expect(toInr(NaN, 'lakhs')).toBeNull()
  })
  it('rejects lossy JSON number tokens before parsing can round them', () => {
    expect(ingestJson('{"company":"X","filings":[],"n":9007199254740993}').ok).toBe(false)
    expect(ingestJson('{"company":"X","filings":[],"n":0.10000000000000001}').ok).toBe(false)
    expect(ingestJson('{"company":"9007199254740993","filings":[],"n":1.2300e2}').ok).toBe(true)
  })
  it('quarantines unsupported account and event amounts', () => {
    const data = process([account(2020, 0.00000001, 1),
      { id: 'L', form: 'Loan registered', filed: '2020-01-01', financial_year: null, lender: 'Bank', amount_inr: 1e13 }])
    expect(data.rejected).toHaveLength(2)
    expect(data.periods[0]?.state).toBe('invalid')
  })
  it('subtracts monetary values in integer paise', () => {
    const periods = process([account(2020, 1, 0.0000001), account(2021, 1, 0.0000003)]).periods
    expect(profitChange(periods[1]!, periods[0]).change.value).toBe(0.0000002)
  })
})
