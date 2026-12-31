import { expect, it } from 'vitest'
import { count } from '../src/game.ts'
import { pair, rank, pack } from '../src/match.ts'
it('chooses KAI over the solo leader', () => {
  const [you, ace, kai] = [
    [3, 5, 2, 3, 5, 5, 2, 5, 3],
    [3, 3, 3, 5, 5, 5, 5, 5, 3],
    [4, 3, 5, 5, 2, 3, 5, 2, 5],
  ].map((waves, i) => ({ id: String(i), mask: pack(waves), errors: Array(27).fill(0) }))
  expect([you, ace, kai].map((r) => count(r.mask))).toEqual([16, 18, 15])
  const p = pair(you, ace),
    q = pair(you, kai)
  expect(p.covered).toBe(21)
  expect(q).toMatchObject({ covered: 27, onlyA: 12, onlyB: 11, missed: 0, overlap: 4 })
  expect([p, q].sort(rank)[0]).toBe(q)
})
