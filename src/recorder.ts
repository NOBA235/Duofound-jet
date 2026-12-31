import { distance, HALF, SPEED, TICKS, VERSION, type Course, wrap } from './course.ts'
import { Round } from './game.ts'
export type Source = 'live' | 'guest' | 'house' | 'sample'
export type Meta = {
  id: string
  name: string
  event: string
  course: string
  version: number
  time: number
  source: Source
  mask: number
  errors: number[]
}
export type Run = Meta & { trace: Uint16Array }
export function record(g: Round, id: string, name: string, source: Source, time = 0): Run {
  if (g.tick !== TICKS) throw Error('Incomplete run')
  return {
    id,
    name,
    source,
    time,
    version: VERSION,
    course: g.course.id,
    event: g.course.event,
    mask: g.mask,
    errors: g.errors,
    trace: g.trace,
  }
}
export function compatible(a: Meta, c: Course) {
  return a.version === VERSION && a.event === c.event && a.course === c.id
}
export function checkMeta(a: Meta, c: Course) {
  if (
    !compatible(a, c) ||
    !['live', 'guest', 'house', 'sample'].includes(a.source) ||
    typeof a.id !== 'string' ||
    !/^[a-zA-Z0-9-]{1,64}$/.test(a.id) ||
    typeof a.name !== 'string' ||
    !/^[A-Z0-9 ]{1,16}$/.test(a.name) ||
    !Number.isSafeInteger(a.time) ||
    a.time < 0 ||
    !Array.isArray(a.errors) ||
    a.errors.length !== 27
  )
    return false
  let bits = 0
  for (let i = 0; i < 27; i++) {
    const e = a.errors[i]
    if (!Number.isInteger(e) || e < 0 || e > 32768) return false
    if (e <= HALF) bits |= 1 << i
    if (i % 3 === 2 && (bits & (3 << (i - 1))) === 3 << (i - 1)) return false
  }
  return bits === a.mask
}
export function validate(a: Run, c: Course) {
  if (!checkMeta(a, c) || !(a.trace instanceof Uint16Array) || a.trace.length !== TICKS)
    return false
  for (let i = 1; i < TICKS; i++) if (distance(a.trace[i - 1], a.trace[i]) > SPEED) return false
  return c.shots.every((s) => distance(a.trace[s.tick], s.angle) === a.errors[s.id])
}
// A virtual pointer selects a legal target for each crossing. Misses deliberately steer away.
export function bot(
  c: Course,
  waves: number[],
  name: string,
  source: Source = 'sample',
  id = name,
  offset = 0,
): Run {
  const g = new Round(c)
  for (let i = 0; i < 9; i++) {
    const [s, a, b] = c.shots.slice(3 * i),
      w = waves[i]
    for (const [shot, hit] of [
      [s, w & 1],
      [w & 4 ? b : a, w & 6],
    ] as const) {
      let aim = wrap(shot.angle + offset)
      if (!hit) {
        aim = wrap(shot.angle + 32768)
        if (shot !== s && distance(aim, b.angle) <= HALF) aim = wrap(a.angle + 16384)
        if (shot !== s && distance(aim, b.angle) <= HALF) aim = wrap(a.angle - 16384)
      }
      while (g.tick <= shot.tick) {
        if (g.tick >= shot.tick - shot.lead + 10) g.target = aim
        g.step()
      }
    }
  }
  while (g.tick < TICKS) g.step()
  return record(g, id, name, source)
}
export const fixtures = [
  [3, 5, 2, 3, 5, 5, 2, 5, 3],
  [3, 3, 3, 5, 5, 5, 5, 5, 3],
  [4, 3, 5, 5, 2, 3, 5, 2, 5],
]
export function samples(c: Course) {
  return fixtures.map((w, i) =>
    bot(c, w, ['YOU', 'ACE', 'KAI'][i], 'sample', String(i), [800, -350, 4420][i]),
  )
}
