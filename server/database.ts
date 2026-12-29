import { Pool } from 'pg'
import { supabaseCA } from './supabase-ca.js'

export function databasePool(connection: string | undefined, role: 'filesure_reader' | 'filesure_publisher' | 'filesure_meter') {
  if (!connection) throw new Error('Missing database configuration.')
  const url = new URL(connection)
  // Parse explicitly. URL query options must never override TLS or the login.
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search || url.hash ||
    !url.password || !url.hostname || url.username.split('.')[0] !== role) {
    throw new Error('Invalid database configuration.')
  }
  const local = url.hostname === '127.0.0.1' || url.hostname === 'localhost'
  const supabase = /^[a-z0-9-]+\.pooler\.supabase\.com$/i.test(url.hostname)
  const pool = new Pool({
    host: url.hostname, port: Number(url.port || 5432),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)) || 'postgres',
    ssl: local ? false : { rejectUnauthorized: true, ...(supabase ? { ca: supabaseCA } : {}) },
    max: 2, connectionTimeoutMillis: 3000, query_timeout: 4000,
    idleTimeoutMillis: 10000, allowExitOnIdle: true,
  })
  // pg evicts disconnected idle clients. Do not log driver errors or connection details.
  pool.on('error', () => {})
  return pool
}

export async function readCurrent(pool: Pool, knownTag: string | null = null) {
  // On a matching tag, keep the full text in Postgres. Read metadata and
  // content in one statement so a concurrent publish cannot mix revisions.
  const { rows } = await pool.query<{ revision: number; published_at: Date; digest: string; source: string | null }>(
    `select revision, published_at, digest,
       case when $1::text = ('W/"' || revision || '-' || digest || '"') then null else source end as source
     from filesure.current_publication`, [knownTag],
  )
  const row = rows[0]
  if (!row) throw new Error('No published dataset.')
  return { revision: row.revision, publishedAt: row.published_at.toISOString(), digest: row.digest, source: row.source }
}
