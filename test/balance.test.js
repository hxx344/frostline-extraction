import test from 'node:test'
import assert from 'node:assert/strict'
import { items, recipes, reward, weights } from '../src/economy.js'
import { makeCache } from '../src/inventory.js'
import { Raid } from '../src/raid.js'
import { rollSites, sectors, clear } from '../src/zone.js'
import { groundNavigation } from '../src/navigation.js'

test('Across all layouts only active sites block movement, with the same eight-box mix', () => {
  const [first, ...rest] = sectors
  const layouts = new Set()
  for (let mask = 0; mask < 2 ** rest.length; mask++) {
    const draws = [0, ...rest.map((_, index) => (mask & (1 << index) ? 0.75 : 0.25))]
    const sites = rollSites(() => draws.shift())
    layouts.add(JSON.stringify(sites))
    assert.deepEqual(
      sites.map((o) => o.tier),
      [0, 0, 1, 1, 1, 1, 2, 2]
    )
    assert.deepEqual([sites[0].x, sites[0].z], first.points[0])
    const nav = groundNavigation(sites)
    for (const { points } of sectors)
      for (const [x, z] of points) {
        assert.ok(clear(x, z, 0.4))
        assert.equal(nav.walkable(x, z), !sites.some((o) => o.x === x && o.z === z))
      }
  }
  assert.equal(layouts.size, 128)
})
test('Every weighted bucket is reachable and map-wide red odds stay between 4% and 6%', () => {
  const rates = weights.map((row, tier) => {
    const tally = row.map(() => 0)
    for (let i = 0; i < 10000; i++) tally[items[reward(tier, (i + 0.5) / 10000, 0.5)][2]]++
    assert.deepEqual(tally, row)
    return tally[5] / 10000
  })
  const chance = (recipe) => 1 - recipe.reduce((p, slot) => p * (1 - (rates[slot] ?? 0)), 1)
  const boxes = recipes.case.map(chance)
  assert.equal(boxes[0], 0)
  assert.ok(boxes[1] > 0.001 && boxes[1] < 0.003)
  assert.ok(boxes[2] > 0.019 && boxes[2] < 0.023)
  const all = 1 - sectors.reduce((p, s) => p * (1 - boxes[s.tier]), 1)
  assert.ok(all > 0.04 && all < 0.06)
  assert.ok(chance(recipes.soldier) < 0.001)
  assert.equal(chance(recipes.drone), 0)
})
test('All possible cargo dimensions fit without conversion to a fallback reward', () => {
  const shapes = [...new Map(items.map((p, id) => [p.slice(3, 5).join('x'), id])).values()]
  for (let tier = 0; tier < 3; tier++) {
    function visit(ids) {
      const slot = recipes.case[tier][ids.length]
      if (slot === undefined) {
        const box = makeCache(0, 0, tier, 'case', ids)
        assert.deepEqual(
          box.grid.list.map((p) => p.id),
          ids
        )
        return
      }
      const possible = slot === 'supply' ? [9, 10] : slot === 'common' ? [0, 1, 12] : shapes
      for (const id of possible) visit([...ids, id])
    }
    visit([])
  }
})
test('Search stays available through the opening case on either route and cannot be rerolled', () => {
  for (const roll of [0, 0.99]) {
    const r = new Raid(
      [0, 0, 0],
      undefined,
      rollSites(() => roll)
    )
    for (let n = 0; n < 720; n++) r.tick(0.01, n < 120 ? { KeyW: true } : n < 210 ? { KeyF: true } : {})
    assert.equal(r.browsing, true)
    assert.equal(r.armor, 40)
    const before = r.container.grid.ids
    assert.equal(before.length, 3)
    assert.equal(items[before[0]][2], 0)
    r.closeBag()
    for (let n = 0; n < 25; n++) r.tick(0.01, { KeyF: true })
    assert.deepEqual(r.container.grid.ids, before)
  }
})
