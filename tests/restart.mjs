import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const server=await preview({preview:{host:'127.0.0.1',port:4203}})
const origin=server.resolvedUrls.local[0]
const old=resolve('.cache/release-1.0')
const upgrade=existsSync(old+'/index.html')
let browser
async function launch(before=false) {
  browser=await chromium.launchPersistentContext(resolve('.cache/restart-test'),{
    channel:'msedge',headless:true,viewport:{width:1190,height:810}
  })
  const page=browser.pages()[0]
  page.setDefaultTimeout(5000)
  if (before) {
    // Only touch the origin owned by this test, in its dedicated temporary profile.
    await page.goto(origin+'mark.svg')
    await page.evaluate(()=>localStorage.clear())
    if (upgrade) {
      await page.route(origin+'index.html',r=>r.fulfill({path:old+'/index.html'}))
      await page.route(origin+'assets/*',r=>r.fulfill({path:old+new URL(r.request().url()).pathname}))
    }
  }
  await page.goto(origin+'index.html')
  await page.waitForSelector('.home')
  return page
}
const snapshot=p=>p.evaluate(()=>[localStorage.getItem('seiyuu-study-v1'),localStorage.getItem('seiyuu-session-v1')])
try {
  let page=await launch(true)
  await page.click('.begin')
  await page.click('.skip')
  await page.click('.feedback .primary')
  await page.waitForSelector('.skip')
  const before=await snapshot(page)
  assert.equal(JSON.parse(before[1]).index,1)
  await browser.close()
  page=await launch()
  await page.click('.resumePrompt .primary')
  await page.waitForSelector('.skip')
  assert.deepEqual(await snapshot(page),before)
  await page.click('.option')
  await page.waitForSelector('.feedback')
  const onFeedback=await snapshot(page)
  await browser.close()
  page=await launch()
  await page.click('.resumePrompt .primary')
  await page.waitForSelector('.feedback')
  await page.click('.option')
  await page.waitForSelector('.profile')
  await page.keyboard.press('Escape')
  assert.deepEqual(await snapshot(page),onFeedback)
  await page.click('.feedback .primary')
  assert.equal(JSON.parse((await snapshot(page))[1]).index,2)
  const total=JSON.parse(before[1]).cards.length
  for(let i=2;i<total;i++){
    await page.click('.skip')
    if (i+1<total) await page.click('.feedback .primary')
  }
  await page.waitForSelector('.feedback')
  const finished=await snapshot(page)
  await browser.close()
  page=await launch()
  assert.equal(await page.locator('.resumePrompt .primary').innerText(),'查看结果')
  await page.click('.resumePrompt .primary')
  await page.waitForSelector('.result')
  assert.deepEqual(await snapshot(page),[finished[0],null])
  await page.reload()
  await page.waitForSelector('.home')
  assert.equal(await page.locator('.resumePrompt,.resumeLine').count(),0)
  console.log('OK: '+(upgrade?'1.0 → 1.1 upgrade, ':'')+'three full restarts, unchanged answers/order, no repeat scoring, completed round cleared.')
} finally {
  await browser?.close()
  await server.close()
}
