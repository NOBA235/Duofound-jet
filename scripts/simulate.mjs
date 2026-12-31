import { course, rng, callSign, TICKS } from '../src/course.ts'
import { Round, count, Session } from '../src/game.ts'
import { bot, validate, record } from '../src/recorder.ts'
import { Board, pair, pack } from '../src/match.ts'
import assert from 'node:assert/strict'
const seed = 20261230,
  random = rng(seed),
  c = course(seed, 'simulation'),
  board = new Board(c)
let mismatches = 0,
  acceptedDuplicates = 0,
  beats = 0,
  perfect = 0,
  stale = 0,
  abandoned = 0
const begin = performance.now()
for (let i = 0; i < 1000; i++) {
  const waves = Array.from(
    { length: 9 },
    () => Number(random() < 0.8) + (random() < 0.75 ? (random() < 0.5 ? 2 : 4) : 0),
  )
  const run = bot(c, waves, callSign(i), 'live', String(i), Math.floor(random() * 9001) - 4500)
  if (!validate(run, c) || pack(waves) !== run.mask) mismatches++
  const { trace, ...meta } = run
  const { best, leader } = board.add(meta)
  if (board.add(meta)) acceptedDuplicates++
  if (best) {
    beats += Number(best.covered > pair(run, leader).covered)
    perfect += Number(best.covered === 27)
  }
}
for (let i = 0; i < 100; i++) {
  const s = new Session(c, 0)
  if (s.game.tick || s.game.mask || s.queue.length || s.active || s.game.key) stale++
  if (i % 2 === 0) {
    s.advance(801)
    assert.throws(() => record(s.game, 'x', 'X', 'live'))
    abandoned++
  } else {
    s.input({ at: 0, key: 1 })
    for (let t = 0; t <= 30000; t += 250) s.advance(t)
    assert.equal(s.game.tick, TICKS)
  }
}
const still = new Round(c),
  chaser = new Round(c)
while (still.tick < TICKS) {
  const s = c.shots[chaser.next]
  if (s && chaser.tick >= s.tick - s.lead)
    chaser.target = s.id % 3 && chaser.tick % 2 ? c.shots[s.id + 1].angle : s.angle
  chaser.step()
  still.step()
}
const opposite = pair(bot(c, Array(9).fill(3), 'A'), bot(c, Array(9).fill(5), 'B'))
console.log({
  seed,
  completed: board.runs.size,
  comparisons: 999,
  beats,
  perfect,
  mismatches,
  acceptedDuplicates,
  resets: 100,
  abandoned,
  stale,
  stationary: count(still.mask),
  chaser: count(chaser.mask),
  opposite: opposite.covered,
  elapsedMs: Math.round(performance.now() - begin),
  storage: 'not used',
})
assert.equal(mismatches + acceptedDuplicates + stale, 0)
