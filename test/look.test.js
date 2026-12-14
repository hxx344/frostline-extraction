import test from 'node:test'
import assert from 'node:assert/strict'
import { bindLook } from '../src/look.js'

// No real DOM, pointer lock or OS input. Deliver browser callbacks in a controlled order.
function setup() {
  const listeners = {}
  const doc = {
    pointerLockElement: null,
    hidden: false,
    hasFocus: () => true,
    addEventListener: (type, fn) => {
      listeners[type] = fn
    },
    exitPointerLock() {},
  }
  const log = { requests: 0, pauses: 0, turns: [] }
  const world = {
    ownerDocument: doc,
    classList: { add() {}, remove() {} },
    requestPointerLock() {
      log.requests++
    },
  }
  const mouse = bindLook(
    world,
    () => true,
    (x, y) => log.turns.push([x, y]),
    () => log.pauses++
  )
  const lock = (state) => {
    doc.pointerLockElement = state ? world : null
    listeners.pointerlockchange()
  }
  const turn = (target = world) => listeners.mousemove({ target, movementX: 11, movementY: -3 })
  return { doc, lock, log, turn, mouse, listeners }
}
test('Returning from inventory restores turning immediately, including pending and denied locks', () => {
  const { lock, log, turn, mouse, listeners } = setup()
  mouse.start()
  lock(true)
  mouse.release()
  lock(false)
  turn()
  assert.equal(log.turns.length, 0)
  mouse.start()
  turn()
  listeners.pointerlockerror()
  turn()
  turn({})
  assert.deepEqual(log.turns, [
    [11, -3],
    [11, -3],
  ])
  mouse.request()
  lock(true)
  assert.equal(log.requests, 3)
  assert.equal(log.pauses, 0)
  lock(false)
  assert.equal(log.pauses, 1)
  turn()
  assert.equal(log.turns.length, 2)
})
test('Rapid reopen handles a delayed unlock and never recaptures while unfocused', () => {
  const { doc, lock, log, turn, mouse } = setup()
  mouse.start()
  lock(true)
  mouse.release()
  mouse.start()
  lock(false)
  turn()
  assert.equal(log.requests, 2)
  assert.equal(log.pauses, 0)
  assert.equal(log.turns.length, 1)
  doc.hasFocus = () => false
  lock(true)
  lock(false)
  mouse.start()
  turn()
  assert.equal(log.turns.length, 1)
  assert.equal(log.requests, 2)
})
