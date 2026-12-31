import type { Course } from './course.ts'
import type { Board } from './match.ts'
import type { Run } from './recorder.ts'
export type Snapshot = {
  course: Course
  runs: number
  rows: { first: string; second: string; coverage: number }[]
  duo?: [Run, Run]
  lead: boolean
}
export type Live = { name: string; tick: number; angle: number; mask: number }
export function channel() {
  return 'BroadcastChannel' in window ? new BroadcastChannel('duo-wall-1') : undefined
}
export class Broadcast {
  wire = channel()
  snapshot?: Snapshot
  next = 0
  constructor() {
    if (this.wire)
      this.wire.onmessage = (e) => {
        if (e.data === 'hello' && this.snapshot) this.wire!.postMessage(this.snapshot)
      }
  }
  update(board: Board, duo?: [Run, Run], lead = false) {
    this.snapshot = {
      course: board.course,
      runs: board.runs.size,
      duo,
      lead,
      rows: board.top.map((p) => ({
        first: board.runs.get(p.a)!.name,
        second: board.runs.get(p.b)!.name,
        coverage: p.covered,
      })),
    }
    this.wire?.postMessage(this.snapshot)
    this.snapshot.lead = false
  }
  pulse(now: number, live?: Live) {
    if (now < this.next) return
    this.next = now + (live ? 150 : 1000)
    this.wire?.postMessage({ live })
  }
}
