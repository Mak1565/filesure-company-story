import { z } from 'zod'

export type Unit = 'rupees' | 'lakhs' | 'crores'
const text = z.string().min(1).max(4096)
const finite = z.number().finite()
const nonnegative = finite.nonnegative()
const inrAmount = nonnegative.refine(value => toPaise(value, 'rupees') !== null)
const count = nonnegative.int().max(Number.MAX_SAFE_INTEGER)
const common = {
  id: text,
  filed: text,
  financial_year: z.string().nullable(),
}

// Unknown fields are retained in raw evidence, but do not affect domain values.
export const filingSchema = z.discriminatedUnion('form', [
  z.object({ ...common, form: z.literal('Accounts'), financial_year: text,
    unit: z.enum(['rupees', 'lakhs', 'crores']), revenue: finite, profit: finite,
    note: text.optional() }),
  z.object({ ...common, form: z.literal('Incorporation'),
    directors: z.array(text).max(1000), capital_inr: inrAmount }),
  z.object({ ...common, form: z.literal('Annual return'), financial_year: text, shareholders: count }),
  z.object({ ...common, form: z.literal('Share allotment'), shares: count, raised_inr: inrAmount }),
  z.object({ ...common, form: z.literal('Loan registered'), lender: text, amount_inr: inrAmount }),
  z.object({ ...common, form: z.literal('Loan repaid'), lender: text, amount_inr: inrAmount }),
  z.object({ ...common, form: z.literal('Director left'), name: text }),
  z.object({ ...common, form: z.literal('Director joined'), name: text }),
])

export const datasetSchema = z.object({
  company: text,
  note: z.string().max(4096).optional(),
  filings: z.array(z.unknown()).max(100_000),
})

export type Filing = z.infer<typeof filingSchema>
export type Accounts = Extract<Filing, { form: 'Accounts' }>

/** Strict supported date formats, with calendar validation and no rollover. */
export function normalizeDate(value: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const local = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!iso && !local) return null
  const year = Number(iso ? iso[1] : local?.[3])
  const month = Number(iso ? iso[2] : local?.[2])
  const day = Number(iso ? iso[3] : local?.[1])
  if (year < 1000 || month < 1 || month > 12 || day < 1) return null
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (day > (days[month - 1] ?? 0)) return null
  return String(year) + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0')
}

/** A financial year must name two consecutive years. Bound the supported range
 * to keep gap generation predictable for untrusted input. */
export function financialYearStart(value: string): number | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  if (year < 1900 || year > 2199 || Number(match[2]) !== (year + 1) % 100) return null
  return year
}

export function financialYearLabel(year: number): string {
  return String(year) + '-' + String((year + 1) % 100).padStart(2, '0')
}

/** Supported amounts are at most INR 1 trillion in magnitude, to one paise.
 * Interpret the number's shortest decimal representation before scaling. */
export function toPaise(amount: number, unit: Unit): bigint | null {
  if (!Number.isFinite(amount)) return null
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(amount))
  if (!match) return null
  const fraction = match[3] ?? ''
  const exponent = Number(match[4] ?? 0) - fraction.length + 2 +
    (unit === 'rupees' ? 0 : unit === 'lakhs' ? 5 : 7)
  let value = BigInt((match[2] ?? '') + fraction)
  if (exponent >= 0) value *= 10n ** BigInt(exponent)
  else {
    const divisor = 10n ** BigInt(-exponent)
    if (value % divisor !== 0n) return null
    value /= divisor
  }
  if (value > 100_000_000_000_000n) return null
  return match[1] === '-' ? -value : value
}
export function toInr(amount: number, unit: Unit): number | null {
  const paise = toPaise(amount, unit)
  return paise === null ? null : Number(paise) / 100
}

export function inrToLakh(amount: number): number {
  return amount / 100_000
}
