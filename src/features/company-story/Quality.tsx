import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronDown, CircleHelp, TriangleAlert } from 'lucide-react'
import type { Dataset, Issue, IssueCode } from '../../data/types'
import { Evidence } from './Evidence'
import { displayYear } from './format'

type Explanation = { title: string; finding: string; handling: string; uncertainty: string }
const explanations: Record<IssueCode, Explanation> = {
  'DQ-01': {
    title: 'Different monetary units',
    finding: 'Accounts report amounts in different INR units.',
    handling: 'Amounts are converted to INR for calculation and displayed in lakh. Original units and values remain in the source evidence.',
    uncertainty: 'Resolved through the stated units.',
  },
  'DQ-02': {
    title: 'Mixed date formats',
    finding: 'Some filing dates use day/month/year and others use year-month-day.',
    handling: 'Both supported formats are validated and converted to a common date format.',
    uncertainty: 'Resolved for valid calendar dates.',
  },
  'DQ-03': {
    title: 'Duplicate filing',
    finding: 'Equivalent rows share a filing ID after date normalization.',
    handling: 'The filing is counted once. Both original rows remain available as evidence.',
    uncertainty: 'Resolved for equivalent records. Conflicting IDs are excluded.',
  },
  'DQ-04': {
    title: 'Missing financial year',
    finding: 'An Accounts filing is absent for a year within the available range.',
    handling: 'The period stays empty. No value is estimated and no growth rate crosses the gap.',
    uncertainty: 'The missing figures are unknown.',
  },
  'DQ-05': {
    title: 'Revised accounts',
    finding: 'An explicitly revised account was filed after an earlier account for the same year.',
    handling: 'The later revision is primary. Earlier figures are retained as superseded evidence.',
    uncertainty: 'Resolved using the explicit revision marker and filing dates.',
  },
  'DQ-06': {
    title: 'Loan dates need review',
    finding: 'A repayment predates a registration with the same lender and amount.',
    handling: 'Both dates are shown as filed. No outstanding balance or loan lifecycle is inferred.',
    uncertainty: 'The records have no loan ID proving that they refer to the same loan.',
  },
  'DQ-07': {
    title: 'Unusual reported magnitude',
    finding: 'Reported revenue shows an abrupt change or an unusual level relative to other available accounts.',
    handling: 'The original figures and unit are retained. Comparisons involving this year are withheld from performance insights.',
    uncertainty: 'The true magnitude is unknown. No correction has been assumed.',
  },
  'DQ-08': {
    title: 'Source chronology',
    finding: 'The source rows are not consistently ordered by filing date.',
    handling: 'Corporate filings are sorted by date and financial accounts by FY. Original row positions are retained.',
    uncertainty: 'Resolved for display ordering.',
  },
  'DQ-09': {
    title: 'Limited annual return coverage',
    finding: 'Annual returns provide shareholder counts for only the years they report.',
    handling: 'Only observed counts are shown. Missing observations are left unknown.',
    uncertainty: 'Coverage does not establish current ownership or filing noncompliance.',
  },
  'invalid-record': {
    title: 'Invalid filing',
    finding: 'A filing contains missing, invalid or unsupported fields.',
    handling: 'The row is excluded from calculations and retained for review.',
    uncertainty: 'The missing or invalid information needs verification.',
  },
  'id-conflict': {
    title: 'Conflicting filing ID',
    finding: 'Different records share the same filing ID.',
    handling: 'All conflicting versions are excluded.',
    uncertainty: 'The correct version is unknown.',
  },
  'ambiguous-accounts': {
    title: 'Ambiguous accounts',
    finding: 'Multiple accounts exist without an unambiguous later revision.',
    handling: 'No account is selected for the affected year.',
    uncertainty: 'The primary account needs verification.',
  },
}

function evidenceIndexes(issue: Issue, data: Dataset): number[] {
  if (issue.code === 'DQ-07') {
    const position = data.periods.findIndex(p => p.year === issue.years[0])
    const before = data.periods.slice(0, position).reverse().find(p => p.record)
    const after = data.periods.slice(position + 1).find(p => p.record)
    return [...new Set([...issue.indexes, ...[before, after].flatMap(p => p?.record?.sources.map(s => s.index) ?? [])])]
  }
  if (issue.indexes.length || issue.code !== 'DQ-04') return issue.indexes
  const position = data.periods.findIndex(p => p.year === issue.years[0])
  return [data.periods[position - 1], data.periods[position + 1]]
    .flatMap(p => p?.record?.sources.map(s => s.index) ?? [])
}

export function Quality({ data }: { data: Dataset }) {
  const [limit, setLimit] = useState(12)
  useEffect(() => {
    const openLinkedFinding = () => {
      if (!location.hash.startsWith('#quality-')) return
      const target = document.getElementById(location.hash.slice(1))
      if (target instanceof HTMLDetailsElement) target.open = true
    }
    openLinkedFinding()
    if (location.hash.startsWith('#quality-')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' })
    }
    window.addEventListener('hashchange', openLinkedFinding)
    return () => window.removeEventListener('hashchange', openLinkedFinding)
  }, [])
  const resolved = data.issues.filter(i => i.kind === 'resolved').length
  const review = data.issues.filter(i => i.kind === 'warning' || i.kind === 'error').length
  return (
    <section id="quality" className="story-section">
      <div className="section-heading">
        <div><span className="eyebrow">03 / Transparency</span><h2>Data quality &amp; sources</h2>
          <p>How the filings were interpreted, and where uncertainty remains.</p></div>
      </div>
      <div className="surface quality-panel">
        <div className="quality-summary">
          <span><CheckCircle2 size={17} /> {resolved} resolved</span>
          <span className="quality-review"><TriangleAlert size={17} /> {review} need review</span>
          <span><CircleHelp size={17} /> {data.issues.length - resolved - review} coverage {data.issues.length - resolved - review === 1 ? 'note' : 'notes'}</span>
        </div>
        {data.issues.length ? [...data.issues].sort((a, b) => a.code.localeCompare(b.code)).slice(0, limit).map((issue, index) => {
          const explanation = explanations[issue.code]
          const indexes = evidenceIndexes(issue, data)
          const status = issue.kind === 'resolved' ? 'Resolved' : issue.kind === 'info' ? 'Coverage note' : 'Needs review'
          return (
            <details className="quality-row" key={issue.code + '-' + index}
              id={data.issues.find(i => i.code === issue.code) === issue ? 'quality-' + issue.code : undefined}>
              <summary>
                <span className="quality-code">{issue.code}</span>
                <span className="quality-title">{explanation.title}</span>
                <span className={'quality-status ' + issue.kind}>{status}</span>
                <ChevronDown size={17} className="chevron" />
              </summary>
              <div className="quality-detail">
                <dl>
                  <div><dt>What was found</dt><dd>{explanation.finding}</dd></div>
                  <div><dt>How it was handled</dt><dd>{explanation.handling}</dd></div>
                  <div><dt>Remaining uncertainty</dt><dd>{explanation.uncertainty}</dd></div>
                  {issue.years.length > 0 && <div><dt>Financial years</dt><dd>{issue.years.map(displayYear).join(', ')}</dd></div>}
                </dl>
                {issue.code === 'DQ-04' && <p className="muted-note">Adjacent accounts provide context for the missing year.</p>}
                {issue.code === 'DQ-07' && <p className="muted-note">Nearby available accounts provide comparison context. Gaps do not establish year-over-year growth.</p>}
                <Evidence records={data.records} data={data} indexes={indexes}
                  {...(issue.code === 'DQ-07' ? { flaggedIndexes: issue.indexes } : {})} />
              </div>
            </details>
          )
        }) : <p className="empty-panel">No quality findings were identified.</p>}
        {data.issues.length > limit && <button className="more-button" onClick={() => setLimit(n => n + 12)}>Show more findings</button>}
      </div>
    </section>
  )
}
