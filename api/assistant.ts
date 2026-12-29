import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { databasePool, readCurrent } from '../server/database.js'
import { gemini } from '../server/assistant/gemini.js'
import { serveAssistant, type Services } from '../server/assistant/handler.js'

let services: Services | undefined
function configure(): Services | null {
  const env = process.env
  const limit = Number(env.FILESURE_AI_DAILY_LIMIT)
  const meterUrl = env.FILESURE_METER_URL
  if (env.FILESURE_AI_ENABLED !== 'true' || env.FILESURE_GEMINI_UNBILLED !== 'true' || !env.GEMINI_API_KEY?.trim() ||
    !meterUrl || !env.FILESURE_READER_URL || !Number.isInteger(limit) || limit < 1 || limit > 20 ||
    (env.VERCEL_ENV === 'production' && env.VERCEL !== '1') ||
    (env.VERCEL === '1' && !['preview','production'].includes(env.VERCEL_ENV ?? ''))) return null
  const meter = databasePool(meterUrl, 'filesure_meter')
  const reader = databasePool(env.FILESURE_READER_URL, 'filesure_reader')
  return {
    hosted: env.VERCEL === '1',
    async reserve(request) {
      // Never accept an IP from the JSON body or an arbitrary forwarding header.
      const client = env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : '127.0.0.1'
      if (!client || !isIP(client)) return false
      const bucket = createHmac('sha256', meterUrl).update('quota:' + client).digest('hex')
      const result = await meter.query('select filesure_usage.reserve($1, $2) as granted', [bucket, limit])
      return result.rows[0]?.granted === true
    },
    read: tag => readCurrent(reader, tag),
    provider: gemini(env.GEMINI_API_KEY.trim()),
  }
}

export default {
  fetch(request: Request) {
    try { services ??= configure() ?? undefined } catch { /* Invalid configuration stays disabled. */ }
    return serveAssistant(request, services ?? null)
  },
}
