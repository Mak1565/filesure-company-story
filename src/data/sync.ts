import { ingestJson } from './ingest'
import { entityTag, revisionSchema, validatePublication, type Revision } from './publication'
import type { Dataset } from './types'

export const baselinePath = import.meta.env.BASE_URL + 'data/filings.json'
export type Snapshot = { data: Dataset; meta: Revision | null; source: string }
export type LoadState =
  | { state: 'loading' | 'error' }
  | { state: 'ready'; snapshot: Snapshot; sync: 'checking' | 'current' | 'offline' }

function requestOptions(signal: AbortSignal): RequestInit {
  return { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]), cache: 'no-store' }
}

export async function fetchPublished(previous: Snapshot | undefined, signal: AbortSignal): Promise<Snapshot> {
  const headers = new Headers()
  const prior = previous?.meta
  if (prior) headers.set('If-None-Match', entityTag(prior))
  const response = await fetch(import.meta.env.BASE_URL + 'api/filings', { ...requestOptions(signal), headers })
  const tag = response.headers.get('ETag')
  if (response.status === 304 && previous && prior && tag === entityTag(prior)) return previous
  if (response.status !== 200 || !response.headers.get('Content-Type')?.startsWith('application/json')) {
    throw new Error('Published filings unavailable.')
  }
  const meta = revisionSchema.parse({
    revision: Number(response.headers.get('X-Filings-Revision')),
    publishedAt: response.headers.get('X-Filings-Published-At'),
    digest: response.headers.get('X-Filings-SHA256'),
  })
  if (tag !== entityTag(meta) || (prior && (meta.revision < prior.revision ||
    (meta.revision === prior.revision && meta.digest !== prior.digest)))) {
    throw new Error('Inconsistent revision.')
  }
  const source = await response.text()
  const data = await validatePublication(source, meta.digest)
  if (previous && previous.data.company !== data.company) throw new Error('Different company.')
  if (previous && prior?.revision === meta.revision) return previous
  return { meta, data, source }
}

async function fetchBaseline(signal: AbortSignal): Promise<Snapshot> {
  const response = await fetch(baselinePath, requestOptions(signal))
  if (!response.ok) throw new Error('Source unavailable.')
  const source = await response.text()
  const result = ingestJson(source)
  if (!result.ok) throw new Error(result.reason)
  return { meta: null, data: result.data, source }
}

/** A single flight per mounted profile. A failed poll never replaces good data. */
export function startSync(update: (state: LoadState) => void) {
  const controller = new AbortController()
  const { signal } = controller
  let snapshot: Snapshot | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let running = false

  async function refresh() {
    if (running || signal.aborted) return
    clearTimeout(timer)
    running = true
    if (snapshot) update({ state: 'ready', snapshot, sync: 'checking' })
    try {
      snapshot = await fetchPublished(snapshot, signal)
      if (!signal.aborted) update({ state: 'ready', snapshot, sync: 'current' })
    } catch {
      if (signal.aborted) return
      try {
        snapshot ??= await fetchBaseline(signal)
        if (!signal.aborted) update({ state: 'ready', snapshot, sync: 'offline' })
      } catch {
        if (!signal.aborted) update({ state: 'error' })
      }
    } finally {
      running = false
      if (!signal.aborted && !document.hidden) timer = setTimeout(refresh, 60_000)
    }
  }
  function resume() {
    if (document.hidden) clearTimeout(timer)
    else void refresh()
  }
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('online', resume)
  void refresh()
  return () => {
    controller.abort()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', resume)
    window.removeEventListener('online', resume)
  }
}
