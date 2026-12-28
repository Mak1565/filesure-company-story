const amountFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 7 })
const percentFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function formatAmount(value: number): string {
  return Number.isFinite(value) ? amountFormat.format(value) : 'Unavailable'
}

export function formatLakh(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'Unavailable' : 'INR ' + amountFormat.format(value) + ' lakh'
}

export function formatPercent(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'Unavailable' : percentFormat.format(value) + '%'
}
