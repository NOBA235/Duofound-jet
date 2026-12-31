import { count } from './game.ts'
import { pair, type Board } from './match.ts'
import type { Meta } from './recorder.ts'
export const app = document.querySelector('main')!
export const btn = (id: string, label: string, cls = '') =>
  '<button id="' + id + '" class="' + cls + '">' + label + '</button>'
export function html(state: string, body: string) {
  document.body.dataset.screen = state
  app.innerHTML = body
}
export function value(id: string, v: string | number) {
  const el = document.getElementById(id)
  if (el && el.textContent !== String(v)) el.textContent = String(v)
}
export const mark = '<h1 aria-label="Duo Found"><i>DUO</i> <i>FOUND</i></h1>'
export function homeUI() {
  html(
    'home',
    '<div class="attract"><div class="tag">PLAY SOLO. FIND YOUR DUO.</div>' +
      mark +
      '<p>Move to block. Pick one when two arrive.</p>' +
      btn('play', '<span>PLAY</span>', 'primary') +
      btn('sample', 'SEE A SAMPLE DUO', 'link') +
      '</div><div class="demo">DEMO</div><footer>Your anonymous run may be replayed on this device.</footer>',
  )
}
export function hud() {
  html(
    'play',
    '<header><div>SAVES<strong><span id="hits">0</span> / 18</strong></div><div>WAVE<strong><span id="wave">1</span> / 9</strong></div></header><div id="tip"></div><footer id="clock"></footer>',
  )
}
export function names(a: Meta, b: Meta) {
  return '<div class="names"><em>' + a.name + '</em><small> + </small><em>' + b.name + '</em></div>'
}
export function strip(a: number, b: number) {
  let waves = ''
  for (let i = 0; i < 27; i += 3) {
    waves += '<div>'
    for (const j of [i, i + 1, i + 2]) {
      const who = Number(!!(a & (1 << j))) + 2 * Number(!!(b & (1 << j)))
      waves +=
        '<i class="p' +
        who +
        '" title="Wave ' +
        (1 + i / 3) +
        ' · ' +
        ['Missed', 'You', 'Partner', 'Both'][who] +
        '"></i>'
    }
    waves += '</div>'
  }
  return (
    '<section class="strip">' +
    waves +
    '</section><div class="key"><i class="p1"></i>You <i class="p2"></i>Partner <i class="p3"></i>Both <i class="p0"></i>Missed</div>'
  )
}
export function result(
  a: Meta,
  b: Meta,
  label: string,
  compare: string,
  guest: boolean,
  back: boolean,
) {
  const p = pair(a, b)
  return (
    '<article class="' +
    (p.covered === 27 ? 'perfect' : '') +
    '"><div class="tag">' +
    label +
    '</div>' +
    '<h2>' +
    (p.covered === 27 ? 'PERFECT DEFENSE' : p.covered === 26 ? 'ONE GAP' : 'DUO COVERAGE') +
    '</h2>' +
    '<div class="big">' +
    p.covered +
    ' <small>/ 27</small></div>' +
    '<div class="names"><em>' +
    a.name +
    ' ⋅ ' +
    count(a.mask) +
    '/18</em><em>' +
    b.name +
    ' ⋅ ' +
    count(b.mask) +
    '/18</em></div>' +
    '<p>' +
    b.name +
    ' covered ' +
    p.onlyB +
    ' of the ' +
    (27 - count(a.mask)) +
    ' shots you missed.</p>' +
    strip(a.mask, b.mask) +
    '</article><div class="actions">' +
    btn('next', 'NEXT PLAYER', 'primary') +
    btn('full', 'WATCH FULL REPLAY') +
    (back
      ? btn('best', 'BACK TO BEST DUO')
      : compare
        ? btn('leader', 'COMPARE SOLO LEADER')
        : '<small>Best duo includes the solo leader</small>') +
    (guest ? btn('guest', 'COMPARE GUEST') : '') +
    '<small id="timeout"></small></div>'
  )
}
export function rankings(board: Board) {
  return (
    '<h2>TOP DUOS</h2><div class="tag">' +
    board.runs.size +
    ' RUNS</div><ol>' +
    board.top
      .map(
        (p) =>
          '<li>' +
          names(board.runs.get(p.a)!, board.runs.get(p.b)!) +
          '<strong>' +
          p.covered +
          '/27</strong></li>',
      )
      .join('') +
    '</ol>' +
    (board.top.length ? '' : 'Two completed runs unlock the board.')
  )
}
