import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight } from 'lucide-react'
import { ingestJson } from './data/ingest'
import type { Dataset } from './data/types'
import { financialStory } from './lib/financials'
import { BrandMark, Header } from './features/company-story/Header'
import { Overview } from './features/company-story/Overview'
import { Performance } from './features/company-story/Performance'
import { Journey } from './features/company-story/Journey'
import { Quality } from './features/company-story/Quality'
import './style.css'

type LoadState = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: Dataset }

function CompanyProfile({ data }: { data: Dataset }) {
  const story = useMemo(() => financialStory(data.periods), [data.periods])
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <main id="main-content" className="page-width main-content">
        <Overview data={data} />
        <Performance data={data} story={story} />
        <Journey data={data} story={story} />
        <Quality data={data} />
      </main>
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <span className="footer-brand"><BrandMark /> FileSure <span>Company intelligence</span></span>
          <a href={import.meta.env.BASE_URL + 'data/filings.json'} target="_blank" rel="noreferrer">View source JSON <ArrowUpRight size={15} /></a>
        </div>
      </footer>
    </>
  )
}

function App() {
  const [load, setLoad] = useState<LoadState>({ state: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    async function loadSource() {
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'data/filings.json', { signal: controller.signal })
        if (!response.ok) throw new Error('The source file could not be loaded.')
        const result = ingestJson(await response.text())
        if (!controller.signal.aborted) {
          setLoad(result.ok ? { state: 'ready', data: result.data } : { state: 'error', message: result.reason })
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoad({ state: 'error', message: error instanceof Error ? error.message : 'Unable to load source data.' })
      }
    }
    void loadSource()
    return () => controller.abort()
  }, [])

  if (load.state === 'ready') return <CompanyProfile data={load.data} />
  return (
    <main className="page-width state-screen">
      <div className="brand"><BrandMark /> FileSure</div>
      {load.state === 'loading' ? <p role="status">Loading source filings…</p>
        : <><h1>Source unavailable</h1><p role="alert">{load.message}</p>
          <button className="retry-button" onClick={() => window.location.reload()}>Try again</button></>}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
