import { describe, expect, it } from 'vitest'
import { financialOverview, financialStory, latestSnapshot, profitChange, profitTransition, reportedMargin, revenueYoY } from '../../src/lib/financials'
import { formatLakh, formatPercent } from '../../src/lib/format'
import { account, process } from './helpers'

describe('financial calculations', () => {
  it('preserves losses and computes signed margins and absolute profit changes', () => {
    const [a, b, c] = process([account(2020, 100, -20), account(2021, 120, 10), account(2022, 90, -5)]).periods
    expect(reportedMargin(a!).value).toBe(-20)
    expect(revenueYoY(b!, a).value).toBe(20)
    expect(profitChange(b!, a)).toEqual({ change: { value: 30, reason: null }, transition: 'loss-to-profit' })
    expect(profitChange(c!, b).transition).toBe('profit-to-loss')
    expect(profitChange(c!, b).change.value).toBe(-15)
  })
  it.each([
    [-1, 1, 'loss-to-profit'], [1, -1, 'profit-to-loss'], [-1, 0, 'loss-to-break-even'],
    [1, 0, 'profit-to-break-even'], [0, 1, 'break-even-to-profit'],
    [0, -1, 'break-even-to-loss'], [0, 0, 'same-sign'], [-2, -1, 'same-sign'],
  ] as const)('classifies profit transition %s to %s', (a, b, expected) => {
    expect(profitTransition(a, b)).toBe(expected)
  })
  it('keeps zero distinct from missing and avoids zero bases', () => {
    const [a, b] = process([account(2020, 0, 0), account(2021, 10, 0)]).periods
    expect(reportedMargin(a!).value).toBeNull()
    expect(revenueYoY(b!, a).value).toBeNull()
    expect(profitChange(b!, a).change.value).toBe(0)
    expect(reportedMargin(b!).value).toBe(0)
  })
  it('does not compute across gaps or out-of-sequence periods', () => {
    const [a, gap, b] = process([account(2020, 10, 1), account(2022, 20, 2)]).periods
    expect(gap?.state).toBe('missing')
    expect(revenueYoY(b!, gap).value).toBeNull()
    expect(revenueYoY(b!, a).value).toBeNull()
    expect(profitChange(b!, a).change.value).toBeNull()
  })
  it('flags isolated extreme magnitudes without correcting values or comparing adjacent years', () => {
    const data = process([account(2020, 1000, 50), account(2021, 1, 0.1), account(2022, 1200, 80)])
    const [a, b, c] = data.periods
    expect(b?.suspect).toBe(true)
    expect(reportedMargin(b!).value).toBe(10)
    expect(revenueYoY(b!, a).value).toBeNull()
    expect(revenueYoY(c!, b).value).toBeNull()
    expect(profitChange(c!, b).change.value).toBeNull()
    expect(financialStory(data.periods)[1]?.insight).toContain('review')
    expect(b?.record?.amountsInr?.revenue).toBe(100000)
  })
  it('flags isolated spikes and reviews the start of a sustained step', () => {
    expect(process([account(2020, 10, 1), account(2021, 500, 1), account(2022, 12, 1)]).periods[1]?.suspect).toBe(true)
    const periods = process([account(2020, 10, 1), account(2021, 500, 1), account(2022, 600, 1)]).periods
    expect(periods[0]?.suspect).toBe(true)
    expect(periods[1]?.suspect).toBe(false)
    expect(periods[2]?.suspect).toBe(false)
  })
  it('does not substitute an older snapshot for a latest ambiguous year', () => {
    const data = process([account(2020, 10, 1), account(2021, 20, 2), account(2021, 30, 3, { id: 'other' })])
    expect(latestSnapshot(data.periods)?.period.year).toBe('2021-22')
    expect(latestSnapshot(data.periods)?.revenue).toBeNull()
    expect(latestSnapshot([])).toBeNull()
  })
  it('generates deterministic chronological insights and transition language', () => {
    const data = process([account(2021, 20, 2), account(2020, 10, -1)])
    const story = financialStory([...data.periods].reverse())
    expect(story[0]?.milestone).toBe('Initial losses')
    expect(story[0]?.insight).toBe('A loss of INR 1 lakh was reported.')
    expect(story[1]?.milestone).toBe('Highest reported revenue and profit')
    expect(story[1]?.insight).toContain('previous year reported a loss')
    expect(story[1]?.yoy.value).toBe(100)
  })
  it('describes consecutive transitions with verified amounts and percentages', () => {
    const data = process([account(2020, 100, -10), account(2021, 110, 5), account(2022, 99, -8)])
    const story = financialStory(data.periods)
    expect(story[1]?.milestone).toBe('Return to profitability')
    expect(story[1]?.insight).toContain('Revenue rose 10% to INR 110 lakh.')
    expect(story[1]?.insight).toContain('A loss of INR 10 lakh became a profit of INR 5 lakh.')
    expect(story[2]?.milestone).toBe('Financial setback')
    expect(story[2]?.insight).toContain('Revenue fell 10% to INR 99 lakh.')
    expect(story[2]?.insight).toContain('became a loss of INR 8 lakh')
  })
  it('describes narrowing losses without treating them as profit growth', () => {
    const story = financialStory(process([account(2020, 100, -10), account(2021, 90, -4)]).periods)
    expect(story[1]?.insight).toContain('loss narrowed from INR 10 lakh to INR 4 lakh')
  })
  it('summarizes observed losses and recovery without comparing across a gap', () => {
    const periods = process([account(2020, 100, -10), account(2021, 120, 5), account(2023, 130, 9)]).periods
    const story = financialStory(periods)
    expect(story[2]?.milestone).toBe('Reporting gap')
    expect(story[3]?.yoy.value).toBeNull()
    expect(story[3]?.insight).toContain('consecutive comparison is unavailable')
    expect(financialOverview(periods)).toContain('missing accounts for FY 2022–23')
    expect(financialOverview(periods)).toContain('highest revenue and profit')
  })
  it('avoids historical rankings and growth when the latest figure is flagged', () => {
    const periods = process([account(2020, 100, 5), account(2021, 1, 1), account(2022, 110, 6)]).periods
    const story = financialStory(periods)
    expect(story[1]?.milestone).toBe('Figures requiring review')
    expect(story[1]?.insight).toContain('withheld')
    expect(story[2]?.yoy.value).toBeNull()
    expect(story[2]?.insight).toContain('withheld')
    expect(financialOverview(periods)).toContain('unusual figures in FY 2021–22')
    const flagged = periods.map((p, i) => i === 2 ? { ...p, suspect: true } : p)
    expect(financialOverview(flagged)).not.toContain('highest')
    expect(financialOverview(flagged)).toContain('latest reported figures need review')
  })
  it('handles empty and invalid latest periods in the overview', () => {
    expect(financialOverview([])).toContain('No financial accounts')
    const periods = process([account(2020, 10, 1), account(2021, 20, 2, { profit: null })]).periods
    expect(financialOverview(periods)).toContain('no reliable account')
    expect(financialStory(periods)[1]?.milestone).toBe('Accounts need verification')
  })
  it('includes a setback and recovery when the first account was profitable', () => {
    const periods = process([account(2020, 100, 5), account(2021, 90, -2), account(2022, 110, 7)]).periods
    expect(financialOverview(periods)).toContain('A later loss in FY 2021–22 was followed by reported profit by FY 2022–23.')
  })
  it('formats only finite values and labels currency and units', () => {
    expect(formatLakh(-3.1)).toBe('INR -3.1 lakh')
    expect(formatLakh(null)).toBe('Unavailable')
    expect(formatPercent(-16.8478)).toBe('-16.85%')
    expect(formatPercent(Infinity)).toBe('Unavailable')
  })
})
