import { chromium, firefox, webkit } from '@playwright/test'

const url = process.argv[2] ?? 'http://127.0.0.1:4180/'
let failures = 0
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
      await page.goto(url)
      await page.getByRole('heading', { name: 'Tarangini Packaging Private Limited' }).waitFor()
      await page.locator('.recharts-surface').last().waitFor()
      const nav = page.getByRole('navigation', { name: 'Company profile sections' })
      for (const name of ['Financials', 'Journey', 'Data quality', 'Overview']) {
        const link = nav.getByRole('link', { name })
        await link.click()
        await page.waitForFunction(label => document.querySelector('nav a[aria-current="location"]')?.textContent === label, name)
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
      console.log(engine.name(), width, JSON.stringify({ overflow, errors }))
      if (overflow || errors.length) failures++
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
if (failures) process.exitCode = 1
