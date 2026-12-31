import { it, expect } from 'vitest'
import { course, TICKS, unit } from '../src/course.ts'
import { Session } from '../src/game.ts'
import { samples, fixtures, record, validate } from '../src/recorder.ts'
import { pack } from '../src/match.ts'
const c = course(42, 'e')
it('reproduces fixture masks from legal inputs', () => {
  for (const [i, r] of samples(c).entries()) {
    expect(validate(r, c)).toBe(true)
    expect(r.mask).toBe(pack(fixtures[i]))
    for (const patch of [
      { mask: 0 },
      { trace: r.trace.slice(2) },
      { event: 'f' },
      { version: 4 },
      { course: 'fake' },
    ])
      expect(validate({ ...r, ...patch }, c)).toBe(false)
  }
})
it('records identical samples under irregular frames', () => {
  function replay(schedule: number[]) {
    const s = new Session(c, 0)
    for (let i = 0; i < 100; i++) s.input({ at: i * 300, target: unit(i * 131) })
    for (let t = 0, i = 0; t <= 30500; t += schedule[i++ % schedule.length]) s.advance(t)
    expect(s.game.tick).toBe(TICKS)
    return record(s.game, 'a', 'A', 'live')
  }
  expect(replay([17])).toEqual(replay([70, 1, 35, 52, 20, 120]))
})
it('discards idle and stalled turns', () => {
  for (const step of [100, 700]) {
    const s = new Session(c, 0)
    for (let t = 0; t < 11000; t += step) s.advance(t)
    expect(s.interrupted).toBe(true)
    expect(() => record(s.game, 'a', 'A', 'live')).toThrow()
  }
})
