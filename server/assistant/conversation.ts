import type { Dataset } from '../../src/data/types.js'
import { Unsupported } from './tools.js'

// Translate questions to a closed vocabulary. Only constant labels and
// references already in the public snapshot may enter a model request.
const topics: [RegExp, string][] = [
  [/\b(revenue|sales|turnover|income)\b/i, 'revenue'],
  [/\b(profits?|profitability|profitable|earnings|loss(es)?|loss-making)\b/i, 'profit or loss'],
  [/\bmargins?\b/i, 'profit margin'],
  [/\b(chart|graph|visuali[sz]ation)s?\b/i, 'chart'],
  [/\b(flag(s|ged)?|suspicious|warnings?|issues?|anomal\w*|quality|unusual|concerns?|outliers?|errors?|review|resolved|unresolved)\b/i, 'quality warnings'],
  [/\b(gaps?|missing|absent|no accounts)\b/i, 'missing accounts'],
  [/\b(revisions?|revised|superseded|amended|restated|original)\b/i, 'original and revised evidence'],
  [/\b(loans?|repaid|repayments?|borrowings?|lenders?|debt)\b/i, 'loan events'],
  [/\b(directors?|joined|resign\w*|appointed|board)\b/i, 'director events'],
  [/\b(shareholders?|annual returns?)\b/i, 'shareholders'],
  [/\b(allot\w*|shares?)\b/i, 'share allotment'],
  [/\b(incorporat\w*|founded|established)\b/i, 'incorporation'],
  [/\b(events?|timeline|corporate history)\b/i, 'corporate events'],
  [/\b(histor\w*|journey|overview|perform\w*|health|trends?|over time|recover\w*|setbacks?|summary|summari[sz]e|story)\b/i, 'performance history'],
  [/\b(compare\w*|growth|grew|grow|difference|versus|vs|yoy|decline\w*|increas\w*|decreas\w*)\b/i, 'compare'],
  [/\b(filings?|sources?|evidence|records?|accounts?|reported|financials?|fy|metrics?|figures?|numbers?)\b/i, 'filing data'],
]
const qualifiers: [RegExp, string][] = [
  [/\b(latest|recent|last year|current year)\b/i, 'latest'],
  [/\b(previous|prior|year over year|year-on-year)\b/i, 'previous year'],
  [/\b(best|highest|peak|maximum|largest)\b/i, 'highest'],
  [/\b(worst|lowest|minimum|smallest)\b/i, 'lowest'],
]
const references = /\b(?:S\d+|DQ-\d+|(?:19|20)\d{2}(?:[-–]\d{2})?)\b/gi
const unsupported = /\b(forecasts?|predict\w*|tomorrow|next year|future|invest\w*|outstanding debt|net profit|ebitda|share price|cash flow|market cap|employees?|salary|salaries|ceo|valuation|customers?|competitors?|dividends?|tax(es)?|phone|email|address|contact|expenses?|bank balance)\b/i

export function classify(question: string) {
  const text = question.trim().replace(/[?!.]+$/, '')
  if (/^(?:(?:hi|hey|hello|greetings|good (?:morning|afternoon|evening))\b[, ]*)?(?:there|filesure|assistant|help|how are you|who are you|what (?:can|do) you (?:do|answer|help(?: me)? with)|what can i ask(?: you)?|how can you help(?: me)?|what are your capabilities|what is your role|thanks?|thank you)?$/i.test(text)) return 'hello'
  if (/\b(weather|cricket|football|recipe|joke|poem|movie|politics|song|capital of|write code|pizza)\b/i.test(text)) return 'unrelated'
  if (unsupported.test(text) || /\b(why|cause[ds]?|reason)\b/i.test(text) &&
    !/\b(flags?|flagged|warning|chart|issues?|gap|missing|quality|anomaly|suppressed|withheld|review|revised)\b/i.test(text)) return 'missing'
  if (text.match(references) || topics.some(([pattern]) => pattern.test(text))) return null
  return /\b(company|business|tarangini|firm|packaging|corporate|products?|headquarters|owners?)\b/i.test(text)
    ? 'missing' : 'unrelated'
}

export function financialQuery(question: string, data: Dataset) {
  const labels = [...topics,...qualifiers].filter(([pattern]) => pattern.test(question)).map(([, label]) => label)
  const refs = (question.match(references) ?? []).map(value => value.toUpperCase().replace('–', '-'))
  const allowed = new Set([
    ...data.records.flatMap(r => [r.filing.id, r.filed.slice(0,4)]),
    ...data.periods.map(p => p.year), ...data.issues.map(i => i.code),
  ])
  if (refs.some(ref => !allowed.has(ref)) || (!labels.length && !refs.length)) throw new Unsupported()
  if (refs.length >= 2 && /\b(change\w*|between|from)\b/i.test(question)) labels.push('compare')
  return 'Financial question topics: ' + labels.join(', ') + '. Public references: ' + refs.join(', ')
}
