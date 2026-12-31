import { TICKS, type Course } from './course.ts'
import type { Run } from './recorder.ts'
export function selectSave(c: Course, a: Run, b: Run) {
  let best = -1,
    weight = -1
  for (const s of c.shots) {
    const bit = 1 << s.id
    if (!((a.mask ^ b.mask) & bit)) continue
    const other = s.id % 3 === 1 ? bit << 1 : bit >> 1
    const split = s.id % 3 !== 0 && !!((a.mask & bit ? b : a).mask & other)
    const value =
      (split ? 1e6 : b.mask & bit ? 1e5 : 0) +
      Math.floor(s.id / 3) * 1100 +
      Math.min(a.errors[s.id], b.errors[s.id])
    if (value > weight) {
      weight = value
      best = s.id
    }
  }
  if (best === -1) return
  const shot = c.shots[best]
  return { shot, split: weight >= 1e6, start: shot.tick - shot.lead - 6 }
}
export type Save = NonNullable<ReturnType<typeof selectSave>>
export function highlight(save: Save, ms: number) {
  const end = save.shot.tick,
    slow = end - 30
  const normal = ((slow - save.start) * 1000) / 60
  return Math.min(end, ms < normal ? save.start + ms * 0.06 : slow + (ms - normal) * 0.021)
}
export function sampleAt(r: Run, t: number) {
  return r.trace[Math.max(0, Math.min(TICKS - 1, Math.floor(t)))]
}
export function through(c: Course, t: number) {
  let bits = 0
  for (const s of c.shots) {
    if (s.tick > t) break
    bits |= 1 << s.id
  }
  return bits
}
