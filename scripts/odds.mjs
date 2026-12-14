import { items, rarity, recipes, reward } from '../src/economy.js'
import { sectors, footPatrols, patrols } from '../src/zone.js'
import { pathToFileURL } from 'node:url'

// Cover each possible 1/10,000 interval exactly once. Within a grade, picking
// another item changes its dimensions and value, never its grade.
const cache = new Map()
function byGrade(slot) {
  if (!cache.has(slot)) {
    const counts = rarity.map(() => 0)
    for (let i = 0; i < 10000; i++) {
      const id = reward(slot, (i + 0.5) / 10000, 0.5)
      counts[items[id][2]]++
    }
    cache.set(
      slot,
      counts.map((n) => n / 10000)
    )
  }
  return cache.get(slot)
}

function odds(slots) {
  const chances = slots.map(byGrade)
  return {
    count: slots.length,
    perItem: rarity.map((_, i) => chances.reduce((n, row) => n + row[i], 0) / slots.length),
    atLeastOne: rarity.map((_, i) => 1 - chances.reduce((n, row) => n * (1 - row[i]), 1)),
  }
}

const boxes = sectors.flatMap(({ tier }) => recipes.case[tier])
export const mapOdds = odds(boxes)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const table = {
    货运补给箱: odds(recipes.case[0]),
    工程物资箱: odds(recipes.case[1]),
    密封研究箱: odds(recipes.case[2]),
    巡逻兵背囊: odds(recipes.soldier),
    巡逻机残骸: odds(recipes.drone),
    全图物资箱: mapOdds,
    含所有敌方掉落: odds([
      ...boxes,
      ...footPatrols.flatMap(() => recipes.soldier),
      ...patrols.flatMap(() => recipes.drone),
    ]),
  }
  const row = (values) => values.map((v) => (100 * v).toFixed(4) + '%').join('  ')
  console.log('全图箱内单件平均概率，含补给品')
  console.log(rarity.join('      '))
  console.log(row(mapOdds.perItem))
  console.log('每个容器或整张地图至少出现一件的概率')
  for (const [name, result] of Object.entries(table))
    console.log(name, result.count + ' 件', row(result.atLeastOne))
}
