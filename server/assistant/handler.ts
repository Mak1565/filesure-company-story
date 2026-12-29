import { accessSchema, questionSchema, answerSchema } from '../../src/data/assistant.js'
import { entityTag, revisionSchema, validatePublication, type Revision } from '../../src/data/publication.js'
import { answer, ProviderBusy, type Provider } from './agent.js'
import { Unsupported } from './tools.js'
import { classify } from './conversation.js'

export type Services = {
  hosted?: boolean
  reserve: (request: Request) => Promise<boolean>
  read: (tag: string | null) => Promise<(Revision & { source: string | null }) | undefined>
  provider: Provider
}

function send(status: number, result: unknown) {
  return Response.json(result, { status, headers: {
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? { Allow: 'GET, POST' } : {}),
    ...(status === 429 ? { 'Retry-After': '60' } : {}),
  } })
}

async function readQuestion(request: Request) {
  if (Number(request.headers.get('Content-Length')) > 4096) return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const buffer = new Uint8Array(4096)
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > buffer.length) { await reader.cancel(); return null }
    buffer.set(value, size)
    size += value.length
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size))
  return questionSchema.parse(JSON.parse(text))
}

// Conservative subset of Google's supported regions. Excludes EEA, UK, CH
// and unknown locations. Only trust platform location on hosted functions.
const regions = new Set((
  'AL DZ AD AO AG AR AM AU AZ BS BH BD BB BZ BJ BT BO BA BW BR BN BF BI CV KH CM CA CF TD CL CO KM CR CI ' +
  'CD DJ DM DO EC EG SV GQ ER SZ ET FJ GA GM GE GH GD GT GN GW GY HT HN IN ID IQ IL JM JP JO KZ KE KI KW KG ' +
  'LA LB LS LR LY MG MW MY MV ML MH MR MU MX FM MD MC MN ME MA MZ NA NR NP NZ NI NE NG MK OM PK PW PS PA PG ' +
  'PY PE PH QA CG RW KN LC VC WS SM ST SA SN RS SC SL SG SB SO ZA KR SS LK SR TW TJ TZ TH TL TG TO TT TN TM ' +
  'TV TR UG UA AE US UY UZ VU VA VE VN YE ZM ZW'
).split(' '))

export async function serveAssistant(request: Request, services: Services | null) {
  const country = request.headers.get('x-vercel-ip-country') ?? ''
  if (services?.hosted && !regions.has(country)) return send(403, { error: 'region' })
  if (request.method === 'GET') return send(200, { enabled: !!services, ...(services?.hosted && { country }) })
  if (request.method !== 'POST') return send(405, { error: 'method' })
  if (!services) return send(503, { error: 'disabled' })
  const site = request.headers.get('Sec-Fetch-Site')
  if (site && site !== 'same-origin') return send(403, { error: 'origin' })
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim() !== 'application/json') {
    return send(415, { error: 'json' })
  }
  const input = await readQuestion(request).catch(() => null)
  if (!input) return send(400, { error: 'question' })
  if (services.hosted) {
    const access = accessSchema.safeParse(input.access)
    if (!access.success || access.data.country !== country) return send(403, { error: 'eligibility' })
  }
  const changed = () => send(409, { error: 'revision' })
  const limited = () => send(429, { error: 'limit' })
  const tag = entityTag(input.snapshot)
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)])
    if (!await services.reserve(request)) return limited()
    const row = await services.read(null)
    if (!row?.source) throw new Error('No publication')
    if (tag !== entityTag(revisionSchema.parse(row))) return changed()
    const data = await validatePublication(row.source, input.snapshot.digest)
    const reply = classify(input.question)
    if (reply) return send(422, { error: 'unsupported', reply })
    const facts = await answer(input.question, data, services.provider, signal)
    const latest = await services.read(tag)
    if (!latest || tag !== entityTag(revisionSchema.parse(latest))) return changed()
    signal.throwIfAborted()
    return send(200, answerSchema.parse({ snapshot: input.snapshot, facts }))
  } catch (error) {
    if (error instanceof Unsupported) return send(422, { error: 'unsupported', reply: 'missing' })
    if (error instanceof ProviderBusy) return limited()
    return send(503, { error: 'unavailable' })
  }
}
