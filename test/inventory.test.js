import test from 'node:test'
import assert from 'node:assert/strict'
import { Grid, rotate, transfer, takeAll, makeCache } from '../src/inventory.js'
import { initial, items, hues, restore, reward, settle, sum } from '../src/economy.js'
import { Raid } from '../src/raid.js'

function run(r, t, input = {}) {
  for (let n = 0; n < Math.round(t * 100); n++) r.tick(0.01, input)
}
test('Every item has a source and every grade has a distinct colour', () => {
  const possible = new Set()
  for (const tier of [0, 1, 2])
    for (let r = 0; r < 1001; r++)
      for (let index = 0; index < 10; index++) possible.add(reward(tier, r / 1001, index / 10))
  for (const kind of ['soldier', 'drone'])
    for (const p of makeCache(0, 0, 1, kind).grid.list) possible.add(p.id)
  assert.equal(items.length, 42)
  assert.deepEqual(
    [...possible].sort((a, b) => a - b),
    items.map((_, i) => i)
  )
  assert.equal(new Set(items.map((i) => hues[i[2]])).size, 6)
  assert.equal(new Set(items.map((i) => i[0])).size, 42)
  const c = makeCache(1, 0, 0, 'case', [0, 41])
  assert.ok(c.grid.list[0].seconds < c.grid.list[1].seconds)
})
test('The original eight-slot save retains progress after a migration', () => {
  const data = initial()
  delete data.stats.soldiers
  data.stash = [0, 3, 1, 2, 0, 1, 1, 0]
  data.mods = [3, 1, 2]
  data.credits = 75
  const updated = restore(JSON.stringify(data))
  assert.deepEqual(updated.stash.slice(0, 8), data.stash)
  assert.equal(updated.stash.length, 42)
  assert.equal(updated.credits, 75)
  assert.deepEqual(updated.mods, data.mods)
  assert.equal(updated.stats.soldiers, 0)
})
test('Revealed content is takeable mid-search, unrevealed content is locked, damage interrupts and progress resumes', () => {
  const r = new Raid([0, 0, 0])
  run(r, 1.17, { KeyW: true })
  run(r, 0.8, { KeyF: true })
  assert.equal(r.browsing, true)
  const box = r.container
  const [a, b] = box.grid.list
  const elapsed = r.elapsed,
    x = r.p.x
  run(r, 1.07, { KeyD: true, fire: true })
  assert.ok(r.elapsed > elapsed + 1)
  assert.equal(r.p.x, x)
  assert.equal(r.charge, 30)
  assert.equal(transfer(box.grid, b, r.pack), false)
  assert.ok(transfer(box.grid, a, r.pack))
  assert.ok(b.left < b.seconds && b.left > 0)
  const time = b.left
  r.take(5, r.bots[0])
  assert.ok(!r.browsing)
  run(r, 0.25)
  assert.equal(b.left, time)
  run(r, 0.21, { KeyF: true })
  assert.ok(r.browsing)
  assert.equal(r.container, box)
  run(r, time)
  assert.equal(b.known, true)
  assert.deepEqual(r.pack.ids, [a.id])
  assert.ok(box.grid.pending)
  assert.equal(takeAll(box.grid, r.pack), 1)
})
test('A full grid allows exact swaps. Overlaps, out-of-bounds and stale moves never duplicate loot', () => {
  const a = new Grid(2, 1),
    b = new Grid(2, 1)
  const x = a.insert(2),
    y = a.insert(40),
    z = b.insert(9)
  assert.equal(transfer(b, z, a, 0, 0), false)
  assert.deepEqual(a.ids, [2, 40])
  assert.ok(transfer(a, x, a, 1, 0))
  assert.deepEqual([x.x, y.x], [1, 0])
  assert.equal(transfer(a, x, b, 2, 0), false)
  assert.equal(rotate(b, z), false)
  assert.ok(a.remove(x))
  assert.ok(transfer(b, z, a, 0, 0))
  assert.equal(transfer(b, z, a, 0, 0), false)
  assert.deepEqual(b.ids, [40])
  assert.deepEqual(a.ids, [9])
})
test('Rotation fits the edge and sorting preserves value, dimensions and unique identities', () => {
  const g = new Grid(5, 4)
  const x = g.insert(4)
  assert.ok(transfer(g, x, g, 2, 3))
  assert.ok(rotate(g, x))
  assert.deepEqual([x.x, x.y, x.w, x.h], [2, 1, 1, 3])
  const before = [x, g.insert(7), g.insert(40), g.insert(29)]
  const total = sum(g.ids)
  assert.ok(g.sort())
  assert.equal(g.used, 10)
  assert.equal(sum(g.ids), total)
  assert.deepEqual(new Set(g.list), new Set(before))
  for (const p of g.list) assert.ok(g.fits(p, p))
})
test('Dropped items are recoverable and using a consumable removes exactly one instance', () => {
  const r = new Raid([0, 0, 0])
  const med = r.pack.insert(9)
  r.browse()
  assert.ok(!r.use(r.pack, med))
  assert.ok(r.drop(r.pack, med))
  const pile = r.container
  r.closeBag()
  run(r, 0.2, { KeyF: true })
  assert.equal(r.container, pile)
  assert.equal(takeAll(pile.grid, r.pack), 1)
  r.hp = 40
  assert.ok(r.use(r.pack, med))
  assert.equal(r.hp, 80)
  assert.equal(r.use(r.pack, med), false)
  assert.equal(r.pack.used, 0)
})
test('The secure compartment protects only what fits and never pays twice at extraction', () => {
  for (const win of [true, false]) {
    const r = new Raid([0, 0, 0]),
      data = initial()
    const large = r.pack.insert(41),
      tag = r.pack.insert(40)
    assert.equal(transfer(r.pack, large, r.secure), false)
    assert.ok(transfer(r.pack, tag, r.secure))
    const result = settle(data, r, win, 'test')
    assert.equal(result.lost, win ? 0 : 1)
    assert.equal(result.value, items[40][1] + (win ? items[41][1] : 0))
    assert.equal(data.stash[40], 1)
    assert.equal(data.stash[41], win ? 1 : 0)
    assert.deepEqual(restore(JSON.stringify(data)), data)
  }
})
