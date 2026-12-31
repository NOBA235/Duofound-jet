import { course, type Course } from './course.ts'
import { Board, pair, rank, type Pair } from './match.ts'
import { checkMeta, validate, type Run, type Meta } from './recorder.ts'
type EventData = {
  course: Course
  top: Pair[]
  guest?: Meta
  count: number
  latest?: [string, string]
}
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('duo-found', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('state')
      req.result.createObjectStore('runs', { keyPath: 'id' }).createIndex('event', 'event')
      req.result.createObjectStore('traces')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = req.onblocked = () => reject(Error('Could not open event storage'))
  })
}
function read<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
export function fresh() {
  return new Board(course(crypto.getRandomValues(new Uint32Array(1))[0], crypto.randomUUID()))
}
export class Vault {
  db?: IDBDatabase
  board = fresh()
  memory = new Map<string, Run>()
  latest?: [string, string]
  sessionOnly = false
  warning = ''
  async init() {
    try {
      this.db = await open()
      this.db.onversionchange = () => {
        this.db?.close()
        this.fallback()
      }
      const get = (key: string) => read(this.db!.transaction('state').objectStore('state').get(key))
      const id = await get('active')
      if (id === undefined) {
        await this.write()
        return
      }
      const saved: EventData = await get(id)
      const c = course(saved.course.seed, id)
      if (JSON.stringify(c) !== JSON.stringify(saved.course)) throw Error('Incompatible course')
      const list: Meta[] = await read(
        this.db.transaction('runs').objectStore('runs').index('event').getAll(id),
      )
      const board = new Board(c)
      for (const item of list) {
        if (item.source !== 'live' || !checkMeta(item, c)) throw Error('Invalid run')
        board.runs.set(item.id, item)
      }
      if (board.runs.size !== saved.count || saved.top.length > 10) throw Error('Incomplete event')
      const seen = new Set()
      for (const p of saved.top) {
        const result = pair(board.runs.get(p.a)!, board.runs.get(p.b)!)
        if (p.a === p.b || seen.has(result.key)) throw Error('Invalid pair')
        seen.add(result.key)
        board.top.push(result)
      }
      board.top.sort(rank)
      if (saved.guest) {
        if (!checkMeta(saved.guest, c) || saved.guest.source !== 'guest')
          throw Error('Invalid guest')
        board.guest = saved.guest
      }
      this.board = board
      this.latest = saved.latest
    } catch {
      this.fallback()
    }
  }
  fallback() {
    this.sessionOnly = true
    this.warning = 'Session only · storage unavailable or incompatible'
  }
  async load(meta: Meta) {
    const cached = this.memory.get(meta.id)
    if (cached) return cached
    const trace = await read(this.db!.transaction('traces').objectStore('traces').get(meta.id))
    const run = { ...meta, trace }
    if (!validate(run, this.board.course)) throw Error('Invalid trace')
    return run
  }
  async write(run?: Run) {
    const b = this.board
    if (run && !validate(run, b.course)) throw Error('Invalid recording')
    if (!this.sessionOnly)
      try {
        const tx = this.db!.transaction(['state', 'runs', 'traces'], 'readwrite')
        const state = tx.objectStore('state')
        const data: EventData = {
          course: b.course,
          guest: b.guest,
          top: b.top,
          count: b.runs.size,
          latest: this.latest,
        }
        state.put(data, b.course.event)
        state.put(b.course.event, 'active')
        if (run) {
          const { trace, ...meta } = run
          if (run.source === 'live') tx.objectStore('runs').add(meta)
          tx.objectStore('traces').add(trace, run.id)
        }
        await done(tx)
      } catch {
        this.fallback()
      }
    if (this.sessionOnly && run) this.memory.set(run.id, run)
  }
  summary() {
    const b = this.board
    return {
      event: b.course.event,
      challenge: b.course.id,
      version: b.course.version,
      runs: b.runs.size,
      top: b.top.map((p) => ({
        first: b.runs.get(p.a)!.name,
        second: b.runs.get(p.b)!.name,
        coverage: p.covered,
        unique: [p.onlyA, p.onlyB],
      })),
    }
  }
}
