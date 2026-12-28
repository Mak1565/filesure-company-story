export function displayYear(year: string): string {
  return year.replace('-', '–')
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})

export function displayDate(iso: string): string {
  const date = new Date(iso + 'T00:00:00Z')
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date)
}

export function shortYear(year: string): string {
  return year.slice(2).replace('-', '–')
}
