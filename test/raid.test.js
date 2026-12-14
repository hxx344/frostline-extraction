import { transfer, takeAll } from '../src/inventory.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raid, duration, maxCharge } from '../src/raid.js'
import { exits, clear, start, sectors, dist, sight, rollSites, roomAt, venueAt } from '../src/zone.js'
import { initial, restore, sell, settle, upgrade, sum } from '../src/economy.js'
function run(raid, seconds, keys = {}) {
  for (let i = 0; i < Math.round(seconds * 100); i++) raid.tick(0.01, keys)
}
function fresh(data = initial()) {
  const r = new Raid(data.mods, (event, result) => {
    if (event === 'finish') settle(data, r, result.win, result.reason)
  })
  return r
}
test('A continuous walking route can recover a case and escape with patrols active', () => {
  const data = initial(),
    r = fresh(data)
  run(r, 1.2, { KeyW: true })
  run(r, 0.4, { KeyF: true })
  run(r, 0.1)
  run(r, 0.5, { KeyF: true })
  assert.equal(r.bag.length, 0, 'search progress must reset when interrupted')
  run(r, 0.5, { KeyF: true })
  assert.ok(r.browsing)
  assert.equal(r.container.grid.ids.length, 0)
  run(r, 1.1)
  assert.equal(r.container.grid.ids.length, 1)
  assert.equal(takeAll(r.container.grid, r.pack), 1)
  r.closeBag()
  run(r, 1.2, { KeyS: true })
  // Stay on the south service road before turning north past the hangar.
  run(r, 24.7, { KeyA: true })
  run(r, 21.43, { KeyW: true })
  run(r, 1.45, { KeyD: true })
  assert.equal(r.exit, exits[0])
  run(r, 4.1)
  assert.equal(data.stats.wins, 1)
  assert.equal(data.stats.value, sum(r.bag))
  assert.equal(data.stash[r.bag[0]], 1)
  assert.deepEqual(restore(JSON.stringify(data)), data)
  const credits = data.credits
  assert.equal(sell(data), sum(r.bag))
  assert.equal(sell(data), 0)
  assert.equal(data.credits, credits + sum(r.bag))
  settle(data, r, true, 'A')
  assert.equal(data.stats.runs, 1)
})
test('A player can loot a side room, cross the command hall and extract through its north door', () => {
  const r = new Raid(
    [0, 0, 0],
    undefined,
    rollSites(() => 0)
  )
  r.bots = []
  // Begin by the south-west research case. All other movement uses normal controls.
  Object.assign(r.p, { x: 57, z: -143 })
  assert.equal(roomAt(r.p).title, '轨道档案库')
  run(r, 0.8, { KeyF: true })
  assert.equal(r.container?.tier, 2)
  run(r, 12)
  assert.ok(takeAll(r.container.grid, r.pack) > 0)
  r.closeBag()
  // Step clear of the open case, then go through the side doorway.
  run(r, 0.5, { KeyD: true })
  run(r, 0.82, { KeyW: true })
  run(r, 3.07, { KeyD: true })
  assert.equal(roomAt(r.p).title, '中央大厅')
  run(r, 7.76, { KeyW: true })
  run(r, 1.32, { KeyD: true })
  run(r, 6.73, { KeyW: true })
  assert.equal(venueAt(r.p), undefined)
  assert.equal(r.exit, exits[1])
  run(r, 4.1)
  assert.equal(r.done, true)
})
test('North pad refuses empty packs, leaving it interrupts extraction', () => {
  const r = fresh()
  r.bots = []
  Object.assign(r.p, { x: exits[1].x, z: exits[1].z })
  run(r, 5)
  assert.equal(r.extract, 0)
  r.pack.insert(1)
  run(r, 2)
  run(r, 1.05, { KeyS: true })
  assert.equal(r.extract, 0)
  run(r, 1.05, { KeyW: true })
  run(r, 2)
  assert.ok(!r.done)
  run(r, 1.75)
  assert.equal(r.done, true)
})
test('Blocked sight and pulses stop at the same solid, clear pulses destroy a drone and create a drop', () => {
  const r = fresh(),
    b = r.bots[0]
  r.bots = [b]
  r.p.x = -6
  Object.assign(b, { x: -6, y: 1.9, z: 26 })
  assert.equal(sight(r.p, b), false)
  r.fire()
  assert.equal(b.hp, b.max)
  r.p.x = 0
  Object.assign(b, { x: 0, z: 30 })
  assert.equal(sight(r.p, b), true)
  run(r, 0.65, { fire: true })
  assert.equal(r.kills, 1)
  assert.equal(r.boxes.at(-1).grid.list[0].id, 7)
  assert.ok(r.charge < maxCharge)
  r.action('KeyR')
  run(r, 1.6)
  assert.equal(r.charge, maxCharge)
})
test('Low rail blocks walking, allows a jump and does not trap its occupant', () => {
  const r = fresh()
  r.bots = []
  Object.assign(r.p, { x: 4, z: 41 })
  run(r, 0.5, { KeyW: true })
  assert.ok(r.p.z > 39.8)
  r.action('Space')
  run(r, 0.45, { KeyW: true })
  run(r, 0.51)
  assert.equal(r.p.lift, 1.04)
  run(r, 0.84, { KeyW: true })
  assert.ok(r.p.z < 38)
  assert.equal(r.p.lift, 0)
})
test('Capacity prevents accidental loss, upgrades persist and never cause overdraft', () => {
  const data = initial()
  assert.equal(upgrade(data, 0), true)
  assert.equal(upgrade(data, 0), false)
  const r = fresh(data)
  assert.equal(r.capacity, 25)
  for (let n = 0; n < 25; n++) r.pack.insert(2)
  run(r, 1.15, { KeyW: true })
  run(r, 1, { KeyF: true })
  run(r, 5)
  const source = r.container.grid
  assert.equal(source.ids.length, 3)
  assert.equal(takeAll(source, r.pack), 0)
  assert.equal(r.boxes[0].open, false)
  const item = source.list[0]
  r.pack.list.splice(0, 10)
  assert.ok(transfer(source, item, r.pack))
  assert.equal(source.ids.length, 2)
  assert.equal(transfer(source, item, r.pack), false)
  assert.equal(r.bag.length, 16)
})
test('Damage consumes shields first, medkits restore health, death and timeout forfeit loot', () => {
  const data = initial()
  const r = fresh(data)
  r.pack.insert(6)
  r.take(63, r.bots[0])
  assert.equal(r.hp, 77)
  assert.equal(r.armor, 0)
  r.action('KeyV')
  run(r, 1.9)
  assert.equal(r.hp, 100)
  assert.equal(r.meds, 2)
  r.take(120, r.bots[0])
  assert.equal(data.log[0].win, false)
  const s = fresh(data)
  s.pack.insert(2)
  s.elapsed = duration - 0.01
  run(s, 0.1)
  assert.equal(data.stats.runs, 2)
  assert.equal(data.stats.wins, 0)
  assert.equal(sell(data), 0)
})
test('Every supply point and both exits are accessible from spawn without clipping solid geometry', () => {
  // A route with every candidate site blocked also works for every subset.
  const caches = sectors.flatMap((s) => s.points)
  const queue = [start],
    seen = new Set()
  for (const p of queue) {
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const x = p.x + dx,
        z = p.z + dz,
        k = x + ',' + z
      if (
        seen.has(k) ||
        !clear(x, z, 0.41) ||
        caches.some(([a, b]) => Math.abs(a - x) < 1.06 && Math.abs(b - z) < 0.81)
      )
        continue
      seen.add(k)
      queue.push({ x, z })
    }
  }
  for (const target of [...exits, ...caches.map(([x, z]) => ({ x, z }))]) {
    assert.ok(
      queue.some((p) => dist(p, target) < 2.9 && sight({ ...p, y: 1.68 }, { ...target, y: 0.65 })),
      JSON.stringify(target)
    )
  }
})
