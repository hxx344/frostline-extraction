import test from 'node:test'
import assert from 'node:assert/strict'
import { Raid } from '../src/raid.js'
import { walkable, tickSoldier } from '../src/patrol.js'
import { sight, dist } from '../src/zone.js'
function setup() {
  const r = new Raid([0, 0, 0])
  const guard = r.bots.find((b) => b.kind === 'soldier')
  r.bots = [guard]
  return { r, guard }
}
test('All seven infantry patrols complete a loop on foot without clipping scenery', () => {
  const r = new Raid([0, 0, 0])
  const guards = r.bots.filter((b) => b.kind === 'soldier')
  assert.equal(guards.length, 7)
  assert.equal(r.bots.length - guards.length, 9)
  for (const b of guards) {
    const stops = new Set()
    for (let i = 0; i < 2300; i++) {
      tickSoldier(r, b, 0.025)
      stops.add(b.waypoint)
      assert.ok(walkable(b.x, b.z))
    }
    assert.equal(stops.size, b.route.length, 'Incomplete circuit ' + b.i)
  }
})
test('A guard investigates a noise around solid cover and returns when the trail goes cold', () => {
  const { r, guard: b } = setup()
  Object.assign(b, { x: -4, z: 31, yaw: -Math.PI / 2 })
  Object.assign(r.p, { x: -8.4, z: 31 })
  assert.ok(walkable(r.p.x, r.p.z))
  assert.equal(sight(b, r.p), false)
  r.kick = 0.1
  tickSoldier(r, b, 0.02)
  assert.equal(b.mode, 'investigate')
  assert.equal(r.shots.length, 0)
  r.kick = 0
  Object.assign(r.p, { x: 36, z: 4 })
  let nearest = Infinity
  for (let i = 0; i < 1600; i++) {
    tickSoldier(r, b, 0.02)
    assert.ok(walkable(b.x, b.z))
    nearest = Math.min(nearest, dist(b, { x: -8.4, z: 31 }))
  }
  assert.ok(nearest < 1.2)
  assert.equal(b.mode, 'patrol')
  assert.equal(r.shots.length, 0)
})
test('Facing a visible player triggers combat, incoming damage interrupts the open bag', () => {
  const { r, guard: b } = setup()
  Object.assign(b, { x: 0, z: 36, yaw: 0 })
  r.browse()
  for (let i = 0; i < 360; i++) r.tick(0.01, {})
  assert.equal(b.mode, 'combat')
  assert.ok(r.armor < 40)
  assert.ok(!r.browsing)
})
test('A downed guard leaves one searchable pack and retains its separate result count', () => {
  const { r, guard: b } = setup()
  Object.assign(b, { x: 0, z: 36, yaw: 0, mode: 'combat', seen: 3 })
  r.p.pitch = -0.045
  const before = r.boxes.length
  for (let i = 0; i < 120; i++) r.tick(0.01, { fire: true })
  assert.equal(r.kills, 1)
  assert.equal(r.soldierKills, 1)
  assert.equal(r.boxes.length, before + 1)
  const pack = r.boxes.at(-1)
  assert.equal(pack.kind, 'soldier')
  assert.equal(pack.grid.ids.length, 0)
  assert.equal(pack.grid.list[0].id, 8)
})
