import test from 'node:test'
import assert from 'node:assert/strict'
import { Raid } from '../src/raid.js'
import { tickSoldier } from '../src/patrol.js'
import { sight, dist, exits, rollSites } from '../src/zone.js'
function setup() {
  const r = new Raid([0, 0, 0])
  const guard = r.bots.find((b) => b.kind === 'soldier')
  r.bots = [guard]
  return { r, guard }
}
test('All seven infantry patrols complete a loop on foot without clipping scenery', () => {
  for (const sample of [0, 0.99]) {
    const r = new Raid(
      [0, 0, 0],
      undefined,
      rollSites(() => sample)
    )
    // Keep the player out of view so combat cannot interrupt a circuit.
    Object.assign(r.p, { x: exits[1].x, z: exits[1].z })
    const guards = r.bots.filter((b) => b.kind === 'soldier')
    assert.equal(guards.length, 7)
    assert.equal(r.bots.length - guards.length, 9)
    for (const b of guards) {
      const stops = new Set()
      for (let i = 0; i < 4000 && stops.size < b.route.length; i++) {
        const target = b.waypoint
        tickSoldier(r, b, 0.025)
        if (b.waypoint !== target) stops.add(target)
        assert.ok(r.nav.walkable(b.x, b.z))
      }
      assert.equal(stops.size, b.route.length, 'Incomplete circuit ' + b.i)
    }
  }
})
test('A guard investigates a noise around solid cover and returns when the trail goes cold', () => {
  const { r, guard: b } = setup()
  Object.assign(b, { x: -4, z: 31, yaw: -Math.PI / 2 })
  Object.assign(r.p, { x: -8.4, z: 31 })
  assert.ok(r.nav.walkable(r.p.x, r.p.z))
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
    assert.ok(r.nav.walkable(b.x, b.z))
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
  for (let i = 0; i < 120; i++) {
    r.p.yaw = Math.atan2(b.x - r.p.x, r.p.z - b.z)
    r.tick(0.01, { fire: true })
  }
  assert.equal(r.kills, 1)
  assert.equal(r.soldierKills, 1)
  assert.equal(r.boxes.length, before + 1)
  const pack = r.boxes.at(-1)
  assert.equal(pack.kind, 'soldier')
  assert.equal(pack.grid.ids.length, 0)
  assert.equal(pack.grid.list[0].id, 8)
})

test('A nearby ally checks the last report, never a live player marker through walls', () => {
  const r = new Raid([0, 0, 0])
  const drone = r.bots[0]
  const [near, other] = r.bots.filter((b) => b.kind === 'soldier')
  r.bots = [drone, near, other]
  Object.assign(drone, { x: 0, z: 34 })
  Object.assign(near, { x: -8.4, z: 31 })
  Object.assign(other, { x: -8.4, z: 26 })
  r.tick(0.01, {})
  assert.ok(near.inquiry > 0)
  assert.equal(other.inquiry, 0)
  const report = { ...near.last }
  Object.assign(r.p, { x: 36, z: -3 })
  for (let i = 0; i < 80; i++) r.tick(0.01, {})
  assert.deepEqual(near.last, report)
  assert.equal(near.mode, 'investigate')
  assert.equal(r.shots.length, 0)
})
test('Patrol units change position, warn before contact, and apply pressure to an idle player', () => {
  const times = []
  for (const [kind, i] of [
    ['soldier', 0],
    ['soldier', 5],
    ['drone', 4],
  ]) {
    const r = new Raid([0, 0, 0])
    const b = r.bots.find((b) => b.kind === kind && b.i === i)
    r.bots = [b]
    Object.assign(b, { x: 0, z: 35, yaw: 0 })
    let first = 0,
      moved = 0
    for (let n = 0; n < 1500 && !r.done; n++) {
      r.tick(0.01, {})
      if (!first && r.armor < 40) first = r.elapsed
      if (n < 300) moved = Math.max(moved, Math.abs(b.x))
      if (kind === 'soldier') assert.ok(r.nav.walkable(b.x, b.z))
    }
    assert.ok(first > 0.7 && first < 1.6)
    assert.ok(moved > 0.8)
    assert.equal(r.hp, 0)
    times.push(r.elapsed)
  }
  assert.ok(times[1] + 2 < times[0])
})
test('Breaking contact cancels new pulses even while a unit remembers the player', () => {
  for (const kind of ['soldier', 'drone']) {
    const r = new Raid([0, 0, 0])
    const b = r.bots.find((b) => b.kind === kind)
    r.bots = [b]
    Object.assign(b, { x: -6, z: 26, yaw: 0, seen: 5, next: 0.01, last: { x: -6, z: 26 } })
    r.p.x = -6
    for (let i = 0; i < 50; i++) {
      r.tick(0.01, {})
      assert.equal(sight(b, r.p), false)
      assert.equal(r.shots.length, 0)
    }
  }
})
