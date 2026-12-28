import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch()
const failures = []
await mkdir('.visual-check', { recursive: true })
try {
  for (const width of [360, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 })
    page.on('pageerror', error => failures.push(width + ' page error · ' + error.message))
    page.on('console', message => {
      if (message.type() === 'error') failures.push(width + ' console error · ' + message.text())
    })
    await page.goto(process.argv[2] ?? 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Tarangini Packaging Private Limited' }).waitFor()
    await page.evaluate(() => document.fonts.ready)
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth, page: document.documentElement.scrollWidth,
      charts: document.querySelectorAll('.recharts-surface').length,
    }))
    if (dimensions.page > width) failures.push(width + ' horizontal overflow · ' + dimensions.page)
    if (dimensions.charts !== 2) failures.push(width + ' chart count · ' + dimensions.charts)
    console.log(JSON.stringify(dimensions))
    if ([390, 768, 1440].includes(width)) {
      await page.screenshot({ path: '.visual-check/overview-' + width + '.png' })
    }
    if (width === 390) {
      await page.locator('#performance').screenshot({ path: '.visual-check/financials-390.png' })
    }
    if (width === 1440) {
      await page.locator('#performance').screenshot({ path: '.visual-check/financials-1440.png' })
      await page.locator('#journey').screenshot({ path: '.visual-check/journey-1440.png' })
      await page.locator('#quality').screenshot({ path: '.visual-check/quality-1440.png' })
    }
    await page.close()
  }
} finally {
  await browser.close()
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
}
