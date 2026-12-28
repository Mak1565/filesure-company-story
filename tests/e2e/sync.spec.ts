import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { entityTag } from '../../src/data/publication'

const baseline = readFileSync('filings.json', 'utf8')
const updated = baseline.replace('1124.6', '1200')
const endpoint = '**/api/filings'
function publication(revision: number, body: string) {
  const digest = createHash('sha256').update(body).digest('hex')
  const publishedAt = '2026-12-28T13:19:37.000Z'
  return {
    status: 200, body, contentType: 'application/json',
    headers: {
      'x-filings-revision': String(revision), 'x-filings-sha256': digest,
      'x-filings-published-at': publishedAt, etag: entityTag({ revision, digest, publishedAt }),
    },
  }
}

test('polls for a new publication without reloading and pins source evidence to the visible revision', async ({ page }) => {
  await page.clock.install()
  let revision = 1
  const tags: (string | undefined)[] = []
  await page.route(endpoint, route => {
    tags.push(route.request().headers()['if-none-match'])
    return route.fulfill(revision === 1 ? publication(1, baseline) : publication(2, updated))
  })
  await page.goto('/')
  const status = page.locator('.sync-status')
  await expect(status).toContainText('Revision 1')
  await expect(page.locator('.metric-value').first()).toContainText('1,124.6')
  await page.getByText('View financial table').click()
  revision = 2
  await page.clock.fastForward(61_000)
  await expect(status).toContainText('Revision 2')
  expect(tags).toEqual([undefined, publication(1, baseline).headers.etag])
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.locator('.metric-value').first()).toContainText('1,200')
  const source = page.getByRole('link', { name: 'View source JSON' })
  await expect.poll(() => source.evaluate(async link => (await fetch((link as HTMLAnchorElement).href)).text())).toBe(updated)
})

test('keeps the last good publication during failed sync and recovers on reconnect', async ({ page }) => {
  let mode = 'initial'
  let baselineLoads = 0
  await page.route('**/data/filings.json', route => { baselineLoads++; return route.continue() })
  await page.route(endpoint, route => {
    if (mode === 'offline') return route.abort()
    if (mode === 'invalid') return route.fulfill(publication(3, '{"company":"X","filings":[{}]}'))
    if (mode === 'recovered') return route.fulfill(publication(3, baseline))
    return route.fulfill(publication(2, updated))
  })
  await page.goto('/')
  const status = page.locator('.sync-status')
  await expect(status).toContainText('Revision 2')
  for (const next of ['offline', 'invalid', 'recovered']) {
    mode = next
    const complete = page.waitForRequest(endpoint)
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await complete
    if (mode !== 'recovered') {
      await expect(status).toContainText('Sync unavailable')
      await expect(status).toContainText('Revision 2')
      await expect(page.locator('.metric-value').first()).toContainText('1,200')
    }
  }
  await expect(status).toContainText('Revision 3')
  await expect(status).toContainText('Up to date')
  expect(baselineLoads).toBe(0)
})

test('labels the original fallback on a phone and automatically switches back to published data', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.clock.install()
  let online = false
  await page.route(endpoint, route => online ? route.fulfill(publication(2, updated)) : route.fulfill({ status: 503 }))
  await page.goto('/')
  const status = page.locator('.sync-status')
  await expect(status).toContainText('Original assessment dataset · Static fallback')
  await expect(page.locator('.metric-value')).toHaveText(['INR 1,124.6 lakh', 'INR 102.3 lakh', '9.1%'])
  await expect(page.getByRole('link', { name: 'View source JSON' })).toHaveAttribute('href', '/data/filings.json')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  online = true
  await page.clock.fastForward(61_000)
  await expect(status).toContainText('Revision 2')
  await expect(status).not.toContainText('fallback')
  await expect(page.locator('.metric-value').first()).toContainText('1,200')
})

test('shows loading, handles both sources failing, then retries successfully', async ({ page }) => {
  let resume!: () => void
  const gate = new Promise<void>(resolve => { resume = resolve })
  await page.route(endpoint, async route => { await gate; await route.fulfill({ status: 503 }) })
  await page.route('**/data/filings.json', route => route.abort())
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Loading source filings…')
  resume()
  await expect(page.getByRole('alert')).toHaveText('The source file could not be loaded.')
  await page.unroute(endpoint)
  await page.route(endpoint, route => route.fulfill(publication(1, baseline)))
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('.sync-status')).toContainText('Up to date')
})
