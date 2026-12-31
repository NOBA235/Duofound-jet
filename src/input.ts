import { wrap, TAU, DEAD } from './course.ts'
import type { Session } from './game.ts'
import { x, y, r } from './render.ts'
export function controls(
  current: () => Session | undefined,
  action: () => void,
  cancel: () => void,
) {
  const keys = new Set<string>()
  let pointer = -1
  function point(e: PointerEvent) {
    if (!e.isPrimary || (e.pointerType === 'touch' && pointer !== e.pointerId)) return
    const dx = e.clientX - x,
      dy = e.clientY - y
    if (Math.hypot(dx, dy) > r * DEAD)
      current()?.input({
        at: e.timeStamp,
        target: wrap(((Math.atan2(dy, dx) + Math.PI / 2) / TAU) * 65536),
      })
  }
  addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || !(e.target instanceof HTMLCanvasElement)) return
    action()
    pointer = e.pointerId
    e.target.setPointerCapture(pointer)
    point(e)
  })
  addEventListener('pointermove', point)
  addEventListener('pointerup', (e) => {
    if (pointer === e.pointerId) pointer = -1
  })
  function key(e: KeyboardEvent) {
    if (document.querySelector('dialog[open]')) return
    if (e.type === 'keydown' && !e.repeat) {
      if (e.code === 'Escape') cancel()
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        action()
      }
    }
    if (!['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return
    e.preventDefault()
    if (e.type === 'keydown') keys.add(e.code)
    else keys.delete(e.code)
    const dir =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    current()?.input({ at: e.timeStamp, key: dir })
  }
  addEventListener('keydown', key)
  addEventListener('keyup', key)
  addEventListener('blur', () => {
    keys.clear()
    current()?.input({ at: performance.now(), key: 0 })
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && current()) cancel()
  })
  return () => {
    keys.clear()
    pointer = -1
  }
}
