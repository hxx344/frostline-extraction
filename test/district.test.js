import test from 'node:test'
import assert from 'node:assert/strict'
import { cabins, clear, dist, rollSites, roomAt, venueAt, patrols, destination } from '../src/zone.js'
import { groundNavigation } from '../src/navigation.js'

test('Every hall, side room and doorway can be reached without stepping back outside', () => {
  assert.equal(cabins.length, 7)
  for (const site of cabins) {
    const gates = site.doors.filter((d) => d.outer)
    assert.equal(gates.length, 4)
    const nav = groundNavigation(site.points.map(([x, z]) => ({ x, z })))
    // Start at the north entrance and reserve both potential cache positions.
    const start = { x: site.x, z: site.z - site.d / 2 + 1 }
    assert.ok(nav.walkable(start.x, start.z))
    const queue = [start],
      seen = new Set(),
      rooms = new Set()
    for (const p of queue) {
      rooms.add(roomAt(p))
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const x = p.x + dx,
          z = p.z + dz,
          key = x + ',' + z
        if (seen.has(key) || venueAt({ x, z }) !== site || !nav.walkable(x, z)) continue
        seen.add(key)
        queue.push({ x, z })
      }
    }
    for (const r of site.rooms) assert.ok(rooms.has(r), site.code + ' ' + r.title)
    for (const door of site.doors) {
      assert.ok(clear(door.x, door.z, 1.6), site.code + ' door clearance')
      assert.ok(
        queue.some((p) => dist(p, door) < 1),
        site.code + ' isolated door'
      )
    }
  }
})

test('The guide points to the nearest exterior door and changes to the correct cache inside', () => {
  for (const sample of [0, 0.99]) {
    const boxes = rollSites(() => sample)
    for (const site of cabins) {
      const caches = boxes.filter((p) => venueAt(p) === site)
      assert.equal(caches.length, 1)
      if (site.large) assert.notEqual(roomAt(caches[0]), site.rooms[0])
      for (const gate of site.doors.filter((d) => d.outer)) {
        const offset = {
          x: gate.horizontal ? 0 : Math.sign(gate.x - site.x) * 2,
          z: gate.horizontal ? Math.sign(gate.z - site.z) * 2 : 0,
        }
        const outside = { x: gate.x + offset.x, z: gate.z + offset.z }
        const inside = { x: gate.x - offset.x, z: gate.z - offset.z }
        assert.ok(destination(site, outside, boxes) === gate)
        assert.ok(destination(site, inside, [{ ...inside, drop: true }, ...boxes]) === caches[0])
      }
    }
  }
})

test('Drones clear structural props and walls along every flight loop', () => {
  for (const route of patrols) {
    for (const [i, [x, z]] of route.entries()) {
      const [u, v] = route[(i + 1) % route.length]
      const steps = Math.ceil(Math.hypot(u - x, v - z) * 5)
      for (let step = 0; step <= steps; step++) {
        const t = step / steps
        assert.ok(clear(x + t * (u - x), z + t * (v - z), 0.64, 1.2), 'Blocked flight near ' + [x, z])
      }
    }
  }
})

test('Pathfinding works on both sides of obstacles beyond the old map bounds', () => {
  const nav = groundNavigation(rollSites(() => 0))
  for (const site of cabins.filter((v) => ['core', 'command'].includes(v.style))) {
    let from = { x: site.x, z: site.z + 12 }
    const target = { x: site.x, z: site.z - 12 }
    assert.equal(nav.segment(from, target), false)
    for (let i = 0; i < 8 && !nav.segment(from, target); i++) {
      const next = nav.detour(from, target)
      assert.ok(nav.walkable(next.x, next.z) && nav.segment(from, next))
      assert.ok(dist(from, next) > 0.1, site.code + ' stalled')
      from = next
    }
    assert.ok(nav.segment(from, target))
  }
})
