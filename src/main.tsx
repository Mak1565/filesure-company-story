import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight } from 'lucide-react'
import { baselinePath, startSync, type LoadState } from './data/sync'
import { financialStory } from './lib/financials'
import { BrandMark, Header } from './features/company-story/Header'
import { Overview } from './features/company-story/Overview'
import { Performance } from './features/company-story/Performance'
import { Journey } from './features/company-story/Journey'
import { Assistant } from './features/company-story/Assistant'
import { Quality } from './features/company-story/Quality'
import './style.css'

type Ready = Extract<LoadState, { state: 'ready' }>

function CompanyProfile({ snapshot, sync }: Ready) {
  const { data, meta, source } = snapshot
  const story = useMemo(() => financialStory(data.periods), [data.periods])
  // Keep the evidence link pinned to the displayed bytes, even after a later publication.
  const [sourceUrl, setSourceUrl] = useState<string>()
  useEffect(() => {
    if (!meta) return
    const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }))
    setSourceUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [meta, source])
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header><Assistant meta={meta} offline={sync === 'offline'} /></Header>
      <main id="main-content" className="page-width main-content">
        <Overview data={data}>
          <p className={'sync-status' + (sync === 'offline' ? ' offline' : '')} role="status">
            {meta ? <>Revision {meta.revision} · Published <time dateTime={meta.publishedAt}>
              {new Date(meta.publishedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC
            </time></> : 'Original assessment dataset · Static fallback'}
            {' · '}{sync === 'checking' ? 'Checking for updates…' : sync === 'current' ? 'Up to date'
              : meta ? 'Sync unavailable. Showing the last verified revision. Retrying automatically.'
                : 'Published data unavailable. Retrying automatically.'}
          </p>
        </Overview>
        <Performance data={data} story={story} />
        <Journey data={data} story={story} />
        <Quality data={data} />
      </main>
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <span className="footer-brand"><BrandMark /> FileSure <span>Company intelligence</span></span>
          <a href={meta ? sourceUrl : baselinePath} target="_blank" rel="noreferrer">View source JSON <ArrowUpRight size={15} /></a>
        </div>
      </footer>
    </>
  )
}

function App() {
  const [load, setLoad] = useState<LoadState>({ state: 'loading' })
  useEffect(() => startSync(setLoad), [])

  if (load.state === 'ready') return <CompanyProfile {...load} />
  return (
    <main className="page-width state-screen">
      <div className="brand"><BrandMark /> FileSure</div>
      {load.state === 'loading' ? <p role="status">Loading source filings…</p>
        : <><h1>Source unavailable</h1><p role="alert">The source file could not be loaded.</p>
          <button className="retry-button" onClick={() => window.location.reload()}>Try again</button></>}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
