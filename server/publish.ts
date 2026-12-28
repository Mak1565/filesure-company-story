import type { Pool } from 'pg'
import { baselineHash, validatePublication } from '../src/data/publication.js'

export async function publish(pool: Pool, bytes: Uint8Array, expected: number) {
  if (!Number.isSafeInteger(expected) || expected < 0 || expected >= 2147483647) {
    throw new Error('Invalid expected revision.')
  }
  const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  const data = await validatePublication(source, expected === 0 ? baselineHash : undefined)
  const result = await pool.query<{ revision: number }>(
    'select filesure.publish($1, $2) as revision', [expected, source],
  )
  return { revision: result.rows[0]!.revision, warnings: data.issues.filter(i => i.kind === 'warning').length }
}
