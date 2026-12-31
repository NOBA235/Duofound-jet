import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
mkdirSync('.artifacts', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4322, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  for (const [width, height] of [
    [390, 844],
    [1920, 1080],
    [1366, 768],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 })
    p.on('pageerror', console.error)
    const click = (id) => p.locator('#' + id).dispatchEvent('click')
    const snap = (name) =>
      p.screenshot({ path: '.artifacts/' + width + '-' + name + '.png', animations: 'disabled' })
    await p.goto('http://127.0.0.1:4322')
    await p.locator('#play').waitFor()
    if (width === 1366) {
      const measured = await p.evaluate(
        () =>
          new Promise((resolve) => {
            let count = 0,
              start = performance.now()
            function frame(t) {
              count++
              if (t - start < 3000) requestAnimationFrame(frame)
              else resolve({ count, ms: t - start })
            }
            requestAnimationFrame(frame)
          }),
      )
      console.log('Attract headless Chrome', browser.version(), measured)
    }
    await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await p.clock.pauseAt(new Date('2026-01-01T00:00:03Z'))
    await snap('home')
    await click('sample')
    const step = (ms) => p.clock.fastForward(ms)
    for (const delay of [850, 1050, 1250, 600, 1450]) await step(delay)
    await snap('replay')
    await step(1050)
    await step(800)
    await snap('freeze')
    await step(1250)
    await step(100)
    await snap('result')
    assert.match(await p.locator('.big').innerText(), /27\s*\/ 27/)
    await click('leader')
    assert.match(await p.locator('.big').innerText(), /21\s*\/ 27/)
    await click('best')
    await click('next')
    await click('board')
    assert.match(await p.locator('dialog').innerText(), /0 RUNS/)
    await click('close')
    await click('play')
    await step(1300)
    await step(500)
    await step(300)
    await snap('play')
    await p.keyboard.press('Escape')
    await step(4500)
    console.log('Checked', width, height)
    await p.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
