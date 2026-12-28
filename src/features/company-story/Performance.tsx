import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowUpRight, CircleAlert, Table2, TriangleAlert } from 'lucide-react'
import type { Dataset } from '../../data/types'
import { financialStory } from '../../lib/financials'
import { formatLakh, formatPercent } from '../../lib/format'
import { displayYear, shortYear } from './format'
import { Evidence } from './Evidence'

type Story = ReturnType<typeof financialStory>
type Point = { year: string; revenue: number | null; profit: number | null; suspect: boolean; state: string }
type TickProps = { x?: number; y?: number; payload?: { value: string } }
type Metric = 'revenue' | 'profit'
const teal = '#168477'
const blue = '#506e9e'
const amber = '#c38627'
const red = '#b65048'

function useCompactChart() {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)')
    const update = () => setCompact(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return compact
}

function ChartTooltip({ active, payload, label, metric, points }: {
  active?: boolean; payload?: readonly { payload?: Point }[]; label?: string | number; metric: Metric; points: Point[]
}) {
  const point = payload?.[0]?.payload ?? points.find(p => p.year === label)
  if (!active || !point) return null
  return (
    <div className="chart-tooltip" role="status" aria-live="polite">
      <strong>FY {displayYear(point.year)}</strong>
      <span>{point.state === 'missing' ? 'No accounts · no value plotted'
        : point[metric] === null ? 'Account unavailable · no value plotted'
        : (metric === 'revenue' ? 'Revenue' : 'Reported profit') + ' · ' + formatLakh(point[metric])}</span>
      {point.suspect && <span className="tooltip-warning">As reported · needs review</span>}
    </div>
  )
}

function CompactYearTick({ x = 0, y = 0, payload, ticks, points }: TickProps & { ticks: string[]; points: Point[] }) {
  if (!payload) return null
  const index = ticks.indexOf(payload.value)
  const previous = ticks[index - 1]
  const adjacent = previous !== undefined &&
    points.findIndex(p => p.year === payload.value) - points.findIndex(p => p.year === previous) < 2
  return <text x={x} y={y + (adjacent ? 27 : 13)} textAnchor="middle" fill="#526276" fontSize={12}>
    {shortYear(payload.value)}
  </text>
}

function FinancialChart({ points, metric, compact }: { points: Point[]; metric: Metric; compact: boolean }) {
  const isRevenue = metric === 'revenue'
  const maxTicks = compact ? 5 : 12
  const stride = Math.max(1, Math.ceil((points.length - 1) / (maxTicks - 1)))
  const ticks = points.length > maxTicks
    ? points.filter((_, i) => i % stride === 0 || i === points.length - 1).map(p => p.year)
    : undefined
  if (compact && ticks) {
    for (const point of points.filter(p => p.suspect)) {
      if (ticks.includes(point.year)) continue
      const position = points.indexOf(point)
      let nearest = -1
      let distance = Infinity
      for (let i = 1; i < ticks.length - 1; i++) {
        const candidate = points.findIndex(p => p.year === ticks[i])
        if (points[candidate]?.state !== 'available' || points[candidate]?.suspect) continue
        if (Math.abs(candidate - position) < distance) {
          nearest = i
          distance = Math.abs(candidate - position)
        }
      }
      if (nearest !== -1) ticks[nearest] = point.year
    }
  }
  return (
    <div className="chart-block">
      <div className="chart-label"><span className={'series-dot ' + (isRevenue ? 'revenue' : 'profit')} />
        <h3>{isRevenue ? 'Revenue' : 'Reported profit / loss'}</h3><span>INR lakh</span>
      </div>
      <div className={isRevenue ? 'chart-area revenue-chart' : 'chart-area profit-chart'} role="group"
        aria-label={isRevenue ? 'Revenue by financial year, in INR lakh' : 'Reported profit and loss by financial year, in INR lakh'}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={points} margin={{ top: 24, right: 12, left: 0, bottom: 0 }} accessibilityLayer
            aria-label={isRevenue ? 'Revenue by financial year' : 'Reported profit and loss by financial year'}>
            <CartesianGrid vertical={false} stroke="#e3e9e7" strokeDasharray="3 4" />
            <XAxis dataKey="year" axisLine={{ stroke: '#d8e1df' }} tickLine={false}
              tick={isRevenue ? false : compact
                ? <CompactYearTick ticks={ticks ?? points.map(p => p.year)} points={points} />
                : { fill: '#526276', fontSize: 13 }}
              height={isRevenue ? 8 : compact ? 46 : 30} interval={0} {...(ticks ? { ticks } : {})}
              tickFormatter={value => compact ? shortYear(String(value)) : displayYear(String(value))} />
            <YAxis width={compact ? 46 : 62} tickLine={false} axisLine={false} tick={{ fill: '#536578', fontSize: 12 }}
              tickFormatter={value => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(Number(value))} />
            <Tooltip content={<ChartTooltip metric={metric} points={points} />} filterNull={false} cursor={{ fill: '#eaf3f0' }} />
            {points.filter(p => p.state !== 'available').map(p => (
              <ReferenceLine key={p.year} x={p.year} stroke="#849698" strokeDasharray="4 4" pointerEvents="none"
                label={{ value: p.state === 'missing' ? 'No accounts' : 'Unavailable', position: 'insideTop', fill: '#536578', fontSize: 12 }} />
            ))}
            {points.filter(p => p.suspect).map(p => (
              <ReferenceLine key={p.year} x={p.year} stroke="#c38627" strokeDasharray="3 4" pointerEvents="none"
                label={{ value: 'Review', position: 'insideTop', fill: '#855309', fontSize: 12 }} />
            ))}
            <ReferenceLine y={0} stroke="#9daeb0" pointerEvents="none" />
            <Bar dataKey={metric} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {points.map(p => <Cell key={p.year} fill={p.suspect ? amber : isRevenue ? teal : (p.profit ?? 0) < 0 ? red : blue} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function Performance({ data, story }: { data: Dataset; story: Story }) {
  const compact = useCompactChart()
  const points: Point[] = story.map(s => ({
    year: s.period.year, revenue: s.revenue, profit: s.profit, suspect: s.period.suspect, state: s.period.state,
  }))
  const suspectYears = points.filter(p => p.suspect).map(p => 'FY ' + displayYear(p.year))
  const hasSuspect = suspectYears.length > 0
  const hasGap = points.some(p => p.state !== 'available')
  return (
    <section id="performance" className="story-section">
      <div className="section-heading">
        <div><span className="eyebrow">01 / Financials</span><h2>Financial performance</h2>
          <p>Reported accounts across the available financial years.</p></div>
      </div>
      {points.length ? (
        <div className="surface chart-surface">
          <div className="chart-top">
            <div><h3>Performance over time</h3><p>Separate scales keep revenue and profit readable.</p></div>
            <div className="chart-legend" aria-label="Chart legend">
              {hasSuspect && <span><i className="legend-swatch amber" /> Needs review</span>}
              {hasGap && <span><i className="legend-swatch gap" /> Missing / unavailable</span>}
              <span><i className="legend-swatch loss" /> Loss</span>
            </div>
          </div>
          <FinancialChart points={points} metric="revenue" compact={compact} />
          <FinancialChart points={points} metric="profit" compact={compact} />
          {hasSuspect && <div className="chart-notice"><CircleAlert size={18} />
            <div>
              <span>{suspectYears.join(', ')} {suspectYears.length === 1 ? 'is' : 'are'} shown as reported and {suspectYears.length === 1 ? 'needs' : 'need'} review. Comparisons involving flagged figures are withheld.</span>
              {points.filter(p => p.suspect).slice(0, 5).map(p => <p className="flagged-values" key={p.year}>
                FY {displayYear(p.year)} · Revenue {formatLakh(p.revenue)} · Profit {formatLakh(p.profit)}
              </p>)}
            </div>
            <a href="#quality" aria-label="Read data quality findings"><ArrowUpRight size={16} /></a>
          </div>}
          <details className="table-disclosure">
            <summary><Table2 size={17} /> View financial table</summary>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Financial data table, scroll horizontally if needed">
              <table>
                <caption>Financial accounts · amounts in INR lakh</caption>
                <thead><tr><th>Financial year</th><th>Revenue</th><th>Profit / loss</th><th>Margin</th><th>Revenue YoY</th><th>Quality</th></tr></thead>
                <tbody>{story.map(s => <tr key={s.period.year}>
                  <th scope="row">{displayYear(s.period.year)}</th>
                  <td>{formatLakh(s.revenue)}</td><td>{formatLakh(s.profit)}</td>
                  <td>{formatPercent(s.margin.value)}</td>
                  <td title={s.yoy.reason ?? undefined}>{formatPercent(s.yoy.value)}</td>
                  <td>{s.period.suspect ? <span className="inline-warning"><TriangleAlert size={14} /> As reported</span> : s.period.state}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </details>
          <Evidence records={data.records.filter(r => r.filing.form === 'Accounts')} data={data} />
        </div>
      ) : <div className="surface empty-panel" role="status">No financial accounts are available to chart.</div>}
    </section>
  )
}
