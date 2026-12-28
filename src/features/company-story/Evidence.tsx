import { useState } from 'react'
import { FileText, TriangleAlert } from 'lucide-react'
import type { Dataset, Evidence as EvidenceRecord, SourceRow } from '../../data/types'
import { inrToLakh } from '../../data/schema'
import { formatLakh } from '../../lib/format'
import { displayDate, displayYear } from './format'

function RawRows({ sources }: { sources: SourceRow[] }) {
  const [limit, setLimit] = useState(20)
  return <>
    {sources.slice(0, limit).map(source => (
      <details className="raw-disclosure" key={source.index}>
        <summary>Raw row {source.index} · {source.filedRaw}</summary>
        <pre>{JSON.stringify(source.raw, null, 2)}</pre>
      </details>
    ))}
    {sources.length > limit && <button className="more-button" onClick={() => setLimit(n => n + 20)}>Show more raw rows</button>}
  </>
}

export function Evidence({ records, data, indexes, flaggedIndexes }: { records: EvidenceRecord[]; data: Dataset; indexes?: number[]; flaggedIndexes?: number[] }) {
  const [open, setOpen] = useState(false)
  const [limit, setLimit] = useState(20)
  const indexSet = indexes ? new Set(indexes) : null
  const selected = indexSet ? records.filter(r => r.sources.some(s => indexSet.has(s.index))) : records
  const rejected = indexSet ? data.rejected.filter(r => indexSet.has(r.index)) : []
  const entries = [...selected.map(record => ({ type: 'record' as const, record })),
    ...rejected.map(row => ({ type: 'rejected' as const, row }))]
  const suspectYears = new Set(data.periods.filter(p => p.suspect).map(p => p.year))
  if (!selected.length && !rejected.length) return null
  return (
    <details className="evidence-disclosure" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><FileText size={16} /> Source evidence <span className="evidence-count">{selected.length + rejected.length} {selected.length + rejected.length === 1 ? 'record' : 'records'}</span></summary>
      {open && <div className="evidence-list">
        {entries.slice(0, limit).map((entry, index) => {
          if (entry.type === 'rejected') return (
            <article className="evidence-record" key={'rejected-' + entry.row.index}>
              <strong>Raw row {entry.row.index} · excluded</strong>
              <pre>{JSON.stringify(entry.row.raw, null, 2)}</pre>
            </article>
          )
          const { record } = entry
          const suspect = record.filing.financial_year !== null && suspectYears.has(record.filing.financial_year)
          return (
            <article className="evidence-record" key={record.filing.id + '-' + index}>
              <div className="evidence-heading">
                <strong>{record.filing.id}</strong>
                <span className={'status-tag ' + record.status}>{record.status}</span>
              </div>
              {flaggedIndexes && <p>{record.sources.some(s => flaggedIndexes.includes(s.index)) ? 'Flagged observation' : 'Comparison context'}</p>}
              <p>{record.filing.form} · Filed {displayDate(record.filed)}
                {record.filing.financial_year && ' · FY ' + displayYear(record.filing.financial_year)}</p>
              {suspect && <p className="inline-warning"><TriangleAlert size={15} /> As reported · magnitude under review</p>}
              {record.filing.form === 'Accounts' && record.amountsInr && (
                <p>Reported unit · {record.filing.unit} · Revenue {record.filing.revenue} · Profit {record.filing.profit}<br />
                  Normalized · {formatLakh(inrToLakh(record.amountsInr.revenue))} revenue · {formatLakh(inrToLakh(record.amountsInr.profit))} profit</p>
              )}
              <RawRows sources={record.sources} />
            </article>
          )
        })}
        {entries.length > limit && <button className="more-button" onClick={() => setLimit(n => n + 20)}>Show more evidence</button>}
      </div>}
    </details>
  )
}
