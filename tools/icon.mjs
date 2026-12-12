import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const sizes = [16,24,32,48,64,128,256]
  const header = Buffer.alloc(6 + 16*sizes.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(sizes.length, 4)
  let offset = header.length
  const parts = [header]
  for (const [i,size] of sizes.entries()) {
    await page.setViewportSize({width:size, height:size})
    await page.setContent('<style>body{margin:0}</style>' + readFileSync('public/mark.svg','utf8'))
    const png = await page.screenshot({omitBackground:true})
    const k = 6+i*16
    header[k] = header[k+1] = size % 256
    header.writeUInt16LE(1,k+4)
    header.writeUInt16LE(32,k+6)
    header.writeUInt32LE(png.length,k+8)
    header.writeUInt32LE(offset,k+12)
    parts.push(png)
    offset += png.length
  }
  writeFileSync('desktop/icon.ico',Buffer.concat(parts))
} finally { await browser.close() }
