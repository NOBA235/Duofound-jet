import { Broadcast } from './transport.ts'
import { Vault, fresh } from './storage.ts'
import { TICKS, callSign, wrap } from './course.ts'
import { Session, count } from './game.ts'
import { controls } from './input.ts'
import { sound, enable, silence, toggle, muted } from './sound.ts'
import { draw, attract, tags, effects, low } from './render.ts'
import { bot, record, samples, type Run } from './recorder.ts'
import { match } from './match.ts'
import { selectSave, highlight, sampleAt, through, type Save } from './replay.ts'
import { rankings, btn, html, homeUI, hud, mark, names, result, value } from './ui.ts'

const vault = new Vault(),
  cast = new Broadcast()
let board = vault.board,
  c = board.course,
  guestMode = false,
  guest: Run | undefined
let loaded = false
let lock = false
let offline = ''
function status() {
  value('status', vault.warning || offline)
}
async function prepare() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register('/sw.js')
    const reg = await navigator.serviceWorker.ready
    const check = new MessageChannel()
    check.port1.onmessage = (e) => {
      offline = e.data ? 'Offline ready' : 'Offline cache incomplete'
      status()
      check.port1.close()
    }
    reg.active?.postMessage('verify', [check.port2])
  } catch {
    offline = 'Offline cache unavailable'
    status()
  }
}
let state = 'home',
  since = 0,
  session: Session | undefined,
  player = '',
  idle = 0
let a: Run,
  b: Run,
  best: Run,
  leader: Run,
  save: Save | undefined,
  compared = 0
let sample = false,
  mode = 'best'
const clear = controls(
  () => session,
  action,
  () => {
    if (session) interrupt()
    else home()
  },
)
function enter(s: string) {
  state = s
  since = performance.now()
}
function home() {
  if (lock || !loaded) return
  guestMode = false
  silence()
  player = ''
  save = undefined
  status()
  session = undefined
  sample = false
  mode = 'best'
  clear()
  enter('home')
  homeUI()
}
function start() {
  if (lock || !loaded) return
  enable()
  sound('ready')
  clear()
  sample = false
  mode = 'best'
  session = new Session(c, performance.now())
  player = guestMode ? 'GUEST' : callSign(board.runs.size + 1)
  enter('ready')
  html(state, '<h2>READY</h2>' + player + ' · Tap or press Space to skip')
}
function play() {
  const s = session!
  s.start = s.last = s.active = performance.now()
  enter('play')
  hud()
}
function interrupt() {
  guestMode = false
  silence()
  session = undefined
  clear()
  enter('halt')
  html(
    state,
    '<h2>RUN INTERRUPTED</h2>Incomplete run discarded.' + btn('play', 'RESTART', 'primary'),
  )
}
function action() {
  if (state === 'home' || state === 'halt') start()
  else if (state === 'ready') play()
  else if (state === 'result') home()
}
function demo() {
  enable()
  sample = true
  const pool = samples(c)
  a = pool[0]
  const m = match(a, pool)
  begin(
    pool.find((x) => x.id === m.best!.b)!,
    m.leader as Run,
    m.n,
  )
}
async function finish() {
  a = record(session!.game, crypto.randomUUID(), player, guestMode ? 'guest' : 'live', Date.now())
  session = undefined
  clear()
  lock = true
  enter('saving')
  const { trace, ...meta } = a
  try {
    if (guestMode) {
      board.guest = meta
      guest = a
      await vault.write(a)
      enter('pinned')
      html(
        state,
        '<h2>GUEST PINNED</h2>Visitors can now compare against this run.' + btn('next', 'DONE'),
      )
      return
    }
    const oldLead = board.top[0]?.key
    const m = board.add(meta)!
    if (m.best) vault.latest = [a.id, m.best.b]
    await vault.write(a)
    if (m.best) {
      const partner = await vault.load(board.runs.get(m.best.b)!)
      cast.update(board, [a, partner], !!oldLead && oldLead !== board.top[0].key)
      begin(partner, m.best.b === m.leader!.id ? partner : await vault.load(m.leader!), m.n)
    } else {
      cast.update(board)
      const pool = [
        bot(c, [5, 3, 5, 2, 3, 5, 3, 4, 5], 'SOL', 'house', 'sol', 2850),
        bot(c, [3, 5, 3, 5, 4, 3, 5, 3, 2], 'ASH', 'house', 'ash', 3300),
      ]
      const h = match(a, pool)
      begin(
        pool.find((x) => x.id === h.best!.b)!,
        h.leader as Run,
        h.n,
      )
    }
  } catch {
    enter('pinned')
    html(
      state,
      '<h2>REPLAY UNAVAILABLE</h2>Recording could not be verified.' + btn('next', 'NEXT PLAYER'),
    )
  } finally {
    lock = false
    status()
  }
}
function badge() {
  return sample
    ? 'SAMPLE'
    : b.source === 'house'
      ? 'HOUSE PARTNER'
      : b.source === 'guest'
        ? 'GUEST'
        : 'BOOTH DUO'
}
function banner() {
  return (
    '<header><div class="tag">' +
    badge() +
    '</div>' +
    btn('skip', sample ? 'EXIT SAMPLE' : 'SKIP') +
    '</header>'
  )
}
function begin(partner: Run, strong: Run, n: number) {
  best = b = partner
  leader = strong
  compared = n
  save = selectSave(c, a, b)
  enter('solo')
  html(state, banner() + '<h2>' + count(a.mask) + ' / 18 SOLO</h2>')
}
function showResult() {
  enter('result')
  idle = since
  html(
    state,
    (sample ? '<header>' + btn('skip', 'EXIT SAMPLE') + '</header>' : '') +
      result(
        a,
        b,
        badge() + (mode === 'leader' ? ' · SOLO LEADER' : ''),
        leader.id !== best.id ? 'yes' : '',
        !sample && !!guest && mode !== 'guest',
        mode !== 'best',
      ),
  )
}
function full() {
  enter('full')
  html(
    state,
    '<header>' +
      names(a, b) +
      btn('skip', 'SKIP') +
      '</header><footer>' +
      badge() +
      ' · FULL REPLAY <span id="score"></span></footer>',
  )
}
const dialog = document.querySelector('dialog')!
dialog.addEventListener('close', () => panel.replaceChildren())
const panel = document.getElementById('panel')!
function settings() {
  panel.innerHTML =
    '<h2>SETTINGS</h2>Move the pointer, drag or rotate with A / D or the arrow keys. Press Esc to leave a run.' +
    btn('effects', 'Lower effects · ' + (low ? 'On' : 'Off')) +
    '<h3>Host controls</h3>' +
    btn('wall', 'Open spectator wall') +
    btn('preview', 'Preview wall') +
    btn('pin', 'Record guest challenge') +
    btn('export', 'Export summary') +
    btn('fresh', 'Start fresh board') +
    '<small>' +
    (vault.warning || 'Stored on this device') +
    ' · ' +
    board.runs.size +
    ' runs</small>'
}
document.addEventListener('click', async (e) => {
  if (lock || !loaded) return
  const id = (e.target as Element).closest('button')?.id
  if (id === 'play') start()
  if (id === 'mute') {
    toggle()
    const mute = document.getElementById('mute')!
    mute.classList.toggle('muted', muted)
    mute.setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound')
    mute.blur()
  }
  if (id === 'expand') {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.()
  }
  if (id === 'board' || id === 'settings') {
    if (id === 'board') panel.innerHTML = rankings(board)
    else settings()
    dialog.showModal()
  }
  if (id === 'close') dialog.close()
  if (id === 'wall') window.open('?screen=wall', 'duo-wall')
  if (id === 'preview')
    panel.innerHTML = '<iframe title="Spectator preview" src="?screen=wall"></iframe>'
  if (id === 'export') {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(vault.summary(), null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'duo-summary.json'
    link.click()
    URL.revokeObjectURL(url)
  }
  if (id === 'pin')
    panel.innerHTML =
      '<h2>GUEST RUN</h2>With guest consent, record and pin the next complete run for comparison. It replaces the pinned guest and stays out of rankings.' +
      btn('consent', 'Consent confirmed · Start')
  if (id === 'consent') {
    dialog.close()
    guestMode = true
    start()
  }
  if (id === 'fresh')
    panel.innerHTML =
      '<h2>NEW CHALLENGE?</h2>Start a separate course and empty board. The current event remains archived on this device if storage is available.' +
      btn('confirm', 'Confirm fresh board')
  if (id === 'confirm') {
    lock = true
    board = vault.board = fresh()
    c = board.course
    guest = undefined
    vault.latest = undefined
    await vault.write()
    cast.update(board)
    lock = false
    dialog.close()
    home()
  }
  if (id === 'effects') {
    effects(!low)
    settings()
  }
  if (id === 'sample') demo()
  if (id === 'next') home()
  if (id === 'full') full()
  if (id === 'skip') {
    if (state === 'full' || !sample) showResult()
    else home()
  }
  if (id === 'leader' || id === 'best' || id === 'guest') {
    mode = id
    b = id === 'best' ? best : id === 'leader' ? leader : guest!
    showResult()
  }
})
for (const ev of ['pointerdown', 'keydown', 'pointermove'])
  addEventListener(ev, () => (idle = performance.now()))
function replay(t: number) {
  draw(c, t, sampleAt(a, t), a.mask, sampleAt(b, t), b.mask)
  if (state === 'freeze' && save?.split) tags(a, b, t, true, c)
  else if (state === 'save') tags(a, b, t, false, c)
}
function reveal(ms: number) {
  if (state === 'solo') {
    draw(c, TICKS - 1, a.trace[TICKS - 1], a.mask)
    if (ms >= 800) {
      enter('scan')
      html(
        state,
        banner() +
          '<h2>FINDING YOUR DUO</h2>Comparing ' +
          compared +
          ' ' +
          (sample ? 'sample ' : b.source === 'house' ? 'house ' : '') +
          (compared === 1 ? 'run' : 'runs'),
      )
    }
  } else if (state === 'scan') {
    draw(c, TICKS - 1, wrap(ms * 65.536), a.mask)
    if (ms >= 1000) {
      sound('duo')
      sound('hit', 0.08)
      enter('found')
      html(
        state,
        banner() +
          mark +
          names(a, b) +
          (b.time
            ? 'Recorded ' +
              new Date(b.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : ''),
      )
    }
  } else if (state === 'found') {
    replay(0)
    if (ms >= 1200) {
      if (!save) return showResult()
      sound('rewind')
      enter('rewind')
      html(state, banner() + '<h2>◀◀ WAVE ' + (1 + Math.floor(save.shot.id / 3)) + '</h2>')
    }
  } else if (state === 'rewind') {
    replay(TICKS - 1 - (TICKS - 1 - save!.start) * Math.min(1, ms / 550))
    if (ms >= 550) {
      enter('save')
      html(state, banner() + '<footer>' + names(a, b) + '</footer>')
    }
  } else if (state === 'save') {
    const t = highlight(save!, ms)
    replay(t)
    if (t === save!.shot.tick) {
      sound('hit')
      if (save!.split) sound('duo', 0.07)
      enter('freeze')
      html(
        state,
        banner() +
          '<h2>' +
          (save!.split
            ? 'DOUBLE SAVE'
            : (a.mask & (1 << save!.shot.id) ? a : b).name + ' SAVED IT') +
          '</h2><footer>' +
          names(a, b) +
          '</footer>',
      )
    }
  } else if (state === 'freeze') {
    replay(save!.shot.tick)
    if (ms >= 1100) showResult()
  } else if (state === 'full') {
    const t = ms * 0.06
    replay(t)
    value('score', count((a.mask | b.mask) & through(c, t)) + ' / 27')
    if (t >= TICKS) showResult()
  } else if (state === 'result') {
    draw(c, TICKS - 1, a.trace[TICKS - 1], a.mask, b.trace[TICKS - 1], b.mask)
    const n = Math.ceil((idle + 10000 - performance.now()) / 1000)
    value('timeout', 'Resets in ' + n + 's')
    if (n <= 0) home()
  }
}
function frame(now: number) {
  const ms = Math.max(0, now - since)
  if (now >= cast.next) {
    const g = session?.game
    cast.pulse(
      now,
      g && state === 'play' && !guestMode
        ? { name: player, angle: g.angle, tick: g.tick, mask: g.mask }
        : undefined,
    )
  }
  if (state === 'pinned' && ms > 4000) home()
  if (state === 'home' || state === 'halt') {
    attract(ms)

    if (state === 'halt' && ms >= 4000) home()
  } else if (session) {
    const s = session,
      g = s.game
    if (state === 'ready') {
      for (const e of s.queue.splice(0)) {
        g.target = e.target ?? g.target
        g.key = e.key ?? g.key
      }
      for (let i = 0; i < Math.floor(ms * 0.06) - Math.floor((s.last - s.start) * 0.06); i++)
        g.aim()
      s.last = now
      if (ms >= 1200) play()
    } else {
      const prev = g.tick
      s.advance(now)
      for (const shot of c.shots) {
        if (shot.id % 3 !== 2 && prev <= shot.tick - shot.lead && g.tick > shot.tick - shot.lead)
          sound('launch')
        if (prev <= shot.tick && g.tick > shot.tick) {
          if (g.mask & (1 << shot.id)) sound('hit')
          if (shot.id % 3 === 0 && !(g.mask & (1 << shot.id))) sound('miss')
          if (shot.id % 3 === 2) {
            if (!(g.mask & (3 << (shot.id - 1)))) sound('miss')
            else if (g.mask & (1 << (shot.id - 2))) sound('duo', 0.075)
          }
        }
      }
      if (s.interrupted) interrupt()
      else if (g.tick === TICKS) finish()
      else {
        value('hits', count(g.mask))
        value('wave', 1 + Math.floor(g.tick / 200))
        value('clock', Math.ceil((1800 - g.tick) / 60) + 's')
        value('tip', g.tick > 102 && g.tick < 170 ? 'Your duo can cover the rest' : '')
      }
    }
    draw(c, g.tick - 1, g.angle, g.mask)
  } else reveal(ms)
  requestAnimationFrame(frame)
}
async function init() {
  void prepare()
  await vault.init()
  board = vault.board
  c = board.course
  if (board.guest)
    try {
      guest = await vault.load(board.guest)
    } catch {
      vault.warning = 'Guest replay failed validation'
    }
  if (vault.latest) {
    try {
      const [id1, id2] = vault.latest
      cast.update(board, [
        await vault.load(board.runs.get(id1)!),
        await vault.load(board.runs.get(id2)!),
      ])
    } catch {
      vault.warning = 'Latest replay failed validation'
      cast.update(board)
    }
  } else cast.update(board)
  loaded = true
  home()
  requestAnimationFrame(frame)
}
void init()

