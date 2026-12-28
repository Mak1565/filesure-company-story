import { ArrowUpRight, CalendarRange, CircleHelp, IndianRupee, Layers3, Percent, ShieldCheck, Wallet } from 'lucide-react'
import type { Dataset } from '../../data/types'
import { financialOverview, latestSnapshot } from '../../lib/financials'
import { formatAmount, formatPercent } from '../../lib/format'
import { displayYear } from './format'

export function Overview({ data, children }: { data: Dataset; children?: React.ReactNode }) {
  const snapshot = latestSnapshot(data.periods)
  const first = data.periods[0]
  const last = data.periods[data.periods.length - 1]
  const available = data.periods.filter(p => p.state === 'available').length
  const resolved = data.issues.filter(i => i.kind === 'resolved').length
  const unresolved = data.issues.filter(i => i.kind === 'warning' || i.kind === 'error').length
  const concerns = ([
    ['DQ-04', 'Missing accounts'], ['DQ-06', 'Possible loan date conflict'], ['DQ-07', 'Unusual figures'],
  ] as const).filter(([code]) => data.issues.some(i => i.code === code))
  const metrics = [
    { label: 'Reported revenue', value: snapshot?.revenue ?? null, money: true, icon: IndianRupee },
    { label: 'Reported profit', value: snapshot?.profit ?? null, money: true, icon: Wallet },
    { label: 'Reported profit margin', value: snapshot?.margin.value ?? null, money: false, icon: Percent },
  ]
  return (
    <section id="overview" className="overview">
      <div className="eyebrow-row">
        <span className="eyebrow"><span className="eyebrow-line" /> Company profile</span>
        <span className="fiction-label"><CircleHelp size={14} /> Fictional company &amp; data</span>
      </div>
      <h1>{data.company}</h1>
      {snapshot?.period.suspect && <p className="inline-warning">Latest figures are as reported and need review.</p>}
      <p className="overview-summary">{financialOverview(data.periods)}</p>
      <div className="profile-meta">
        {first && last && <span><CalendarRange size={16} /> FY {displayYear(first.year)} to {displayYear(last.year)}</span>}
        <span><Layers3 size={16} /> {available} of {data.periods.length} financial years available</span>
      </div>
      {children}
      <div className="quality-brief" aria-label="Data quality summary">
        <span className="quality-brief-title"><ShieldCheck size={17} /> Data quality</span>
        <span className="quality-brief-count">{resolved} resolved · {unresolved} unresolved {unresolved === 1 ? 'concern' : 'concerns'}</span>
        <div className="quality-brief-links">
          {concerns.map(([code, label]) => (
            <a key={code} href={'#quality-' + code} onClick={() => {
              const target = document.getElementById('quality-' + code)
              if (target instanceof HTMLDetailsElement) target.open = true
            }}>{label} <ArrowUpRight size={13} /></a>
          ))}
          <a href="#quality">All findings <ArrowUpRight size={13} /></a>
        </div>
      </div>
      <div className="metrics-panel" aria-label="Latest reported financial metrics">
        {metrics.map(({ label, value, money, icon: Icon }) => (
          <div className="metric" key={label}>
            <div className="metric-label"><span className="metric-icon"><Icon size={17} strokeWidth={1.8} /></span>{label}</div>
            <div className="metric-value">{value === null ? 'Unavailable' : money
              ? <><small>INR</small> {formatAmount(value)} <small>lakh</small></>
              : formatPercent(value)}</div>
            <div className="metric-caption">{snapshot ? 'Latest period · FY ' + displayYear(snapshot.period.year) : 'No reporting period'}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
