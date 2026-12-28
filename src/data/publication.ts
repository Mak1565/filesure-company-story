import { z } from 'zod'
import { ingestJson } from './ingest.js'
import type { Dataset } from './types.js'

export const baselineHash = 'ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'
export const maxPublicationBytes = 2 * 1024 * 1024
export const revisionSchema = z.object({
  revision: z.int().positive().max(2147483647),
  publishedAt: z.iso.datetime(),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
}).refine(meta => meta.revision !== 1 || meta.digest === baselineHash)
export type Revision = z.infer<typeof revisionSchema>

export function entityTag(meta: Revision) {
  return 'W/"' + meta.revision + '-' + meta.digest + '"'
}

/** Use the original text so decimal precision is checked before JSON parsing. */
export async function validatePublication(source: string, expectedDigest?: string): Promise<Dataset> {
  const bytes = new TextEncoder().encode(source)
  if (bytes.length > maxPublicationBytes) throw new Error('Publication exceeds 2 MiB.')
  if (expectedDigest !== undefined) {
    const sha = await crypto.subtle.digest('SHA-256', bytes)
    const digest = Array.from(new Uint8Array(sha), b => b.toString(16).padStart(2, '0')).join('')
    if (digest !== expectedDigest) throw new Error('Unexpected source digest.')
  }
  const result = ingestJson(source)
  if (!result.ok) throw new Error(result.reason)
  const data = result.data
  // Preserve legitimate warnings, missing periods and resolved duplicate evidence.
  if (!data.company.trim() || !data.rawCount || data.rejected.length ||
    data.records.some(r => !r.filing.id.trim() || r.status === 'conflict' || r.status === 'ambiguous')) {
    throw new Error('Publication contains empty, invalid, conflicting or ambiguous records.')
  }
  return data
}
