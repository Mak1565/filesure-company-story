import { expect, test } from '@playwright/test'

for (const width of [360, 390, 768, 1024, 1440]) {
  test('renders the company story without overflow at ' + width + 'px', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Tarangini Packaging Private Limited' })).toBeVisible()
    await expect(page.getByText('Fictional company & data')).toBeVisible()
    await expect(page.getByText('8 of 9 financial years available')).toBeVisible()
    await expect(page.locator('.recharts-surface')).toHaveCount(2)
    await expect(page.getByText('FY 2023–24 is shown as reported', { exact: false })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(errors).toEqual([])
  })
}

test('financial table exposes the gap, signed losses and withheld comparisons', async ({ page }) => {
  await page.goto('/')
  await page.getByText('View financial table').click()
  const table = page.getByRole('table')
  await expect(table.getByRole('row', { name: /2020–21/ })).toContainText('Unavailable')
  await expect(table.getByRole('row', { name: /2019–20/ })).toContainText('INR -22.6 lakh')
  await expect(table.getByRole('row', { name: /2023–24/ })).toContainText('INR 8.91 lakh')
  await expect(table.getByRole('row', { name: /2023–24/ })).toContainText('As reported')
  await expect(table.getByRole('row', { name: /2024–25/ })).toContainText('Unavailable')
})

test('navigation and quality evidence work with keyboard controls', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('link', { name: 'Data quality' }).click()
  await expect(page.getByRole('heading', { name: 'Data quality & sources' })).toBeInViewport()
  const duplicate = page.locator('.quality-row').filter({ hasText: 'Duplicate filing' })
  await duplicate.locator('summary').first().focus()
  await page.keyboard.press('Enter')
  await expect(duplicate).toHaveAttribute('open', '')
  await duplicate.locator('.evidence-disclosure > summary').click()
  await expect(duplicate.getByText('S1081', { exact: true })).toBeVisible()
  await expect(duplicate.getByText('Raw row 7 · 29/10/2019')).toBeVisible()
  await expect(duplicate.getByText('Raw row 8 · 2019-10-29')).toBeVisible()
})

test('revised and superseded accounts remain accessible in the journey', async ({ page }) => {
  await page.goto('/#journey')
  const year = page.locator('.year-row').filter({ hasText: 'FY 2021–22' })
  await year.locator('summary').first().click()
  await year.locator('.evidence-disclosure > summary').click()
  await expect(year.getByText('S1166', { exact: true })).toBeVisible()
  await expect(year.getByText('superseded', { exact: true })).toBeVisible()
  await expect(year.getByText('S1171', { exact: true })).toBeVisible()
})

test('chart tooltip exposes reported values and review status', async ({ page }) => {
  await page.goto('/')
  const revenue = page.locator('.revenue-chart')
  await revenue.scrollIntoViewIfNeeded()
  const chartBox = await revenue.boundingBox()
  const latest = await revenue.locator('.recharts-bar-rectangle').nth(7).boundingBox()
  const flagged = await revenue.locator('.recharts-bar-rectangle').nth(6).boundingBox()
  if (!chartBox || !latest || !flagged) throw new Error('Chart geometry is unavailable.')
  await page.mouse.move(latest.x + latest.width / 2, chartBox.y + 40)
  await expect(page.locator('.chart-tooltip').first()).toContainText('FY 2024–25')
  await page.mouse.move(flagged.x + flagged.width / 2, chartBox.y + 40)
  await expect(page.locator('.chart-tooltip').first()).toContainText('needs review')
})

test('overview links open the relevant quality evidence and navigation follows the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Company profile sections' })
  await expect(page.getByText('5 resolved · 3 unresolved concerns')).toBeVisible()
  await page.getByRole('link', { name: 'Missing accounts' }).click()
  await expect(page.locator('#quality-DQ-04')).toHaveAttribute('open', '')
  await expect(nav.getByRole('link', { name: 'Data quality' })).toHaveAttribute('aria-current', 'location')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(nav.getByRole('link', { name: 'Data quality' })).toHaveAttribute('aria-current', 'location')
  for (const name of ['Overview', 'Financials', 'Journey', 'Data quality']) {
    const link = nav.getByRole('link', { name })
    await link.click()
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'location')
    const target = await link.getAttribute('href')
    if (!target) throw new Error('Navigation target is missing.')
    await expect.poll(async () => page.locator(target).evaluate(element =>
      element.getBoundingClientRect().top >= (document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0)
    )).toBe(true)
  }
})

test('direct links open and position quality findings below the sticky header', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#quality-DQ-07')
  const finding = page.locator('#quality-DQ-07')
  await expect(finding).toHaveAttribute('open', '')
  await expect(finding).toBeInViewport()
  await expect.poll(async () => finding.evaluate(element =>
    element.getBoundingClientRect().top >= (document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0)
  )).toBe(true)
})

test('magnitude evidence includes the flagged filing and neighboring accounts', async ({ page }) => {
  await page.goto('/#quality-DQ-07')
  const finding = page.locator('#quality-DQ-07')
  await finding.locator('.evidence-disclosure > summary').click()
  await expect(finding.getByText('S1239', { exact: true })).toBeVisible()
  await expect(finding.getByText('Flagged observation')).toBeVisible()
  await expect(finding.getByText('S1204', { exact: true })).toBeVisible()
  await expect(finding.getByText('S1266', { exact: true })).toBeVisible()
  await expect(finding.getByText('Comparison context', { exact: true })).toHaveCount(2)
})

test('charts label missing accounts and flagged amounts without changing their scale', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await expect(page.getByText('No accounts', { exact: true })).toHaveCount(2)
  await expect(page.getByText('FY 2023–24 · Revenue INR 8.91 lakh · Profit INR 0.77 lakh')).toBeVisible()
  await expect(page.locator('.recharts-surface').first()).toHaveAttribute('aria-label', 'Revenue by financial year')
})

test('chart keyboard navigation announces missing and flagged periods', async ({ page }) => {
  await page.goto('/')
  await page.locator('.revenue-chart .recharts-surface').focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
  await expect(page.locator('.chart-tooltip')).toContainText('No accounts · no value plotted')
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
  await expect(page.locator('.chart-tooltip')).toContainText('INR 8.91 lakh')
  await expect(page.locator('.chart-tooltip')).toContainText('needs review')
})

test('shows an error when the source cannot be loaded', async ({ page }) => {
  await page.route('**/data/filings.json', route => route.fulfill({ status: 503 }))
  await page.goto('/')
  await expect(page.getByRole('alert')).toHaveText('The source file could not be loaded.')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('shows a meaningful empty state for an empty source', async ({ page }) => {
  await page.route('**/data/filings.json', route => route.fulfill({ json: { company: 'Example', filings: [] } }))
  await page.goto('/')
  await expect(page.getByText('No financial accounts are available to chart.')).toBeVisible()
  await expect(page.getByText('No corporate filings are available.')).toBeVisible()
})

test('keeps valid records visible alongside invalid and long input', async ({ page }) => {
  const name = 'Long company name '.repeat(100)
  await page.route('**/data/filings.json', route => route.fulfill({ json: {
    company: name, filings: [
      { id: 'A', form: 'Accounts', filed: '2021-10-01', financial_year: '2020-21', unit: 'lakhs', revenue: 10, profit: -2 },
      { id: 'B', form: 'Accounts', filed: '2022-10-01', financial_year: '2021-22', unit: 'lakhs', revenue: 'bad', profit: 1 },
    ],
  } }))
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: name.trim() })).toBeVisible()
  await expect(page.getByText('Invalid filing', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('progressively reveals large filing lists', async ({ page }) => {
  const filings = Array.from({ length: 25 }, (_, index) => ({
    id: 'D' + index, form: 'Director joined', filed: '2020-01-01', financial_year: null, name: 'Person ' + index,
  }))
  await page.route('**/data/filings.json', route => route.fulfill({ json: { company: 'Example', filings } }))
  await page.goto('/')
  await expect(page.locator('.event')).toHaveCount(10)
  await page.getByRole('button', { name: 'Show more filings' }).click()
  await expect(page.locator('.event')).toHaveCount(20)
  await page.getByRole('button', { name: 'Show more filings' }).click()
  await expect(page.locator('.event')).toHaveCount(25)
})
