import { z } from 'zod'
import { revisionSchema } from './publication.js'

export const maxQuestion = 400
export const accessSchema = z.strictObject({
  age: z.literal('adult'),
  purpose: z.enum(['assessment', 'business']),
  country: z.string().regex(/^[A-Z]{2}$/),
  privacy: z.literal(true),
})
export type Access = z.infer<typeof accessSchema>
export const replies = {
  hello: "Hello! I'm your FileSure financial assistant. I can compare financial years, explain chart warnings and trace company events to their filings.",
  unrelated: "I'm your FileSure financial assistant, specializing in company filings, financial performance and corporate history. I'd be happy to help you explore any of these topics.",
  missing: "The available company filings do not provide enough information to answer that reliably. However, I can help you understand the company's financial health, profitability and historical performance.",
}
export const questionSchema = z.strictObject({
  access: z.unknown().optional(),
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
