import type { Evidence as EvidenceRecord } from '../data/types.js'
import { inrToLakh } from '../data/schema.js'
import { formatLakh } from './format.js'

export function eventDescription(record: EvidenceRecord): string {
  const f = record.filing
  switch (f.form) {
    case 'Incorporation':
      return 'Incorporation recorded. Directors listed · ' + f.directors.join(', ') + '. Capital · ' + formatLakh(inrToLakh(f.capital_inr)) + '.'
    case 'Annual return':
      return f.shareholders + ' shareholders reported for FY ' + f.financial_year.replace('-', '–') + '.'
    case 'Share allotment':
      return f.shares.toLocaleString('en-IN') + ' shares allotted, with ' + formatLakh(inrToLakh(f.raised_inr)) + ' raised.'
    case 'Loan registered':
    case 'Loan repaid':
      return formatLakh(inrToLakh(f.amount_inr)) + ' recorded with ' + f.lender + '.'
    case 'Director left': return f.name + ' was recorded as leaving.'
    case 'Director joined': return f.name + ' was recorded as joining.'
    case 'Accounts': return 'Accounts filing.'
  }
}
