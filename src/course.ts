export const TURN = 65536,
  TAU = Math.PI * 2,
  HZ = 60,
  TICKS = 1800,
  VERSION = 1
export const unit = (deg: number) => Math.round((deg * TURN) / 360)
export const HALF = unit(26),
  SPEED = Math.floor((TURN * 2) / HZ),
  KEY = unit(5),
  DEAD = 0.13
export const wrap = (a: number) => Math.round(a) & 65535
export const delta = (a: number, b: number) => wrap(b - a + 32768) - 32768
export const distance = (a: number, b: number) => Math.abs(delta(a, b))
export const move = (a: number, b: number) =>
  wrap(a + Math.max(-SPEED, Math.min(SPEED, delta(a, b))))
export const rad = (a: number) => (a * TAU) / TURN - Math.PI / 2
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export type Shot = Readonly<{
  id: number
  tick: number
  angle: number
  lead: number
  curve: number
}>
export function course(seed: number, event: string) {
  const random = rng(seed),
    shots: Shot[] = []
  for (let w = 0; w < 9; w++) {
    const single = wrap(random() * TURN),
      a = wrap(random() * TURN)
    const b = wrap(a + unit(101 + random() * 158))
    for (const [j, angle] of [single, a, b].entries()) {
      shots.push(
        Object.freeze({
          id: w * 3 + j,
          tick: 200 * w + (j ? 169 : 75),
          angle,
          lead: 70 - Math.round(w * 3.75),
          curve: w < 6 ? 0 : unit((random() > 0.5 ? 1 : -1) * (22 + random() * 17)),
        }),
      )
    }
  }
  return Object.freeze({
    seed,
    event,
    version: VERSION,
    id: VERSION + '-' + seed,
    shots: Object.freeze(shots),
  })
}
export type Course = ReturnType<typeof course>
export function callSign(n: number) {
  return (
    ['KITE', 'JET', 'WISP', 'NOVA', 'RUSH', 'ECHO', 'BOLT', 'SKY', 'RAY', 'FLUX', 'VOLT', 'LUNA'][
      n % 12
    ] +
    ' ' +
    String(n % 1000).padStart(3, '0')
  )
}
