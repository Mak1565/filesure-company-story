import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('company profile has no automatically detected WCAG A or AA violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.recharts-surface')).toHaveCount(2)
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(results.violations).toEqual([])
})

test('expanded quality evidence remains accessible on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/#quality')
  const issue = page.locator('.quality-row').filter({ hasText: 'Unusual reported magnitude' })
  await issue.locator('summary').first().click()
  await issue.locator('.evidence-disclosure > summary').click()
  await expect(issue.getByText('S1239', { exact: true })).toBeVisible()
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(results.violations).toEqual([])
})
