import { count } from './game.ts'
import type { Course } from './course.ts'
import { checkMeta, type Meta } from './recorder.ts'
export const FULL = (1 << 27) - 1
export function pack(w: number[]) {
  return w.reduce((m, v, i) => m | (v << (i * 3)), 0)
}
type Score = Pick<Meta, 'mask' | 'errors' | 'id'>
export function pair(a: Score, b: Score) {
  const A = a.mask,
    B = b.mask,
    covered = count(A | B)
  let error = 0
  for (let bits = A | B; bits; bits &= bits - 1) {
    const i = 31 - Math.clz32(bits & -bits)
    error += Math.min(A & (1 << i) ? a.errors[i] : Infinity, B & (1 << i) ? b.errors[i] : Infinity)
  }
  const onlyA = count(A & ~B & FULL),
    onlyB = count(B & ~A & FULL)
  return {
    a: a.id,
    b: b.id,
    covered,
    onlyA,
    onlyB,
    overlap: count(A & B),
    missed: 27 - covered,
    mutual: Math.min(onlyA, onlyB),
    error,
    key: [a.id, b.id].sort().join('/'),
  }
}
export type Pair = ReturnType<typeof pair>
export function rank(a: Pair, b: Pair) {
  return (
    b.covered - a.covered ||
    b.mutual - a.mutual ||
    a.error - b.error ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  )
}
export function match(a: Meta, pool: Iterable<Meta>, top?: Pair[]) {
  let best: Pair | undefined,
    leader: Meta | undefined,
    n = 0
  for (const b of pool) {
    if (
      a.id === b.id ||
      b.version !== a.version ||
      b.event !== a.event ||
      b.course !== a.course ||
      (a.source !== b.source && !(a.source === 'live' && b.source === 'house' && !top))
    )
      continue
    n++
    const p = pair(a, b)
    if (
      !leader ||
      count(b.mask) > count(leader.mask) ||
      (count(b.mask) === count(leader.mask) && b.id < leader.id)
    )
      leader = b
    if (!best || rank(p, best) < 0) best = p
    if (top && (!top[9] || rank(p, top[9]) < 0)) {
      top.push(p)
      top.sort(rank)
      if (top.length > 10) top.pop()
    }
  }
  return { best, leader, n }
}
export class Board {
  course: Course
  runs = new Map<string, Meta>()
  top: Pair[] = []
  guest?: Meta
  constructor(course: Course) {
    this.course = course
  }
  add(a: Meta) {
    if (
      !checkMeta(a, this.course) ||
      this.runs.has(a.id) ||
      a.source !== 'live' ||
      this.guest?.id === a.id
    )
      return
    const result = match(a, this.runs.values(), this.top)
    this.runs.set(a.id, a)
    return result
  }
}
