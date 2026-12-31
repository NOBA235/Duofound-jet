import { describe, expect, it } from 'vitest'
import { course, rng, unit, HALF, wrap } from '../src/course.ts'
import { count, Round } from '../src/game.ts'
import { Board, match, pair, rank } from '../src/match.ts'
import { bot, validate, samples } from '../src/recorder.ts'
import { sampleAt, selectSave, through } from '../src/replay.ts'
const c = course(31, 'event')
const live = (id: string, w = 3, offset = 0) => bot(c, Array(9).fill(w), 'SKY', 'live', id, offset)
describe('crossings and reconstruction', () => {
  it('one position at a split even if the target changes between ticks', () => {
    const g = new Round(c),
      [, a, b] = c.shots
    g.target = a.angle
    while (g.tick <= a.tick) g.step()
    g.target = b.angle
    g.step()
    expect(g.mask & 6).toBe(2)
    expect(g.trace[a.tick]).toBe(g.trace[b.tick])
  })
  it('misses by one unit beyond the wrapped edge', () => {
    const g = new Round(c)
    g.target = wrap(c.shots[0].angle - HALF - 1)
    while (g.tick <= 75) g.step()
    expect(g.mask).toBe(0)
  })
  it('rejects impossible scores, teleporting samples, forged metadata and other courses', () => {
    const a = live('A')
    const trace = a.trace.slice()
    trace[2] = unit(180)
    for (const bad of [
      { mask: 2 ** 27 - 1, errors: Array(27).fill(0) },
      { trace },
      { errors: Array(27).fill(500) },
      { source: 'other' as const },
    ]) {
      expect(validate({ ...a, ...bad } as typeof a, c)).toBe(false)
    }
    expect(validate(a, course(32, c.event))).toBe(false)
  })
  it('replays the same coverage at multiple speeds', () => {
    const [a, , b] = samples(c)
    expect(selectSave(c, a, b)?.split).toBe(true)
    for (const speed of [0.25, 1, 1.6, 4]) {
      let mask = 0
      for (let t = 0; t < 1800; t += speed) {
        sampleAt(a, t)
        sampleAt(b, t)
        mask |= (a.mask | b.mask) & through(c, t)
      }
      expect(count(mask)).toBe(27)
      expect(validate(a, c) && validate(b, c)).toBe(true)
    }
    expect(selectSave(c, a, a)).toBeUndefined()
  })
})
describe('ranking', () => {
  it('handles disjoint, identical and perfect masks', () => {
    const a = live('a', 2),
      b = live('b', 4)
    expect(pair(a, b)).toMatchObject({ covered: 18, overlap: 0, missed: 9 })
    expect(pair(a, a)).toMatchObject({ covered: 9, onlyA: 0, onlyB: 0 })
    expect(pair(live('c'), b).covered).toBe(27)
  })
  it('breaks ties on mutual saves, better overlapping error and sorted ids', () => {
    const a = live('A', 3, 200),
      b = live('B', 5, 500),
      d = live('D', 5, 0)
    expect(pair(a, b).error).toBe(9 * (200 + 500 + 200))
    expect(rank(pair(a, d), pair(a, b))).toBeLessThan(0)
    expect(rank(pair(a, b), pair(b, a))).toBe(0)
    expect(rank(pair(a, b), pair(a, { ...b, id: 'Z' }))).toBeLessThan(0)
    expect(rank({ ...pair(a, b), mutual: 9 }, { ...pair(a, d), mutual: 7 })).toBeLessThan(0)
  })
  it('excludes duplicate IDs, guests, house, samples and other events', () => {
    const b = new Board(c),
      a = live('a')
    expect(b.add(a)?.n).toBe(0)
    for (const item of [
      a,
      { ...a, id: 'b', event: 'other' },
      ...(['guest', 'house', 'sample'] as const).map((source) => ({ ...a, id: source, source })),
    ]) {
      expect(b.add(item)).toBeUndefined()
    }
    expect(match(a, [a, { ...a, id: 'b', version: 2 }]).n).toBe(0)
    expect(b.runs.size).toBe(1)
    expect(b.top).toEqual([])
  })
  it('matches an exhaustive sort of all unordered pairs for each prefix', () => {
    const random = rng(857),
      b = new Board(c),
      runs: ReturnType<typeof bot>[] = []
    for (let i = 0; i < 36; i++) {
      const run = bot(
        c,
        Array.from({ length: 9 }, () => [0, 1, 2, 3, 4, 5][Math.floor(random() * 6)]),
        'JET',
        'live',
        String(i),
        Math.floor(random() * HALF),
      )
      runs.push(run)
      b.add(run)
      const all = runs.flatMap((r, n) => runs.slice(0, n).map((s) => pair(r, s))).sort(rank)
      expect(b.top).toEqual(all.slice(0, 10))
    }
  })
})
