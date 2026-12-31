import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
const server = await preview({ preview: { host: '127.0.0.1', port: 4323, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:00:03Z'))
  await page.goto('http://127.0.0.1:4323')
  const click = (id) => page.locator('#' + id).dispatchEvent('click')
  const tick = (ms) => page.clock.fastForward(ms)
  const screen = async (expected) =>
    assert.equal(await page.locator('body').getAttribute('data-screen'), expected)
  await click('mute')
  for (let i = 0; i < 100; i++) {
    if (i % 2) {
      await click('sample')
      await click('skip')
    } else {
      await click('play')
      await tick(1250)
      await tick(200)
      await screen('play')
      assert.equal(await page.locator('#hits').innerText(), '0')
      await page.keyboard.down('d')
      await tick(800)
      await screen('halt')
      await page.keyboard.up('d')
      await tick(4100)
    }
    await screen('home')
  }
  await tick(15500)
  await screen('home')
  await click('board')
  assert.match(await page.locator('dialog').innerText(), /0 RUNS/)
  assert.doesNotMatch(await page.locator('#status').innerText(), /session only/i)
  assert.deepEqual(errors, [])
  console.log(
    '100 resets, 50 abandoned plays, 50 sample exits, no stale transitions or leaked runs',
  )
  await page.close()
  const blocked = await browser.newPage()
  await blocked.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw Error('storage unavailable')
      },
    }),
  )
  await blocked.goto('http://127.0.0.1:4323')
  await blocked.getByText(/Session only/).waitFor({ timeout: 5000 })
  console.log('Unavailable IndexedDB displayed session-only warning')
} finally {
  await browser?.close()
  await server.close()
}
