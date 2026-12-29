import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { baselineHash, entityTag } from '../../src/data/publication'
import { serveAssistant } from '../../server/assistant/handler'

const source = readFileSync('filings.json','utf8')
const meta = { revision:3, digest:baselineHash, publishedAt:'2026-12-28T18:00:00.000Z' }
const button = (page: Page) => page.getByRole('button', { name:'Ask filings' })
const panel = (page: Page) => page.getByRole('dialog', { name:'Financial assistant' })
const endpoint = '**/api/assistant'

async function published(page: Page) {
  let snapshot = meta
  await page.route('**/api/filings', route => route.fulfill({
    contentType:'application/json', body:source, headers:{
      etag: entityTag(snapshot), 'x-filings-revision':String(snapshot.revision),
      'x-filings-published-at':snapshot.publishedAt, 'x-filings-sha256':snapshot.digest,
    },
  }))
  return async () => {
    snapshot = { ...snapshot, revision:snapshot.revision+1 }
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
  }
}

async function mockAgent(page: Page, hosted=false) {
  await page.route(endpoint, async route => {
    const request = route.request()
    let turn = 0
    const response = await serveAssistant(new Request(request.url(), {
      method:request.method(), headers:{ 'Content-Type':'application/json','x-vercel-ip-country':'IN' }, body:request.postData(),
    }), {
      hosted,
      read:async () => ({ ...meta, source }),
      reserve:async () => true,
      provider:async () => {
        const first = turn++ === 0
        return { choices:[{finish_reason:'tool_calls', message:{tool_calls:[{
          id:'call_' + turn, type:'function',
          function:{ name:first?'quality':'explain', arguments:JSON.stringify(first?{code:'DQ-07'}:{order:[0]}) },
        }]}}] }
      },
    })
    await route.fulfill({ status:response.status, contentType:'application/json', body:await response.text() })
  })
}

test('static fallback pauses questions without sending anything and restores keyboard focus', async ({page}) => {
  let requests = 0
  page.on('request', req => { if (req.url().endsWith('/api/assistant')) requests++ })
  await page.goto('/')
  await button(page).focus()
  await page.keyboard.press('Enter')
  await expect(panel(page)).toContainText('Static fallback')
  await expect(panel(page).getByRole('textbox')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(button(page)).toBeFocused()
  expect(requests).toBe(0)
})

test('disabled server is honest and does not solicit a question', async ({page}) => {
  await published(page)
  await page.goto('/')
  await button(page).click()
  await expect(panel(page)).toContainText('AI answers are turned off')
  await expect(panel(page).getByRole('textbox')).toHaveCount(0)
})

test('question size and visible history are bounded', async ({page}) => {
  await published(page)
  await mockAgent(page)
  await page.goto('/')
  await button(page).click()
  const box = panel(page).getByRole('textbox')
  await expect(box).toHaveAttribute('maxlength','400')
  for (let i=1; i<=6; i++) {
    await box.fill('What is unusual about the chart?')
    await box.press('Enter')
    await expect(panel(page).locator('.assistant-fact')).toHaveCount(i)
  }
  await expect(box).toHaveCount(0)
  await panel(page).getByRole('button',{name:'Start a new chat'}).click()
  await expect(box).toBeEnabled()
  await expect(panel(page).locator('.assistant-fact')).toHaveCount(0)
})

for (const width of [360, 1440]) {
  test('accessible grounded question and citations at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:800})
    const refresh = await published(page)
    await mockAgent(page)
    await page.goto('/')
    await button(page).click()
    const dialog = panel(page)
    await expect(dialog.getByRole('button',{name:'Close assistant'})).toBeFocused()
    await dialog.getByRole('button',{name:/chart values/}).click()
    await expect(dialog).toContainText('INR 8.91 lakh')
    await expect(dialog).toContainText('needs review')
    await dialog.locator('summary').click()
    await expect(dialog.getByText(/row 18/)).toBeVisible()
    await expect(dialog.locator('details')).toContainText('S1239')
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
    if (width===1440) {
      const chart=await page.locator('.revenue-chart').boundingBox()
      const dock=await dialog.boundingBox()
      expect(chart!.x+chart!.width).toBeLessThan(dock!.x)
    }
    const axe=await new AxeBuilder({page}).include('.assistant').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect(axe.violations).toEqual([])
    await refresh()
    await expect(dialog).toContainText('Published revision 4')
    await expect(dialog).not.toContainText('INR 8.91 lakh')
    await dialog.getByRole('button',{name:'Close assistant'}).click()
    await expect(button(page)).toBeFocused()
  })
}

test('pending, unsupported, rate limit, provider outage and mismatched snapshot are handled without leaking details',async ({page})=>{
  await published(page)
  let release!:()=>void
  const gate = new Promise<void>(resolve=>{ release=resolve })
  const codes=[422,429,503,200]
  await page.route(endpoint,async route=>{
    if(route.request().method()==='GET') return route.fulfill({json:{enabled:true}})
    await gate
    const status=codes.shift()!
    return route.fulfill({status, json:status===200?
      {snapshot:{...meta,revision:4},facts:[{text:'wrong revision',citations:[
        { id:'S1266', status:'primary', filed:'2025-10-30', rows:[19] },
      ]}]}:{error:'private error'}})
  })
  await page.goto('/')
  await button(page).click()
  const box=panel(page).getByRole('textbox')
  await box.fill('What is the margin?')
  await box.press('Enter')
  await expect(box).toBeDisabled()
  await expect(panel(page)).toContainText('Checking the filings')
  release()
  await expect(panel(page).getByRole('log')).toContainText('do not provide enough information')
  await expect(panel(page).getByRole('alert')).toHaveCount(0)
  await box.fill('What is the margin?')
  await box.press('Enter')
  for(const message of ['usage limit','temporarily unavailable','publication changed']) {
    await expect(panel(page).getByRole('alert')).toContainText(message)
    await expect(panel(page)).not.toContainText(/wrong revision|private error/)
    if(codes.length) await box.press('Enter')
  }
  await expect(box).toBeDisabled()
})

test('a new revision cancels a pending question and discards late output', async ({page})=>{
  const refresh=await published(page)
  let release!:()=>void
  const gate = new Promise<void>(resolve=>{ release=resolve })
  await page.route(endpoint,async route=>{
    if(route.request().method()==='GET') return route.fulfill({json:{enabled:true}})
    await gate
    await route.fulfill({json:{ snapshot:meta, facts:[{text:'Old answer',citations:[]}] }})
  })
  await page.goto('/')
  await button(page).click()
  await panel(page).getByRole('button',{name:/chart values/}).click()
  await expect(panel(page)).toContainText('Checking the filings')
  await refresh()
  await expect(panel(page)).toContainText('Published revision 4')
  release()
  await expect(panel(page).getByRole('textbox')).toBeEnabled()
  await expect(panel(page)).not.toContainText('Old answer')
})

for(const width of [360,1440]) {
  test('professional access and conversational messages at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:740})
    await published(page)
    await mockAgent(page,true)
    await page.goto('/')
    await button(page).click()
    const dialog=panel(page)
    await expect(dialog).toContainText('Professional access')
    await expect(dialog.getByRole('textbox')).toHaveCount(0)
    const axe=await new AxeBuilder({page}).include('.assistant').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    expect(axe.violations.map(v=>v.id)).toEqual([])
    await dialog.getByLabel('Age group').selectOption('adult')
    await dialog.getByLabel('Purpose').selectOption('assessment')
    await dialog.getByRole('checkbox').check()
    await dialog.getByRole('button',{name:'Continue to questions'}).click()
    const log=dialog.getByRole('log')
    for(const [q,a] of [['Hi!','Hello!'],['What is the weather?','specializing in company filings'],['How many employees work here?','do not provide enough information'],['Why are some chart values flagged?','8.91 lakh']] as const){
      await dialog.getByRole('textbox').fill(q)
      await dialog.getByRole('textbox').press('Enter')
      await expect(log).toContainText(a)
      await expect(log).toContainText(q)
      await expect(dialog.getByRole('alert')).toHaveCount(0)
    }
    await expect(log.locator('details')).toHaveCount(1)
    await expect(log.locator('.assistant-question')).toHaveCount(4)
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  })
}
test('blocked location leaves dashboard and source evidence accessible',async({page})=>{
  await published(page)
  let requests=0
  await page.route(endpoint,route=>{
    requests++
    return route.fulfill({status:403,json:{error:'region'}})
  })
  await page.goto('/')
  await button(page).click()
  await expect(panel(page)).toContainText('unavailable for this location')
  expect(requests).toBe(1)
  await expect(panel(page).getByRole('textbox')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('link',{name:'View source JSON'})).toBeVisible()
})

test('recovers from a dropped availability check without replaying questions',async({page})=>{
  await published(page)
  const methods:string[]=[]
  await page.route(endpoint,route=>{
    methods.push(route.request().method())
    if(methods.length===2) return route.fulfill({json:{enabled:true}})
    return route.abort()
  })
  await page.goto('/')
  await button(page).click()
  await panel(page).getByRole('button',{name:/chart values/}).click()
  await expect(panel(page).getByRole('alert')).toContainText('temporarily unavailable')
  await expect(panel(page).getByRole('log')).toContainText('Why are some chart values flagged?')
  expect(methods).toEqual(['GET','GET','POST'])
})
