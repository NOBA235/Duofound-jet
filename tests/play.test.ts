import { it, expect } from 'vitest'
import { unit, move, wrap, HALF, distance, course, SPEED } from '../src/course.ts'
import { Round, count } from '../src/game.ts'
it('takes the short way across north and includes the edge', () => {
  expect(move(unit(359), unit(1))).toBe(unit(1))
  const g = new Round(course(5, 'event'))
  g.target = wrap(g.course.shots[0].angle + HALF)
  for (let t = 0; t <= 75; t++) g.step()
  expect(g.mask).toBe(1)
})
it('offers reachable exclusive choices and 18 saves', () => {
  const g = new Round(course(42, 'event'))
  for (let i = 0; i < 27; i += 3) {
    const [s, a, b] = g.course.shots.slice(i)
    expect(distance(a.angle, b.angle)).toBeGreaterThanOrEqual(unit(100))
    for (const shot of [a, b])
      expect(distance(s.angle, shot.angle)).toBeLessThan(SPEED * (shot.tick - s.tick))
    g.target = s.angle
    while (g.tick <= s.tick) g.step()
    g.target = b.angle
    while (g.tick <= b.tick) g.step()
  }
  expect(count(g.mask)).toBe(18)
})
