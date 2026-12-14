// Track the player's intent separately from the browser's asynchronous pointer lock.
// Returning from a case should work even while a request is pending or denied.
export function bindLook(world, playing, turn, pause) {
  const doc = world.ownerDocument
  let enabled = false,
    held = false,
    leaving = false,
    pending = null
  const focused = () => !doc.hidden && doc.hasFocus()
  function request() {
    if (!enabled || !focused() || doc.pointerLockElement || leaving || pending || !world.requestPointerLock)
      return
    const ticket = {}
    pending = ticket
    try {
      world.requestPointerLock()?.catch(() => {
        if (pending === ticket) pending = null
      })
    } catch {
      pending = null
    }
  }
  function start() {
    if (!focused()) return
    enabled = true
    world.classList.add('looking')
    request()
  }
  function release() {
    enabled = held = false
    world.classList.remove('looking')
    if (doc.pointerLockElement === world && !leaving) {
      leaving = true
      doc.exitPointerLock()
    }
  }
  doc.addEventListener('pointerlockerror', () => {
    pending = null
  })
  doc.addEventListener('pointerlockchange', () => {
    pending = null
    if (doc.pointerLockElement === world) {
      if (!enabled || !focused()) release()
      else if (!leaving) held = true
    } else if (leaving) {
      // A fast close can happen before the inventory's unlock event arrives.
      leaving = false
      request()
    } else if (held) {
      release()
      if (playing()) pause()
    }
  })
  doc.addEventListener('mousemove', (e) => {
    if (!enabled || !playing() || !focused()) return
    if (doc.pointerLockElement === world || (!doc.pointerLockElement && e.target === world))
      turn(e.movementX, e.movementY)
  })
  return { start, release, request }
}
