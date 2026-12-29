import { createHash, X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { serveFilings } from '../../server/filings'
import { databasePool } from '../../server/database'
import { baselineHash, entityTag, maxPublicationBytes, validatePublication } from '../../src/data/publication'
import { fetchPublished, startSync } from '../../src/data/sync'
import { financialStory, latestSnapshot } from '../../src/lib/financials'
import { account } from './helpers'

const original = readFileSync('filings.json', 'utf8')
const digest = (text: string) => createHash('sha256').update(text).digest('hex')
const row = { revision: 1, publishedAt: '2026-12-28T13:19:37.000Z', digest: baselineHash, source: original }
const request = (headers = {}) => new Request('https://example.test/api/filings', { headers })
const read = async () => row
const signal = new AbortController().signal

describe('publication policy', () => {
  it('reuses the original financial logic, raw evidence and all review signals', async () => {
    const data = await validatePublication(original, baselineHash)
    const snapshot = latestSnapshot(data.periods)!
    expect(snapshot.revenue).toBe(1124.6)
    expect(snapshot.profit).toBe(102.3)
    expect(snapshot.margin.value).toBeCloseTo(9.096567)
    expect(data.rawCount).toBe(19)
    expect(data.issues.filter(i => i.kind === 'warning').map(i => i.code).sort()).toEqual(['DQ-04', 'DQ-06', 'DQ-07'])
    expect(financialStory(data.periods).at(-1)?.yoy.value).toBeNull()
  })
  it('accepts a later explicit revision while retaining superseded evidence', async () => {
    const filings = [account(2024, 100, 1), account(2024, 101, 2, { id: 'new', note: 'Revised', filed: '2025-12-02' })]
    const data = await validatePublication(JSON.stringify({ company: 'Example', filings }))
    expect(data.records.map(r => r.status)).toEqual(['superseded', 'primary'])
    expect(latestSnapshot(data.periods)?.profit).toBe(2)
  })
  it.each([
    [], [{}], [account(2024, 100, 10), {}], [account(2024, 12, 2, { id: ' ' })],
    [account(2024, 12, 2), account(2024, 14, 3)],
    [account(2024, 12, 2), account(2024, 14, 3, { id: 'other' })],
    [account(2024, 12, 0.00000001)],
  ].map(filings => ({ filings })))('rejects unsafe replacement %#', async ({ filings }) => {
    await expect(validatePublication(JSON.stringify({ company: 'Example', filings }))).rejects.toThrow()
  })
  it('checks byte size, decimal precision and digest before publication', async () => {
    await expect(validatePublication('é'.repeat(maxPublicationBytes / 2 + 1))).rejects.toThrow(/2 MiB/)
    await expect(validatePublication(original.replace('1124.6', '1124.60000000000001'))).rejects.toThrow(/precision/)
    await expect(validatePublication(original + ' ', baselineHash)).rejects.toThrow(/digest/)
  })
})

describe('read-only server function', () => {
  it('returns the exact snapshot and supports a conditional read', async () => {
    const response = await serveFilings(request(), read)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-filings-revision')).toBe('1')
    expect(response.headers.get('x-filings-published-at')).toBe(row.publishedAt)
    expect(response.headers.get('x-filings-sha256')).toBe(baselineHash)
    expect(await response.text()).toBe(original)
    const unchanged = await serveFilings(request({ 'If-None-Match': entityTag(row) }), read)
    expect(unchanged.status).toBe(304)
    expect(await unchanged.text()).toBe('')
  })
  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('rejects %s without connecting', async method => {
    const load = vi.fn(read)
    const response = await serveFilings(new Request(request(), { method }), load)
    expect(response.status).toBe(405)
    expect(response.headers.get('Allow')).toBe('GET')
    expect(load).not.toHaveBeenCalled()
  })
  it('sanitizes errors and fails closed on broken metadata, changed baseline or invalid content', async () => {
    const failure = await serveFilings(request(), async () => { throw new Error('private driver details') })
    expect(failure.status).toBe(503)
    expect(await failure.text()).not.toMatch(/private driver/)
    for (const change of [
      { revision: 0 }, { publishedAt: 'invalid' }, { source: original + ' ' },
      { source: original + ' ', digest: digest(original + ' ') },
      { revision: 2, source: '{}', digest: digest('{}') },
    ]) {
      expect((await serveFilings(request(), async () => ({ ...row, ...change }))).status).toBe(503)
    }
  })
  it('enforces separate roles and certificate verification outside loopback', async () => {
    const url = new URL('postgresql://filesure_reader.project@pool.example.test:6543/postgres')
    url.password = 'placeholder'
    expect(() => databasePool(undefined, 'filesure_reader')).toThrow()
    expect(() => databasePool(url.href, 'filesure_publisher')).toThrow()
    expect(() => databasePool(url.href + '?sslmode=disable', 'filesure_reader')).toThrow()
    const pool = databasePool(url.href, 'filesure_reader')
    expect(pool.options.ssl).toEqual({ rejectUnauthorized: true })
    await pool.end()
    url.hostname = 'aws-1-eu-west-1.pooler.supabase.com'
    const shared = databasePool(url.href, 'filesure_reader')
    const tls = shared.options.ssl
    if (!tls || typeof tls !== 'object' || typeof tls.ca !== 'string') throw new Error('Missing CA')
    expect(tls.rejectUnauthorized).toBe(true)
    expect(tls.checkServerIdentity).toBeUndefined()
    expect(createHash('sha256').update(new X509Certificate(tls.ca).raw).digest('hex'))
      .toBe('807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa')
    await shared.end()
    url.hostname += '.example.org'
    const other = databasePool(url.href, 'filesure_reader')
    expect(other.options.ssl).toEqual({ rejectUnauthorized: true })
    await other.end()
  })
})

describe('revision synchronization', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  it('pauses in the background, resumes without overlap and cancels pending work on unmount', async () => {
    vi.useFakeTimers()
    const doc = Object.assign(new EventTarget(), { hidden: false })
    const win = new EventTarget()
    vi.stubGlobal('document', doc)
    vi.stubGlobal('window', win)
    const mock = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(original))
      .mockImplementation(() => new Promise(() => {}))
    vi.stubGlobal('fetch', mock)
    const state = vi.fn()
    const stop = startSync(state)
    await vi.advanceTimersByTimeAsync(1)
    expect(state).toHaveBeenCalledWith(expect.objectContaining({ sync: 'offline' }))
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(120_000)
    expect(mock).toHaveBeenCalledTimes(2)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    win.dispatchEvent(new Event('online'))
    expect(state).toHaveBeenLastCalledWith(expect.objectContaining({ sync: 'checking' }))
    expect(mock).toHaveBeenCalledTimes(3)
    stop()
    expect(mock.mock.calls[2]?.[1]?.signal?.aborted).toBe(true)
    win.dispatchEvent(new Event('online'))
    expect(mock).toHaveBeenCalledTimes(3)
  })
  it('keeps the same dataset on 304 and rejects older, changed or corrupt responses', async () => {
    const updated = original.replace('1124.6', '1200')
    const current = { ...row, revision: 2, source: updated, digest: digest(updated) }
    const mock = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', mock)
    mock.mockResolvedValueOnce(await serveFilings(request(), async () => current))
    const snapshot = await fetchPublished(undefined, signal)
    expect(latestSnapshot(snapshot.data.periods)?.revenue).toBe(1200)
    mock.mockResolvedValueOnce(new Response(null, { status: 304, headers: { ETag: entityTag(current) } }))
    expect(await fetchPublished(snapshot, signal)).toBe(snapshot)
    expect(new Headers(mock.mock.calls[1]?.[1]?.headers).get('If-None-Match')).toBe(entityTag(current))
    for (const response of [
      await serveFilings(request(), read),
      await serveFilings(request(), async () => ({ ...row, revision: 2 })),
      new Response(null, { status: 304 }),
      new Response(original, { headers: (await serveFilings(request(), async () => ({ ...current, revision: 3 }))).headers }),
      new Response('<html>static host</html>'),
    ]) {
      mock.mockResolvedValueOnce(response)
      await expect(fetchPublished(snapshot, signal)).rejects.toThrow()
    }
  })
})
