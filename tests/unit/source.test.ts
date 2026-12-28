import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ingestJson } from '../../src/data/ingest'
import { financialOverview, financialStory, latestSnapshot, reportedAmounts, reportedMargin, revenueYoY } from '../../src/lib/financials'

const source = readFileSync(new URL('../../public/data/filings.json', import.meta.url))
const parsed = ingestJson(source.toString('utf8'))
if (!parsed.ok) throw new Error(parsed.reason)
const data = parsed.data

describe('supplied source regression', () => {
  it('preserves the documented source hash and original bytes', () => {
    expect(createHash('sha256').update(source).digest('hex')).toBe('ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c')
    expect(source.equals(readFileSync(new URL('../../filings.json', import.meta.url)))).toBe(true)
  })
  it('selects eight accounts and retains all 19 source rows', () => {
    expect(data.rawCount).toBe(19)
    expect(data.records).toHaveLength(18)
    expect(data.periods.filter(p => p.state === 'available')).toHaveLength(8)
    expect(data.records.flatMap(r => r.sources)).toHaveLength(19)
    expect(data.rejected).toHaveLength(0)
  })
  it('normalizes the verified financial values without changing reported amounts', () => {
    const expected = [
      ['2016-17', 'S1014', 18.4, -3.1], ['2017-18', 'S1042', 96.4, 4.1],
      ['2018-19', 'S1081', 214.7, 18.2], ['2019-20', 'S1129', 198.3, -22.6],
      ['2021-22', 'S1171', 412.9, 29.8], ['2022-23', 'S1204', 638, 54],
      ['2023-24', 'S1239', 8.91, 0.77], ['2024-25', 'S1266', 1124.6, 102.3],
    ] as const
    for (const [year, id, revenue, profit] of expected) {
      const period = data.periods.find(p => p.year === year)!
      expect(period.record?.filing.id).toBe(id)
      expect(reportedAmounts(period).revenue).toBeCloseTo(revenue)
      expect(reportedAmounts(period).profit).toBeCloseTo(profit)
    }
  })
  it('retains duplicate and superseded evidence', () => {
    expect(data.records.find(r => r.filing.id === 'S1081')?.sources.map(s => [s.index, s.filedRaw]))
      .toEqual([[7, '29/10/2019'], [8, '2019-10-29']])
    expect(data.records.find(r => r.filing.id === 'S1166')?.status).toBe('superseded')
    expect(data.records.find(r => r.filing.id === 'S1171')?.status).toBe('primary')
  })
  it('finds all nine approved quality categories', () => {
    expect(new Set(data.issues.map(i => i.code))).toEqual(new Set([
      'DQ-01', 'DQ-02', 'DQ-03', 'DQ-04', 'DQ-05', 'DQ-06', 'DQ-07', 'DQ-08', 'DQ-09',
    ]))
  })
  it('represents the missing year and withholds affected comparisons', () => {
    const gap = data.periods.find(p => p.year === '2020-21')!
    expect(gap.state).toBe('missing')
    expect(reportedAmounts(gap)).toEqual({ revenue: null, profit: null })
    const story = financialStory(data.periods)
    expect(story.find(s => s.period.year === '2021-22')?.yoy.value).toBeNull()
    expect(story.find(s => s.period.year === '2023-24')?.period.suspect).toBe(true)
    expect(story.find(s => s.period.year === '2023-24')?.yoy.value).toBeNull()
    expect(story.find(s => s.period.year === '2024-25')?.yoy.value).toBeNull()
    expect(story.find(s => s.period.year === '2024-25')?.profitComparison.change.value).toBeNull()
    expect(story.find(s => s.period.year === '2024-25')?.profit).toBeCloseTo(102.3)
  })
  it('calculates margins and valid growth, including losses', () => {
    const first = data.periods[0]!
    expect(reportedMargin(first).value).toBeCloseTo(-16.847826)
    expect(reportedMargin(data.periods[3]!).value).toBeCloseTo(-11.396874)
    expect(revenueYoY(data.periods[1]!, first).value).toBeCloseTo(423.913043)
    expect(latestSnapshot(data.periods)?.margin.value).toBeCloseTo(9.096567)
  })
  it('summarizes the source history and identifies supported milestones', () => {
    const story = financialStory(data.periods)
    expect(story.map(s => s.milestone)).toEqual([
      'Initial losses', 'Return to profitability', 'Revenue growth', 'Financial setback',
      'Reporting gap', 'Profit after the reporting gap', 'Revenue growth',
      'Figures requiring review', 'Highest reported revenue and profit',
    ])
    expect(story[3]?.insight).toContain('Revenue fell 7.64%')
    expect(story[3]?.insight).toContain('loss of INR 22.6 lakh')
    const overview = financialOverview(data.periods)
    expect(overview).toContain('FY 2016–17')
    expect(overview).toContain('FY 2017–18')
    expect(overview).toContain('FY 2019–20')
    expect(overview).toContain('FY 2021–22')
    expect(overview).toContain('unflagged years')
  })
  it('sorts corporate events by filing date and retains loan warnings', () => {
    expect(data.events.map(r => r.filed)).toEqual(data.events.map(r => r.filed).sort())
    const loan = data.issues.find(i => i.code === 'DQ-06')!
    expect(loan.indexes).toEqual([9, 15])
  })
})
