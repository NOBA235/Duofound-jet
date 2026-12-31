import { channel, type Snapshot, type Live } from './transport.ts'
import { draw, tags } from './render.ts'
import { app, html, names, value } from './ui.ts'
import { count } from './game.ts'
import { validate } from './recorder.ts'
import { selectSave, sampleAt, highlight, type Save } from './replay.ts'
const wire = channel()
let snap: Snapshot | undefined,
  latest: Live | undefined,
  last = -1e5,
  start = -1e5,
  lead = false,
  key = '',
  save: Save | undefined
const canvas = document.querySelector('canvas')!
function request() {
  wire?.postMessage('hello')
}
if (wire)
  wire.onmessage = (e) => {
    const data = e.data
    if (data === 'hello') return
    last = performance.now()
    if (!data.course) {
      latest = data.live
      return
    }
    const next: Snapshot = data
    if (next.duo?.some((a) => a.source !== 'live' || !validate(a, next.course))) return
    const changed = snap?.duo?.[0].id !== next.duo?.[0].id
    if (changed && next.duo) {
      start = last
      lead = next.lead
      save = selectSave(next.course, ...next.duo)
    }
    snap = next
    key = ''
  }
request()
setInterval(() => {
  if (!snap || performance.now() - last > 3000) request()
}, 1800)
function frame(now: number) {
  const connected = now - last < 3500
  const elapsed = now - start,
    phase = elapsed % 13000
  const show = connected && snap?.duo && (elapsed < 5100 || (!latest && phase < 5100))
  const screen = show ? 'highlight' : connected && latest && snap ? 'live' : 'table'
  if (key !== screen) {
    key = screen
    canvas.hidden = screen === 'table'
    if (screen === 'table') {
      html(
        'wall',
        '<section class="wall"><div class="tag" id="connection"></div><h2>TOP DUOS</h2>' +
          (snap?.rows.length
            ? '<ol>' +
              snap.rows
                .map(
                  (p, i) =>
                    '<li><b>#' +
                    (i + 1) +
                    '</b><em>' +
                    p.first +
                    '</em> + <em>' +
                    p.second +
                    '</em><strong>' +
                    p.coverage +
                    ' / 27</strong></li>',
                )
                .join('') +
              '</ol>'
            : '<p>Two completed runs unlock the board.</p>') +
          '<p>' +
          (snap?.runs ?? 0) +
          ' RUNS</p></section>',
      )
    } else if (screen === 'live') {
      html(
        'wall',
        '<header><h2 id="liveName"></h2><strong id="wallHits"></strong></header><footer id="wallWave"></footer>',
      )
    } else {
      const [a, b] = snap!.duo!
      html(
        'wall',
        '<header>' +
          names(a, b) +
          '<strong>' +
          count(a.mask | b.mask) +
          ' / 27</strong></header><footer class="tag">' +
          (lead && elapsed < 5100 ? 'NEW LEADERS' : 'LATEST DUO') +
          '</footer>',
      )
    }
  }
  if (screen === 'table')
    value(
      'connection',
      connected && snap
        ? 'Live standings'
        : snap
          ? 'Host disconnected · last standings'
          : 'Waiting for host',
    )
  if (screen === 'live') {
    const p = latest!
    draw(snap!.course, p.tick - 1, p.angle, p.mask)
    value('liveName', p.name)
    value('wallHits', count(p.mask) + ' / 18')
    value('wallWave', 'LIVE · WAVE ' + Math.min(9, 1 + Math.floor(p.tick / 200)) + ' / 9')
  }
  if (screen === 'highlight') {
    const [a, b] = snap!.duo!
    const t = save ? highlight(save, phase * 0.75) : Math.min(1799, phase * 0.42)
    draw(snap!.course, t, sampleAt(a, t), a.mask, sampleAt(b, t), b.mask)
    if (save?.split && t === save.shot.tick) tags(a, b, t, true, snap!.course)
  }
  requestAnimationFrame(frame)
}
if (!wire) app.textContent = 'This browser does not support a spectator connection.'
else requestAnimationFrame(frame)
