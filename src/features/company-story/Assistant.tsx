import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUp, ChevronRight, FileSearch, MessageCircleQuestion, X } from 'lucide-react'
import { accessSchema, answerSchema, maxQuestion, replies, type Access, type Fact } from '../../data/assistant'
import { entityTag, type Revision } from '../../data/publication'
import './assistant.css'

const prompts = ['How has performance changed over time?', 'Why are some chart values flagged?',
  'What changed in the revised accounts?', 'What do the loan filings tell us?']
const errors: Record<number, string> = {
  409: 'The publication changed. Wait for the page to sync before asking again.',
  429: 'The usage limit for this site or Gemini’s free tier has been reached. Please try again later.',
}
const unavailable = 'The assistant is temporarily unavailable. Please try again later.'
type Exchange = { question: string; facts: Fact[] }

const restricted = 'The assistant is unavailable for this location or use. You can still explore the financial dashboard and source filings.'

function Eligibility({ country, proceed }: { country: string; proceed: (access: Access) => void }) {
  const [denied, setDenied] = useState(false)
  if (denied) return <p className="assistant-intro" role="status">{restricted}</p>
  const region = new Intl.DisplayNames(['en'], {type:'region'}).of(country)
  return <form className="assistant-intro assistant-access" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const access = accessSchema.safeParse({ country, age:form.get('age'), purpose:form.get('purpose'), privacy:form.has('privacy') })
    if (access.success) proceed(access.data)
    else setDenied(true)
  }}>
    <h3>Professional access</h3>
    <p>This demonstration uses fictional filings. It’s for adults evaluating the assessment or reviewing company finances professionally.</p>
    <label>Age group<select name="age" required defaultValue="">
      <option disabled value="">Choose a group</option><option value="minor">Under 18</option><option value="adult">18 or older</option>
    </select></label>
    <label>Purpose<select name="purpose" required defaultValue="">
      <option disabled value="">Choose a purpose</option><option value="assessment">Professional assessment</option>
      <option value="business">Business analysis</option><option value="personal">Personal use</option>
    </select></label>
    <details><summary>How your information is used</summary>
      <p>Vercel processes your IP to check location and limit requests. Supabase stores a short-lived keyed identifier and usage counts.
        The server checks your selections and question without saving a transcript. Closing the panel clears this chat.</p>
      <p>Gemini receives selected financial topics, public references and filing summaries. Google may review inputs and outputs and use them to improve its services. We don’t use this information for advertising.
        {' '}<a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Google’s terms</a></p>
    </details>
    <label><input type="checkbox" name="privacy" required /> I’m in {region} and understand the data use above. I’ll leave out private, personal and sensitive information.</label>
    <button className="retry-button" type="submit">Continue to questions</button>
  </form>
}

function Answer({ fact }: { fact: Fact }) {
  return <div className="assistant-fact">
    <p>{fact.text}</p>
    {fact.citations.length > 0 && <details>
      <summary>Sources · {fact.citations.slice(0, 3).map(c => c.id).join(', ')}
        {fact.citations.length > 3 && ' +' + (fact.citations.length - 3)}</summary>
      {fact.citations.map(c => <p key={c.id}><bdi>{c.id}</bdi> · {c.status} · filed {c.filed} ·
        {c.rows.length === 1 ? ' row ' : ' rows '}{c.rows.join(', ')}</p>)}
    </details>}
  </div>
}

// Only retry a failed connection on the read-only configuration check.
// Return every HTTP response, including access and quota denials, unchanged.
async function checkAvailability(signal: AbortSignal) {
  const check = () => fetch('/api/assistant', {
    cache: 'no-store', signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  })
  try { return await check() } catch {
    signal.throwIfAborted()
    return check()
  }
}

function Conversation({ meta }: { meta: Revision }) {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [country, setCountry] = useState('')
  const [access, setAccess] = useState<Access>()
  const [blocked, setBlocked] = useState(false)
  const [history, setHistory] = useState<Exchange[]>([])
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const active = useRef<AbortController | null>(null)
  const limit = history.length >= 6
  useEffect(() => {
    const controller = new AbortController()
    checkAvailability(controller.signal)
      .then(async response => {
        if (response.status === 403) { setBlocked(true); return }
        if (!response.ok) throw new Error()
        const config: unknown = await response.json()
        if (typeof config !== 'object' || !config || !('enabled' in config) || typeof config.enabled !== 'boolean') throw new Error()
        if ('country' in config && typeof config.country === 'string' && /^[A-Z]{2}$/.test(config.country)) setCountry(config.country)
        setEnabled(config.enabled)
      }).catch(() => { if (!controller.signal.aborted) setError(unavailable) })
    return () => { controller.abort(); active.current?.abort() }
  }, [])
  useEffect(() => {
    const panel = log.current
    if (panel) panel.scrollTop = panel.scrollHeight
  }, [history, pending, error])

  async function ask(value: string) {
    const question = value.trim()
    if (!question || active.current || limit || stale || !enabled) return
    const controller = new AbortController()
    active.current = controller
    setPending(question)
    setError('')
    setDraft('')
    function failure(message: string) {
      setHistory(previous => [...previous, { question, facts: [] }])
      setError(message)
      setDraft(question)
    }
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, snapshot: meta, access }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]),
      })
      if (response.status === 422) {
        const code = (await response.json()).reply
        const text = code === 'hello' ? replies.hello : code === 'unrelated' ? replies.unrelated : replies.missing
        setHistory(previous => [...previous, { question, facts:[{ text, citations:[] }] }])
        return
      }
      if (response.status === 403) {
        setHistory(previous => [...previous, {question, facts:[{text:restricted,citations:[]}]}])
        setStale(true)
        return
      }
      if (!response.ok) {
        if (response.status === 409) setStale(true)
        failure(errors[response.status] ?? unavailable)
        return
      }
      const answer = answerSchema.parse(await response.json())
      if (entityTag(meta) !== entityTag(answer.snapshot)) {
        setStale(true)
        failure(errors[409]!)
        return
      }
      setHistory(previous => [...previous, { question, facts: answer.facts }])
    } catch {
      failure(unavailable)
    } finally {
      setPending('')
      active.current = null
    }
  }

  if (blocked) return <div className="assistant-intro" role="status">{restricted}</div>
  if (!enabled) return <div className="assistant-intro" role="status">{error || (enabled === false
    ? 'AI answers are turned off for this site. You can still explore the financial table and source evidence.'
    : 'Checking assistant availability…')}</div>
  if (country && !access) return <Eligibility country={country} proceed={setAccess} />
  return <>
    <div ref={log} className="assistant-log" role="log" aria-label="Questions and answers" tabIndex={0}>
      {!history.length && !pending && <div className="assistant-starters">
        <h3>What would you like to check?</h3>
        <p>Ask about the charts, a financial year or a filing ID. Each question stands alone.</p>
        {prompts.map(prompt => <button type="button" disabled={stale} key={prompt} onClick={() => ask(prompt)}>
          {prompt}<ChevronRight size={16} aria-hidden="true" />
        </button>)}
      </div>}
      {history.map((exchange, i) => <div key={i}>
        <p className="assistant-question">{exchange.question}</p>
        {exchange.facts.map((fact, index) => <Answer key={index} fact={fact} />)}
      </div>)}
      {pending && <><p className="assistant-question">{pending}</p><p role="status">Checking the filings…</p></>}
      {error && <p className="assistant-error" role="alert">{error}</p>}
    </div>
    <form className="assistant-form" onSubmit={e => { e.preventDefault(); void ask(draft) }}>
      {limit ? <button type="button" className="retry-button" onClick={() => {setHistory([]); setError(''); setDraft('')}}>Start a new chat</button> :
        <div><input aria-label="Question about the filings" placeholder="Ask about the filings…" value={draft}
          autoComplete="off" maxLength={maxQuestion} disabled={!!pending || stale}
          onChange={e => setDraft(e.target.value)} />
          <button type="submit" disabled={!draft.trim() || !!pending || stale} aria-label="Send question">
            <ArrowUp size={20} aria-hidden="true" />
          </button></div>}
      <p>Google may review financial topics and filing summaries. Leave out personal and confidential information. Check the sources.</p>
    </form>
  </>
}

export function Assistant({ meta, offline }: { meta: Revision | null; offline: boolean }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const dialog = panel.current!
    const wide = window.matchMedia('(min-width: 1200px)')
    function show() {
      if (dialog.open) dialog.close()
      if (wide.matches) dialog.show()
      else dialog.showModal()
      close.current?.focus({ preventScroll: true })
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && wide.matches) setOpen(false)
    }
    show()
    wide.addEventListener('change', show)
    document.addEventListener('keydown', escape)
    return () => {
      wide.removeEventListener('change', show)
      document.removeEventListener('keydown', escape)
      dialog.close()
      trigger.current?.focus({ preventScroll: true })
    }
  }, [open])
  return <>
    <button ref={trigger} type="button" className="assistant-trigger" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(!open)}><MessageCircleQuestion size={18} aria-hidden="true" /> Ask filings</button>
    {open && createPortal(<dialog className="assistant" ref={panel} aria-labelledby="assistant-title"
      onCancel={() => setOpen(false)}>
      <div className="assistant-header">
        <span><FileSearch size={21} aria-hidden="true" /></span>
        <div><h2 id="assistant-title">Financial assistant</h2>
          <p aria-live="polite">{meta ? 'Published revision ' + meta.revision : 'Static fallback'}</p></div>
        <button type="button" ref={close} onClick={() => setOpen(false)} aria-label="Close assistant"><X size={20} /></button>
      </div>
      {meta && !offline ? <Conversation key={entityTag(meta)} meta={meta} /> :
        <div className="assistant-intro" role="status">
          <h3>{meta ? 'Waiting for synchronization' : 'Showing the original filings'}</h3>
          <p>Questions are paused until a published revision can be verified. The charts and source evidence are still available.</p>
        </div>}
    </dialog>, document.body)}
  </>
}
