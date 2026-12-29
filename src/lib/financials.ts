import { financialYearStart, inrToLakh, toPaise } from '../data/schema.js'
import type { Period } from '../data/types.js'
import { formatLakh, formatPercent } from './format.js'

export type Metric = { value: number; reason: null } | { value: null; reason: string }
const unavailable = (reason: string): Metric => ({ value: null, reason })
const measured = (value: number): Metric => Number.isFinite(value)
  ? { value, reason: null }
  : unavailable('The calculation exceeds the supported numeric range.')

export function reportedAmounts(period: Period): { revenue: number | null; profit: number | null } {
  const amounts = period.record?.amountsInr
  return amounts
    ? { revenue: inrToLakh(amounts.revenue), profit: inrToLakh(amounts.profit) }
    : { revenue: null, profit: null }
}

export function reportedMargin(period: Period): Metric {
  const { revenue, profit } = reportedAmounts(period)
  if (revenue === null || profit === null) return unavailable('Reported amounts are unavailable.')
  if (revenue <= 0) return unavailable('Margin requires positive revenue.')
  return measured(profit / revenue * 100)
}

function comparisonReason(current: Period, previous: Period | undefined): string | null {
  if (!current.record || !previous?.record) return 'A consecutive reporting period is unavailable.'
  const currentYear = financialYearStart(current.year)
  const previousYear = financialYearStart(previous.year)
  if (currentYear === null || previousYear === null || currentYear !== previousYear + 1) {
    return 'Comparisons require consecutive financial years.'
  }
  if (current.suspect || previous.suspect) return 'Comparison withheld because a reported magnitude needs review.'
  return null
}

export function revenueYoY(current: Period, previous?: Period): Metric {
  const reason = comparisonReason(current, previous)
  if (reason) return unavailable(reason)
  const now = reportedAmounts(current).revenue
  const before = previous ? reportedAmounts(previous).revenue : null
  if (now === null || before === null) return unavailable('Revenue is unavailable.')
  if (before <= 0) return unavailable('Revenue growth requires a positive prior-year base.')
  return measured((now - before) / before * 100)
}

export type ProfitTransition = 'loss-to-profit' | 'profit-to-loss' | 'loss-to-break-even' |
  'profit-to-break-even' | 'break-even-to-profit' | 'break-even-to-loss' | 'same-sign'

export function profitTransition(before: number, now: number): ProfitTransition {
  if (before < 0 && now > 0) return 'loss-to-profit'
  if (before > 0 && now < 0) return 'profit-to-loss'
  if (before < 0 && now === 0) return 'loss-to-break-even'
  if (before > 0 && now === 0) return 'profit-to-break-even'
  if (before === 0 && now > 0) return 'break-even-to-profit'
  if (before === 0 && now < 0) return 'break-even-to-loss'
  return 'same-sign'
}

export function profitChange(current: Period, previous?: Period): { change: Metric; transition: ProfitTransition | null } {
  const reason = comparisonReason(current, previous)
  if (reason) return { change: unavailable(reason), transition: null }
  const now = reportedAmounts(current).profit
  const before = previous ? reportedAmounts(previous).profit : null
  if (now === null || before === null) return { change: unavailable('Reported profit is unavailable.'), transition: null }
  const currentPaise = toPaise(current.record!.amountsInr!.profit, 'rupees')
  const previousPaise = toPaise(previous!.record!.amountsInr!.profit, 'rupees')
  if (currentPaise === null || previousPaise === null) return { change: unavailable('Profit precision is unsupported.'), transition: null }
  const change = measured(Number(currentPaise - previousPaise) / 10_000_000)
  return { change, transition: change.value === null ? null : profitTransition(before, now) }
}

/** The final FY is authoritative even when its account is ambiguous. */
export function latestSnapshot(periods: Period[]) {
  const latest = periods.reduce<Period | null>((best, p) => {
    const year = financialYearStart(p.year)
    const bestYear = best ? financialYearStart(best.year) : null
    return year !== null && (bestYear === null || year > bestYear) ? p : best
  }, null)
  if (!latest) return null
  return { period: latest, ...reportedAmounts(latest), margin: reportedMargin(latest) }
}

function orderedPeriods(periods: Period[]): Period[] {
  return [...periods].sort((a, b) =>
    (financialYearStart(a.year) ?? 0) - (financialYearStart(b.year) ?? 0))
}

function yearText(year: string): string {
  return 'FY ' + year.replace('-', '–')
}

function reliable(period: Period): boolean {
  return period.state === 'available' && period.record !== null && !period.suspect
}

function highestRevenueAndProfit(period: Period, ordered: Period[]): boolean {
  if (!reliable(period)) return false
  const current = reportedAmounts(period)
  const peers = ordered.filter(p => reliable(p) && p.year !== period.year)
  return current.revenue !== null && current.profit !== null && peers.length > 0 &&
    peers.every(p => {
      const amounts = reportedAmounts(p)
      return amounts.revenue !== null && amounts.profit !== null &&
        current.revenue! >= amounts.revenue && current.profit! >= amounts.profit
    })
}

function profitDescription(now: number, before?: number): string {
  if (before === undefined) {
    return now < 0 ? 'A loss of ' + formatLakh(-now) + ' was reported.'
      : now > 0 ? 'A profit of ' + formatLakh(now) + ' was reported.' : 'Reported profit was zero.'
  }
  if (before < 0 && now > 0) return 'A loss of ' + formatLakh(-before) + ' became a profit of ' + formatLakh(now) + '.'
  if (before > 0 && now < 0) return 'Profit of ' + formatLakh(before) + ' became a loss of ' + formatLakh(-now) + '.'
  if (before < 0 && now < 0) {
    if (now === before) return 'The reported loss remained ' + formatLakh(-now) + '.'
    return 'The reported loss ' + (now > before ? 'narrowed' : 'widened') + ' from ' + formatLakh(-before) + ' to ' + formatLakh(-now) + '.'
  }
  if (before > 0 && now > 0) {
    if (now === before) return 'Reported profit remained ' + formatLakh(now) + '.'
    return 'Reported profit ' + (now > before ? 'rose' : 'fell') + ' from ' + formatLakh(before) + ' to ' + formatLakh(now) + '.'
  }
  return 'Reported profit moved from ' + formatLakh(before) + ' to ' + formatLakh(now) + '.'
}

export function financialStory(periods: Period[]) {
  const ordered = orderedPeriods(periods)
  return ordered.map((period, index) => {
    const previous = ordered[index - 1]
    const yoy = revenueYoY(period, previous)
    const profit = profitChange(period, previous)
    const amounts = reportedAmounts(period)
    let milestone: string
    let insight: string
    const latest = index === ordered.length - 1
    const previousAmounts = previous && !previous.suspect ? reportedAmounts(previous) : null
    if (period.state === 'missing') {
      milestone = 'Reporting gap'
      insight = 'No Accounts filing is available. Growth across this gap is unavailable.'
    } else if (period.state === 'ambiguous' || period.state === 'invalid') {
      milestone = 'Accounts need verification'
      insight = 'The available filings do not establish a reliable account for this year.'
    } else if (period.suspect) {
      milestone = 'Figures requiring review'
      insight = 'The figures need review and are shown as reported. Comparisons with adjacent years are withheld.'
    } else if (amounts.profit === null || amounts.revenue === null) {
      milestone = 'Accounts unavailable'
      insight = 'Reported amounts are unavailable.'
    } else {
      const highest = latest && highestRevenueAndProfit(period, ordered)
      milestone = highest ? amounts.profit < 0 ? 'Highest revenue with a reported loss'
        : amounts.profit === 0 ? 'Highest revenue at break-even' : 'Highest reported revenue and profit'
        : profit.transition === 'loss-to-profit' ? 'Return to profitability'
        : profit.transition === 'profit-to-loss' ? 'Financial setback'
        : index === 0 && amounts.profit < 0 ? 'Initial losses'
        : previous?.state === 'missing' && amounts.profit > 0 ? 'Profit after the reporting gap'
        : previous?.suspect ? 'Figures reported after review period'
        : yoy.value !== null && yoy.value > 0 ? 'Revenue growth'
        : yoy.value !== null && yoy.value < 0 ? 'Revenue decline'
        : amounts.profit < 0 ? 'Loss reported' : amounts.profit === 0 ? 'Break-even reported' : 'Profit reported'
      if (highest) {
        insight = amounts.profit < 0
          ? 'Revenue of ' + formatLakh(amounts.revenue) + ' is the highest among unflagged accounts. The reported loss of ' + formatLakh(-amounts.profit) + ' is among the smallest.'
          : amounts.profit === 0
            ? 'Revenue of ' + formatLakh(amounts.revenue) + ' is the highest among unflagged accounts. Reported profit was zero.'
            : 'Revenue of ' + formatLakh(amounts.revenue) + ' and profit of ' + formatLakh(amounts.profit) + ' are the highest among unflagged accounts.'
        if (previous?.suspect) insight += ' Prior-year comparisons are withheld pending review.'
        else if (previous && previous.state !== 'available') insight += ' A consecutive comparison is unavailable.'
        else if (profit.transition === 'loss-to-profit') insight += ' The previous year reported a loss.'
      } else if (yoy.value !== null) {
        const revenue = yoy.value === 0 ? 'Revenue was unchanged at ' + formatLakh(amounts.revenue) + '.'
          : 'Revenue ' + (yoy.value > 0 ? 'rose ' : 'fell ') + formatPercent(Math.abs(yoy.value)) + ' to ' + formatLakh(amounts.revenue) + '.'
        insight = revenue + ' ' + profitDescription(amounts.profit, profit.change.value === null ? undefined : previousAmounts?.profit ?? undefined)
      } else {
        insight = profitDescription(amounts.profit, profit.change.value === null ? undefined : previousAmounts?.profit ?? undefined)
        if (previous?.suspect) insight += ' Prior-year comparisons are withheld pending review.'
        else if (previous && previous.state !== 'available') insight += ' A consecutive comparison is unavailable.'
        else if (previousAmounts?.revenue !== null && previousAmounts?.revenue !== undefined && previousAmounts.revenue <= 0) {
          insight += ' Revenue growth is unavailable because the prior base is not positive.'
        }
      }
    }
    return { period, ...amounts, margin: reportedMargin(period), yoy, profitComparison: profit, milestone, insight }
  })
}

/** A short narrative based on observed accounts and their quality status. */
export function financialOverview(periods: Period[]): string {
  const ordered = orderedPeriods(periods)
  const usable = ordered.filter(reliable)
  const latest = ordered[ordered.length - 1]
  if (!latest) return 'No financial accounts are available to describe the company’s performance.'
  const sentences: string[] = []
  const first = usable[0]
  let firstProfit: Period | undefined
  if (first) {
    const initial = reportedAmounts(first).profit
    if (initial !== null && initial < 0) {
      firstProfit = usable.find(p => (financialYearStart(p.year) ?? 0) > (financialYearStart(first.year) ?? 0) && (reportedAmounts(p).profit ?? 0) > 0)
      if (firstProfit) {
        const consecutive = financialYearStart(firstProfit.year) === (financialYearStart(first.year) ?? 0) + 1
        sentences.push('An initial loss in ' + yearText(first.year) +
          (consecutive ? ' gave way to profit in ' : ' was followed by profit by ') + yearText(firstProfit.year) + '.')
      } else sentences.push('The first unflagged accounts reported a loss in ' + yearText(first.year) + '.')
    } else if (initial !== null) {
      if (initial > 0) firstProfit = first
      sentences.push(initial > 0
        ? 'The earliest unflagged accounts reported a profit in ' + yearText(first.year) + '.'
        : 'The earliest unflagged accounts broke even in ' + yearText(first.year) + '.')
    }
  }
  firstProfit ??= usable.find(p => (reportedAmounts(p).profit ?? 0) > 0)
  if (firstProfit) {
    const profitYear = financialYearStart(firstProfit.year) ?? 0
    const setback = usable.find(p => (financialYearStart(p.year) ?? 0) > profitYear && (reportedAmounts(p).profit ?? 0) < 0)
    if (setback) {
      const recovery = usable.find(p => (financialYearStart(p.year) ?? 0) > (financialYearStart(setback.year) ?? 0) && (reportedAmounts(p).profit ?? 0) > 0)
      sentences.push('A later loss in ' + yearText(setback.year) +
        (recovery ? ' was followed by reported profit by ' + yearText(recovery.year) + '.' : ' has no later reported profit in the unflagged accounts.'))
    }
  }
  if (highestRevenueAndProfit(latest, ordered)) {
    const profit = reportedAmounts(latest).profit!
    sentences.push(profit < 0
      ? 'The latest accounts show the highest revenue among unflagged years, with a loss among the smallest reported.'
      : profit === 0 ? 'The latest accounts show the highest revenue among unflagged years and zero reported profit.'
      : 'The latest accounts show the highest revenue and profit among unflagged years.')
  } else if (latest.suspect) sentences.push('The latest reported figures need review.')
  else if (latest.state !== 'available') sentences.push('The latest period has no reliable account for comparison.')
  else {
    const profit = reportedAmounts(latest).profit
    if (profit !== null) sentences.push('The latest accounts report ' + (profit < 0 ? 'a loss' : profit > 0 ? 'a profit' : 'break-even profit') + '.')
  }
  const missing = ordered.filter(p => p.state === 'missing')
  const flagged = ordered.filter(p => p.suspect)
  const unavailableCount = ordered.filter(p => p.state === 'invalid' || p.state === 'ambiguous').length
  const limits = [
    missing.length ? (missing.length === 1 ? 'missing accounts for ' + yearText(missing[0]!.year) : missing.length + ' missing years') : '',
    flagged.length ? (flagged.length === 1 ? 'unusual figures in ' + yearText(flagged[0]!.year) : flagged.length + ' unusual reported years') : '',
    unavailableCount ? 'unverified accounts' : '',
  ].filter(Boolean)
  if (limits.length) sentences.push('Comparisons are limited by ' + new Intl.ListFormat('en', { type: 'conjunction' }).format(limits) + '.')
  return sentences.join(' ')
}
