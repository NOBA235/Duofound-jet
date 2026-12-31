import { HALF, HZ, KEY, TICKS, move, distance, wrap, type Course } from './course.ts'
export function count(bits: number) {
  let n = 0
  while (bits) {
    bits &= bits - 1
    n++
  }
  return n
}
export class Round {
  course: Course
  tick = 0
  next = 0
  angle = 0
  target = 0
  key = 0
  mask = 0
  trace = new Uint16Array(TICKS)
  errors: number[] = []
  constructor(course: Course) {
    this.course = course
  }
  aim() {
    if (this.key) this.target = wrap(this.angle + KEY * this.key)
    this.angle = move(this.angle, this.target)
  }
  step() {
    if (this.tick >= TICKS) return
    this.aim()
    const shots = this.course.shots
    this.trace[this.tick] = this.angle
    while (shots[this.next]?.tick === this.tick) {
      const s = shots[this.next++],
        error = distance(this.trace[this.tick], s.angle)
      this.errors.push(error)
      if (error <= HALF) this.mask |= 1 << s.id
    }
    this.tick++
  }
}
type Input = { at: number; target?: number; key?: number }
export class Session {
  game: Round
  start: number
  last: number
  active: number
  queue: Input[] = []
  interrupted = false
  constructor(course: Course, now: number) {
    this.game = new Round(course)
    this.start = this.last = this.active = now
  }
  input(e: Input) {
    this.queue.push(e)
  }
  advance(now: number) {
    if (this.interrupted || this.game.tick === TICKS) return
    if (now - this.last > 650) {
      this.interrupted = true
      return
    }
    this.last = now
    const g = this.game
    while (g.tick < TICKS) {
      const end = this.start + ((g.tick + 1) * 1000) / HZ
      if (end > now) break
      while (this.queue.length && this.queue[0].at <= end) {
        const e = this.queue.shift()!
        this.active = e.at
        if (e.target !== undefined) g.target = e.target
        if (e.key !== undefined) g.key = e.key
      }
      if (g.key) this.active = end
      if (end - this.active >= 10000) {
        this.interrupted = true
        return
      }
      g.step()
    }
  }
}
