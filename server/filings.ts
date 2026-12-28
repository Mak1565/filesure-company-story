import { entityTag, revisionSchema, validatePublication, type Revision } from '../src/data/publication.js'

export async function serveFilings(request: Request, read: (tag: string | null) => Promise<Revision & { source: string | null }>) {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Type': 'application/json; charset=utf-8',
  })
  if (request.method !== 'GET') {
    headers.set('Allow', 'GET')
    return new Response(null, { status: 405, headers })
  }
  try {
    const knownTag = request.headers.get('If-None-Match')
    const row = await read(knownTag)
    const meta = revisionSchema.parse(row)
    const tag = entityTag(meta)
    const unchanged = knownTag === tag
    if (!unchanged) {
      if (row.source === null) throw new Error('Missing snapshot.')
      await validatePublication(row.source, meta.digest)
    }
    headers.set('ETag', tag)
    headers.set('X-Filings-Revision', String(meta.revision))
    headers.set('X-Filings-Published-At', meta.publishedAt)
    headers.set('X-Filings-SHA256', meta.digest)
    return new Response(unchanged ? null : row.source, { headers, status: unchanged ? 304 : 200 })
  } catch {
    return Response.json({ error: 'Published filings unavailable.' }, { status: 503, headers })
  }
}
