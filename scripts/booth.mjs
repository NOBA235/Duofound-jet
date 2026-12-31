import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { rad } from '../src/course.ts'
mkdirSync('.artifacts', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4321, strictPort: true } })
const url = 'http://127.0.0.1:4321/'
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const errors = []
  context.on('page', (p) =>
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    }),
  )
  const p = await context.newPage()
  p.setDefaultTimeout(6000)
  const click = (id) => p.locator('#' + id).dispatchEvent('click')
  const snap = (name, page = p) =>
    page.screenshot({ path: '.artifacts/' + name + '.png', animations: 'disabled' })
  const state = (screen) =>
    p.locator('body[data-screen="' + screen + '"]').waitFor({ state: 'attached' })
  await p.goto(url)
  await p.getByText('Offline ready', { exact: true }).waitFor()
  console.log('Chrome', browser.version(), 'verified precache')
  await context.setOffline(true)
  await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await p.clock.pauseAt(new Date('2026-01-01T00:00:03Z'))
  await p.reload()
  await state('home')
  const advance = async (ms, step = 250) => {
    for (let t = 0; t < ms; t += step) await p.clock.fastForward(Math.min(step, ms - t))
  }
  await advance(1100)
  await snap('attract')
  await click('mute')
  await click('settings')
  const [wall] = await Promise.all([context.waitForEvent('page'), click('wall')])
  await wall.waitForLoadState()
  await click('close')
  await advance(900, 100)
  console.log(await wall.locator('body').innerText())
  await wall.getByText('Live standings').waitFor({ timeout: 5000 })
  console.log('Offline wall connected')
  const manifest = await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('duo-found')
        req.onerror = reject
        req.onsuccess = () => {
          const read = req.result.transaction('state').objectStore('state')
          const id = read.get('active')
          id.onsuccess = () => {
            const item = read.get(id.result)
            item.onsuccess = () => {
              resolve(item.result.course)
              req.result.close()
            }
          }
        }
      }),
  )
  async function run(side, guest = false) {
    if (!guest) await click('play')
    await state('ready')
    await p.keyboard.press('Space')
    await state('play')
    for (let i = 0; i < 120; i++) {
      const target = manifest.shots.find((s) => s.tick >= 15 * i && (!side || s.id % 3 !== 1))
      if (target)
        await p.mouse.move(
          683 + 295 * Math.cos(rad(target.angle)),
          392 + 295 * Math.sin(rad(target.angle)),
        )
      await advance(250)
      if (i === 8 && !side && !guest) await snap('play')
    }
    if (guest) {
      await state('pinned')
      await click('next')
      return
    }
    await state('solo')
    await advance(8500, 200)
    await state('result')
    console.log('Round', side + 1, await p.locator('article').innerText())
    assert.match(await p.locator('article').innerText(), side ? /BOOTH DUO/ : /HOUSE PARTNER/)
    if (side) {
      assert.match(await p.locator('.big').innerText(), /27\s*\/ 27/)
      await advance(5200)
      await snap('wall-highlight', wall)
      await click('full')
      await advance(15500, 500)
      await state('full')
      await click('skip')
    }
    await click('next')
  }
  await run(0)
  await run(1)
  await p.reload()
  await state('home')
  await click('board')
  assert.match(await p.locator('dialog').innerText(), /2 RUNS/)
  console.log('Reload retained both booth runs')
  await click('close')
  await click('play')
  await advance(1600)
  await state('play')
  await p.keyboard.down('d')
  await advance(1400)
  await p.keyboard.up('d')
  await advance(11000)
  await state('halt')
  await advance(4200)
  await state('home')
  await advance(1300)
  await wall.getByText('TOP DUOS').waitFor({ timeout: 9000 })
  await snap('wall', wall)
  await click('settings')
  await click('pin')
  await click('consent')
  await run(0, true)
  await click('board')
  assert.match(await p.locator('dialog').innerText(), /2 RUNS/)
  await click('close')
  await click('settings')
  await click('fresh')
  await click('confirm')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  await click('board')
  assert.match(await p.locator('dialog').innerText(), /0 RUNS/)
  assert.deepEqual(errors, [])
  console.log('Idle interruption, guest exclusion and fresh board passed')
} finally {
  await browser?.close()
  await server.close()
}
