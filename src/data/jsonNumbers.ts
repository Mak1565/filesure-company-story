/** Check JSON numeric tokens before JSON.parse can round their decimal values.
 * Strings are skipped, including escaped quotes. JSON.parse validates syntax. */
function decimalKey(token: string): string | null {
  if (token.length > 128) return null
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(token)
  if (!match) return null
  let digits = ((match[2] ?? '') + (match[3] ?? '')).replace(/^0+/, '')
  if (!digits) return '0'
  let exponent = Number(match[4] ?? 0) - (match[3]?.length ?? 0)
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000) return null
  while (digits.endsWith('0')) { digits = digits.slice(0, -1); exponent++ }
  return (match[1] ?? '') + digits + 'e' + exponent
}

export function hasLossyJsonNumber(json: string): boolean {
  const tokens = /"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g
  for (const [token] of json.matchAll(tokens)) {
    if (token.startsWith('"')) continue
    const value = Number(token)
    const key = decimalKey(token)
    if (!Number.isFinite(value) || key === null || key !== decimalKey(String(value))) return true
  }
  return false
}
