import { useMemo, useState } from 'react'
import { Building2, ChevronDown, FileText, Landmark, UsersRound } from 'lucide-react'
import type { Dataset, Evidence as EvidenceRecord } from '../../data/types'
import { inrToLakh } from '../../data/schema'
import { financialStory } from '../../lib/financials'
import { formatLakh, formatPercent } from '../../lib/format'
import { displayDate, displayYear } from './format'
import { Evidence } from './Evidence'

type Story = ReturnType<typeof financialStory>

function eventDescription(record: EvidenceRecord): string {
  const f = record.filing
  switch (f.form) {
    case 'Incorporation':
      return 'Incorporation recorded. Directors listed · ' + f.directors.join(', ') + '. Capital · ' + formatLakh(inrToLakh(f.capital_inr)) + '.'
    case 'Annual return':
      return f.shareholders + ' shareholders reported for FY ' + displayYear(f.financial_year) + '.'
    case 'Share allotment':
      return f.shares.toLocaleString('en-IN') + ' shares allotted, with ' + formatLakh(inrToLakh(f.raised_inr)) + ' raised.'
    case 'Loan registered':
    case 'Loan repaid':
      return formatLakh(inrToLakh(f.amount_inr)) + ' recorded with ' + f.lender + '.'
    case 'Director left': return f.name + ' was recorded as leaving.'
    case 'Director joined': return f.name + ' was recorded as joining.'
    case 'Accounts': return 'Accounts filing.'
  }
}

function EventIcon({ record }: { record: EvidenceRecord }) {
  const form = record.filing.form
  const Icon = form === 'Incorporation' ? Building2
    : form.startsWith('Loan') ? Landmark
      : form.startsWith('Director') || form === 'Annual return' ? UsersRound : FileText
  return <Icon size={16} strokeWidth={1.8} />
}

export function Journey({ data, story }: { data: Dataset; story: Story }) {
  const [eventLimit, setEventLimit] = useState(10)
  const accountsByYear = useMemo(() => {
    const groups = new Map<string, EvidenceRecord[]>()
    for (const record of data.records) {
      if (record.filing.form !== 'Accounts') continue
      const year = record.filing.financial_year
      const rows = groups.get(year) ?? []
      rows.push(record)
      groups.set(year, rows)
    }
    return groups
  }, [data.records])
  const loanIndexes = new Set(data.issues.filter(i => i.code === 'DQ-06').flatMap(i => i.indexes))
  return (
    <section id="journey" className="story-section">
      <div className="section-heading">
        <div><span className="eyebrow">02 / Journey</span><h2>Company journey</h2>
          <p>Annual financial developments and the corporate filings on record.</p></div>
      </div>
      <div className="journey-grid">
        <div className="surface journey-panel">
          <div className="panel-heading"><h3>Financial year by year</h3><p>Based on selected Accounts filings.</p></div>
          {story.length ? story.map(s => (
            <details className="year-row" key={s.period.year}>
              <summary>
                <span className="year-content">
                  <span className="year-heading"><span className="year-marker">FY {displayYear(s.period.year)}</span>
                    <span className="year-milestone">{s.milestone}</span>
                    {s.period.suspect && <span className="quality-status warning">Needs review</span>}</span>
                  <span className="year-description">{s.insight}</span>
                  {s.period.suspect && <span className="year-amounts">
                    Revenue {formatLakh(s.revenue)} · Profit {formatLakh(s.profit)}
                    {s.period.suspect && ' · As reported'}
                  </span>}
                </span>
                <ChevronDown size={17} className="chevron" />
              </summary>
              <div className="year-detail">
                {s.period.suspect && <p className="inline-warning">As reported · magnitude needs review</p>}
                <dl className="detail-metrics">
                  <div><dt>Revenue</dt><dd>{formatLakh(s.revenue)}</dd></div>
                  <div><dt>Reported profit</dt><dd>{formatLakh(s.profit)}</dd></div>
                  <div><dt>Margin</dt><dd>{formatPercent(s.margin.value)}</dd></div>
                  <div><dt>Revenue YoY</dt><dd>{s.yoy.value === null ? s.yoy.reason : formatPercent(s.yoy.value)}</dd></div>
                </dl>
                <Evidence records={accountsByYear.get(s.period.year) ?? []} data={data} />
              </div>
            </details>
          )) : <p className="empty-panel">No financial years are available.</p>}
        </div>
        <div className="surface journey-panel">
          <div className="panel-heading"><h3>Corporate filings</h3><p>Ordered by filing date.</p></div>
          {data.events.length ? <div className="event-list">{data.events.slice(0, eventLimit).map(record => {
            const flagged = record.sources.some(s => loanIndexes.has(s.index))
            return (
              <article className="event" key={record.filing.id}>
                <span className="event-icon"><EventIcon record={record} /></span>
                <div className="event-body">
                  <p className="event-date">{displayDate(record.filed)}</p>
                  <h4>{record.filing.form}</h4>
                  <p>{eventDescription(record)}</p>
                  {flagged && <a className="event-warning" href="#quality">Possible chronology conflict</a>}
                  <Evidence records={[record]} data={data} />
                </div>
              </article>
            )
          })}
            {data.events.length > eventLimit && <button className="more-button" onClick={() => setEventLimit(n => n + 10)}>Show more filings</button>}
          </div> : <p className="empty-panel">No corporate filings are available.</p>}
        </div>
      </div>
    </section>
  )
}
