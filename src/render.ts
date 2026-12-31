import { rad, HALF, TAU, unit, course, distance, type Course, type Shot } from './course.ts'
import { bot, type Run } from './recorder.ts'
import { FULL } from './match.ts'
const canvas = document.querySelector('canvas')!,
  screen = canvas.getContext('2d')!
let c = screen
const cache = document.createElement('canvas')
export let x = 0,
  y = 0,
  r = 0,
  low = matchMedia('(prefers-reduced-motion: reduce)').matches
export const blue = '#00c8ff',
  orange = '#ff783e',
  white = '#f1f6ff',
  mint = '#76ffb2'
let d = 1,
  isDemo = false,
  clock = 0
export function effects(v: boolean) {
  low = v
  document.body.classList.toggle('low', low)
  resize()
}
function resize() {
  x = innerWidth / 2
  y = innerHeight * (isDemo ? 0.49 : 0.51)
  r = Math.min(innerWidth, innerHeight) * (isDemo ? 0.367 : 0.336)
  if (innerWidth < innerHeight && isDemo) r = innerWidth * 0.444
  d = Math.min(low ? 1 : 1.5, devicePixelRatio)
  canvas.width = innerWidth * d
  canvas.height = innerHeight * d
  c.setTransform(d, 0, 0, d, x * d, y * d)
  cache.width = cache.height = Math.ceil(r * 2.38 * d)
  c = cache.getContext('2d')!
  c.setTransform(d, 0, 0, d, cache.width / 2, cache.height / 2)
  machine()
  c = screen
}
function arc(radius: number, color: string, width: number, a = 0, b = TAU) {
  c.beginPath()
  c.arc(0, 0, radius, a, b)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function disk(radius: number, color: string | CanvasGradient) {
  c.beginPath()
  c.arc(0, 0, radius, 0, TAU)
  c.fillStyle = color
  c.fill()
}
function wash(radius: number, ...colors: string[]) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  disk(radius, g)
}
function machine() {
  const R = r
  wash(1.18 * R, '#0d385f', '#061227ec', '#081631f7', '#15306896', '#0e284500')
  c.save()
  for (let i = 0; i < 72; i++) {
    c.rotate(TAU / 72)
    c.beginPath()
    c.moveTo(0.21 * R, 0)
    c.quadraticCurveTo(0.44 * R, -0.06 * R, (i % 2 ? 0.76 : 0.87) * R, -0.35 * R)
    c.lineTo(0.85 * R, -0.43 * R)
    c.quadraticCurveTo(0.43 * R, -0.12 * R, 0.21 * R, -0.01 * R)
    const g = c.createLinearGradient(0.21 * R, 0, 0.85 * R, 0)
    g.addColorStop(0, '#23538b')
    g.addColorStop(0.55, '#10274b88')
    g.addColorStop(1, '#2c52864a')
    c.fillStyle = g
    c.fill()
  }
  c.restore()
  for (const scale of [0.21, 0.24, 0.38, 0.67, 0.83, 0.875, 0.912, 0.95, 1.04, 1.115])
    arc(R * scale, '#729cd144', 0.8)
  for (let i = 0; i < 180; i++) {
    c.save()
    c.rotate((TAU * i) / 180)
    const major = i % 15 === 0,
      mid = i % 5 === 0
    c.fillStyle = major ? '#b9e2ff' : mid ? '#83bdf4a0' : '#afdaff55'
    c.fillRect(R * 1.06, -0.6, R * (major ? 0.073 : mid ? 0.041 : 0.017), major ? 1.8 : 1)
    if (mid) c.fillRect(R * 0.877, -1, R * 0.027, 2)
    c.restore()
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    arc(R * 0.93, '#254b78', R * 0.026, a + 0.013, a + 0.49)
    arc(R * 0.94, '#78baff99', 1, a + 0.013, a + 0.47)
    arc(R * 0.93, '#7fc9ff99', R * 0.012, a + 0.015, a + 0.094)
    arc(R * 1.025, '#5283addd', 2, a + 0.12, a + 0.4)
    arc(R * 1.115, '#86c1ff77', 2, a + 0.02, a + 0.14)
    arc(R * 0.25, '#6fb2fa90', R * 0.016, a + 0.02, a + 0.45)
  }
  for (let i = 0; i < 140; i++) {
    const a = (i * TAU) / 140
    arc(R * 0.813, '#7fbcff77', 1, a, a + 0.014)
  }
  arc(R, '#0b1a34', R * 0.049)
  arc(R, '#4e8fc6', 2.8)
  arc(R, '#c0deff', 0.9)
  if (isDemo) wash(R, '#03091bfd', '#030a1afa', '#020a1adc', '#030d2022')
}
function atmosphere() {
  if (low) return
  const t = clock * 0.001
  c.save()
  for (let i = 1; i < 68; i++) {
    const start = ((i * 3571) % 1000) / 1000
    const Y = ((start + t * (0.023 + (i % 6) * 0.006)) % 1) * innerHeight - y
    const X = (((i * 233) % 67) / 67) * innerWidth - x - Y * 0.18
    if (Math.abs(X) < r * 0.74) continue
    c.fillStyle = X < 0 ? '#5fefff' : '#ffa462'
    c.globalAlpha = 0.48 + 0.35 * Math.sin(i + t * 2)
    c.save()
    c.translate(X, Y)
    c.rotate(0.3)
    c.fillRect(0, 0, i % 3 ? 1 : 2, 2 + (i % 9))
    c.restore()
  }
  c.restore()
}
function core(t: number, mask: number) {
  const pulse = low ? 0 : Math.sin(clock * 0.003),
    size = r * (0.1 + 0.004 * pulse)
  c.save()
  wash(r * 0.43, '#fcffff', '#1dd8ff88', '#007bed32', '#007bed00')
  c.rotate(low ? 0 : clock * 0.0002)
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12)
    arc(size * 1.65, i % 2 ? '#35d9ff' : '#d5fbff', size * 0.09, 0, 0.36)
    arc(size * 1.87, '#47c8ff', 1, 0.13, 0.39)
  }
  arc(size * 1.34, '#00dfff', 3)
  arc(size * 1.22, '#cafaff', 1)
  wash(size * 1.1, 'white', 'white', '#d6ffff', '#40eaff')
  c.restore()
  const prev = Math.floor((t - 169) / 200)
  if (prev >= 0 && mask & (1 << (prev * 3)) && mask & (6 << (prev * 3))) {
    for (const delay of [0, 8]) {
      const age = t - prev * 200 - 169 - delay
      if (age >= 0 && age < 26) {
        c.globalAlpha = 1 - age / 26
        arc(size * (1.3 + age * 0.14), blue, 3)
        c.globalAlpha = 1
      }
    }
  }
}
function shield(angle: number, col: string, name?: string) {
  const A = rad(angle - HALF),
    B = rad(angle + HALF),
    w = Math.max(10, r * (isDemo ? 0.064 : 0.054))
  c.save()
  if (!low) {
    c.shadowColor = col
    c.shadowBlur = 20 * d
  }
  arc(r, col, w, A, B)
  c.shadowBlur = 0
  arc(r + w * 0.3, white, w * 0.17, A, B)
  arc(r - w * 0.78, col, 1.5, A + 0.055, B - 0.055)
  if (col === orange)
    for (let i = 1; i < 9; i++) {
      const a = A + ((B - A) * i) / 9
      arc(r - w * 0.13, '#933612', w * 0.61, a - 0.006, a + 0.006)
    }
  for (const side of [A, B]) arc(r, white, w * 1.16, side - 0.005, side + 0.005)
  if (name) {
    c.rotate(rad(angle))
    c.translate(r - w * 1.1, 0)
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-9, -6)
    c.lineTo(-9, 6)
    c.fill()
  }
  c.restore()
}
function shot(s: Shot, t: number, mask: number, other: number) {
  const left = s.tick - t,
    hit = mask & (1 << s.id),
    partner = other & (1 << s.id)
  if (left > s.lead || left < -34) return
  const a = rad(s.angle),
    p = Math.max(0, left / s.lead),
    col = isDemo ? (s.id === 1 ? blue : orange) : '#ffad47'
  const size = Math.max(6, r * 0.033)
  c.save()
  c.rotate(a)
  if (left > 0) {
    arc(r, col, 5, -0.065, 0.065)
    arc(r * 0.88, col, 2, -0.034, 0.034)
    c.strokeStyle = col + '9c'
    c.setLineDash([4, 6])
    c.beginPath()
    c.moveTo(r * 0.9, 0)
    c.lineTo(r * 1.4, 0)
    c.stroke()
    c.setLineDash([])
  }
  if (left > 0 || (!hit && !partner && left >= -20)) {
    const curve = (s.curve * TAU) / 65536
    c.rotate(curve * p * p)
    c.translate((left > 0 ? 1 + p * (isDemo ? 0.57 : 0.38) : 1 + left / 22) * r, 0)
    c.rotate(Math.atan(curve * 5 * p))
    const l = (isDemo ? 0.69 : 0.42) * r
    const trail = c.createLinearGradient(0, 0, l, 0)
    trail.addColorStop(0, col)
    trail.addColorStop(1, col + '00')
    c.fillStyle = trail
    c.beginPath()
    c.moveTo(0, -size)
    c.lineTo(l, -size * 0.1)
    c.lineTo(l, size * 0.1)
    c.lineTo(0, size)
    c.fill()
    for (let i = -2; i <= 2; i++) c.fillRect(size * (i + 3), size * i * 0.83, l * 0.84, 1.5)
    if (!low) {
      c.shadowColor = col
      c.shadowBlur = 16 * d
    }
    c.fillStyle = white
    c.strokeStyle = col
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(-size * 1.4, 0)
    c.lineTo(0, -size)
    c.lineTo(size * (s.id % 3 ? 2 : 1), 0)
    c.lineTo(0, size)
    c.closePath()
    c.stroke()
    c.fill()
  } else if (hit || partner) {
    c.translate(r, 0)
    const f = Math.min(1, (2 - left) / 26),
      color = hit ? blue : orange
    c.globalAlpha = 1 - f
    wash(r * 0.23, 'white', color + 'aa', color + '00')
    for (let i = 0; i < (low ? 6 : 22); i++) {
      c.save()
      c.rotate(Math.sin(i * 77) * 1.29)
      c.fillStyle = i % 3 ? color : white
      c.fillRect(r * (0.01 + f * (0.15 + (i % 7) * 0.06)), 0, r * 0.06 * (1 - f) + 2, (i % 3) + 1)
      c.restore()
    }
  } else {
    c.globalAlpha = (34 + left) / 14
    arc(r * (-20 - left) * 0.028, orange, 2.5)
  }
  c.restore()
}
const demo = course(699, 'demo')
const d1 = bot(demo, Array(9).fill(3), 'C'),
  d2 = bot(demo, Array(9).fill(5), 'O')
const sky = document.getElementById('sky')!
export function attract(ms: number) {
  const phase = (ms * 0.032 + 116) % 134
  const t = phase < 100 ? 99 + phase : 199
  const separation = low || phase < 70 ? 0 : (1 - Math.cos(((phase - 70) * TAU) / 64)) / 2
  const sample = Math.max(130, Math.floor(t))
  draw(
    demo,
    t,
    d1.trace[sample] - unit(separation * 27),
    2,
    d2.trace[sample] + unit(separation * 26),
    4,
    true,
  )
}
export function draw(
  course: Course,
  t: number,
  angle: number,
  mask: number,
  second?: number,
  other = 0,
  demo = false,
) {
  if (isDemo !== demo) {
    isDemo = demo
    resize()
  }
  clock = performance.now()
  if (!low)
    sky.style.transform =
      'translate3d(' +
      Math.sin(clock * 0.00025) * 3 +
      'px,' +
      Math.cos(clock * 0.00033) * 2 +
      'px,0) scale(1.012)'
  c.clearRect(-x, -y, innerWidth, innerHeight)
  atmosphere()
  c.drawImage(
    cache,
    -cache.width / (2 * d),
    -cache.height / (2 * d),
    cache.width / d,
    cache.height / d,
  )
  const state = document.body.dataset.screen
  const end = state === 'result',
    scan = state === 'scan'
  if (
    !demo &&
    !end &&
    state !== 'solo' &&
    !scan &&
    state !== 'found' &&
    state !== 'ready' &&
    state !== 'freeze'
  )
    core(t, mask | other)
  if (scan || end || state === 'solo') {
    for (const s of course.shots)
      if (!((mask | other) & (1 << s.id)))
        arc(r, orange, 10, rad(s.angle) - 0.03, rad(s.angle) + 0.03)
    if (end && (mask | other) === FULL) {
      arc(r, mint, 5)
      arc(r * 0.98, mint, 1)
    }
    if (scan) arc(r, blue, 8, rad(angle) - 0.19, rad(angle))
    if (scan || end) return
  }
  if (second !== undefined) shield(second, orange, 'B')
  shield(angle, blue, second !== undefined ? 'A' : '')
  if (second !== undefined && distance(angle, second) < HALF * 2) {
    arc(r + Math.max(6, r * 0.034), orange, 3, rad(second - HALF), rad(second + HALF))
  }
  for (const s of course.shots) if (!demo || s.id === 1 || s.id === 2) shot(s, t, mask, other)
}
export function tags(a: Run, b: Run, t: number, freeze: boolean, manifest: Course) {
  if (!freeze && distance(a.trace[Math.floor(t)], b.trace[Math.floor(t)]) < unit(49)) return
  for (const run of [a, b]) {
    const saved = freeze
      ? manifest.shots.find((s) => s.tick === t && run.mask & (1 << s.id))
      : undefined
    const angle = rad(saved?.angle ?? run.trace[Math.floor(t)]),
      col = run === a ? blue : orange
    const dist = freeze ? 0.79 : 0.7
    const X = r * dist * Math.cos(angle),
      Y = r * dist * Math.sin(angle)
    c.save()
    c.font = '600 ' + Math.max(12, Math.min(19, r * 0.059)) + 'px "Space Grotesk"'
    const text = run.name + (freeze && innerWidth > 640 ? ' · SAVE' : '')
    const width = c.measureText(text).width + 16
    if (freeze) {
      c.strokeStyle = col
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(X, Y)
      c.lineTo(r * Math.cos(angle), r * Math.sin(angle))
      c.stroke()
    }
    c.fillStyle = '#03091bf5'
    c.fillRect(X - width / 2, Y - 15, width, 30)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = col
    c.fillText(text, X, Y)
    c.restore()
  }
}
addEventListener('resize', resize)
effects(low)
