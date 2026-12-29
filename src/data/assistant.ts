import { z } from 'zod'
import { revisionSchema } from './publication.js'

export const maxQuestion = 400
export const questionSchema = z.strictObject({
  question: z.string().trim().min(1).max(maxQuestion),
  snapshot: revisionSchema.strict(),
})
export const citationSchema = z.strictObject({
  id: z.string().min(1).max(128), filed: z.iso.date(),
  rows: z.array(z.int().positive()).min(1).max(12),
  status: z.enum(['primary', 'superseded', 'event']),
})
export const factSchema = z.strictObject({
  text: z.string().min(1).max(1400),
  citations: z.array(citationSchema).min(1).max(16),
})
export const answerSchema = z.strictObject({
  snapshot: revisionSchema.strict(),
  facts: z.array(factSchema).min(1).max(5),
})
export type Fact = z.infer<typeof factSchema>
