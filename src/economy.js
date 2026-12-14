// Stable item IDs, with name, resale value, grade, width, height and field notes.
export const items = [
  ['钛合金板', 1200, 0, 2, 1, '从货运平台拆下的耐寒复合板。'],
  ['热能电池', 1800, 0, 1, 2, '应急热源，外壳上还有凝结的霜。'],
  ['光纤模块', 2400, 1, 1, 1, '连接中继站的光缆卷。'],
  ['伺服阵列', 4200, 1, 2, 2, '维护机用的高扭矩驱动组件。'],
  ['低温导体', 5600, 2, 3, 1, '用于连接塔内超导回路的冷端。'],
  ['神经芯片', 8900, 3, 1, 1, '封装有实验性识别算法。'],
  ['反应堆晶体', 15600, 4, 1, 2, '封闭舱内生长的高纯度晶体。'],
  ['巡逻机核心', 3200, 1, 2, 2, '从巡逻机残骸回收的导航核心。'],
  ['守备铭牌', 3800, 1, 1, 1, '巡逻兵随身携带的身份凭证。'],
  ['急救包', 1600, 0, 2, 1, '使用后立即恢复 40 点生命。'],
  ['护盾电芯', 2600, 1, 1, 1, '使用后立即恢复 30 点护盾。'],
  ['星轨陀仪', 26800, 5, 2, 2, '刻着旧轨道站航线的精密仪器。'],
  ['绝缘胶带', 680, 0, 1, 1, '低温下依然柔韧的银色胶带。'],
  ['工业轴承', 950, 0, 1, 1, '前哨货梯的通用备件。'],
  ['陶瓷熔芯', 840, 0, 1, 1, '耐热陶瓷封装的电路保护件。'],
  ['冷却液', 1450, 0, 1, 2, '冰点极低，罐身有蓝色雪花。'],
  ['铜线圈', 1350, 0, 1, 1, '一卷未使用的电机绕线。'],
  ['维修终端', 4350, 1, 2, 1, '内置前哨机房维护记录。'],
  ['精密气压表', 3100, 1, 1, 1, '指针停在最后一次舱压读数。'],
  ['磁力锁', 2800, 1, 1, 1, '为室外物资柜设计的防冻锁。'],
  ['便携电源', 4600, 1, 2, 2, '适用于极地作业的储能箱。'],
  ['净化滤芯', 2950, 1, 1, 2, '独立供氧系统的替换滤芯。'],
  ['光学镜片', 5250, 2, 1, 1, '具备抗眩光镀层的特殊镜片。'],
  ['加密硬盘', 6300, 2, 2, 1, '封存着北翼试验数据。'],
  ['声呐探头', 6800, 2, 2, 1, '用来勘测冰盖下的深水通道。'],
  ['惯性仪', 7500, 2, 2, 2, '来自旧式穿梭舱的姿态仪。'],
  ['极地风速计', 5900, 2, 1, 2, '能承受风暴极值的微型气象站。'],
  ['全息记录仪', 9600, 3, 1, 2, '仍然投射着沉默的蓝色方块。'],
  ['蓝宝石光芯', 10900, 3, 1, 1, '激光通信阵列的核心材料。'],
  ['低温样本', 9800, 3, 1, 2, '来自冰盖深处的古老冰芯。'],
  ['等离子环', 12700, 3, 2, 2, '研究站的实验性储能装置。'],
  ['量子存储器', 13800, 3, 2, 2, '仍在运转的晶格存储阵列。'],
  ['白金腕表', 16400, 4, 1, 1, '表背雕有第一支考察队的编号。'],
  ['纯金锭', 19200, 4, 2, 1, '封存于研究站的贵金属储备。'],
  ['火种密钥', 20800, 4, 1, 2, '一枚形似古老钥匙的数据载体。'],
  ['微缩地球仪', 19900, 4, 2, 2, '海岸线仍是冰封以前的模样。'],
  ['飞行黑匣子', 23600, 4, 3, 2, '记录了最后一班轨道运输机的航迹。'],
  ['极光棱镜', 31800, 5, 1, 2, '能在低温下折射出七色极光。'],
  ['聚变核心', 42800, 5, 2, 2, '从试验塔回收的微型能量源。'],
  ['赤曜矿簇', 39600, 5, 2, 2, '来自冰下岩层的红色发光晶体。'],
  ['星港勋章', 35500, 5, 1, 1, '为纪念星港落成铸造的限量勋章。'],
  ['机械雪莲', 56800, 5, 2, 2, '极昼前哨的纪念品，花瓣由精密齿轮驱动。'],
]
export const rarity = ['普通', '优良', '稀有', '史诗', '传说', '至臻']
export const hues = ['#b2c1d0', '#52dc99', '#53afff', '#c488ff', '#ffbc45', '#ff5163']
export const mods = [
  ['扩容背包', 'pack', '每级增加 5 格物资容量', 6500],
  ['复合护甲', 'shield', '每级增加 20 点初始护盾', 8200],
  ['脉冲增幅', 'bolt', '每级增加 5 点脉冲伤害', 11000],
]
export const sum = (ids) => ids.reduce((v, i) => v + items[i][1], 0)
const pools = rarity.map((_, i) => items.flatMap((p, id) => (p[2] === i && id !== 7 && id !== 8 ? [id] : [])))
// Each row totals 10,000. Columns follow rarity, from common to supreme.
// Both the game and the odds report draw from the same slot definitions.
export const weights = [
  [6500, 2700, 700, 90, 10, 0],
  [3800, 3300, 2160, 640, 93, 7],
  [400, 1800, 4900, 2300, 530, 70],
]
export const recipes = {
  case: [
    ['common', 'supply', 0],
    [1, 1, 1, 'supply'],
    [2, 2, 2, 'supply'],
  ],
  soldier: ['tag', 'supply', 1],
  drone: ['core', 0, 'cell'],
  ground: [],
}
function fromGrade(grade, pick) {
  const pool = pools[grade]
  return pool[Math.floor(pick * pool.length)]
}
export function reward(slot, roll = Math.random(), pick = Math.random()) {
  if (slot === 'common') return fromGrade(0, pick)
  if (slot === 'supply') return roll < 0.5 ? 9 : 10
  if (slot === 'tag') return 8
  if (slot === 'core') return 7
  if (slot === 'cell') return 10
  let limit = 0
  for (const [grade, weight] of weights[slot].entries()) {
    limit += weight
    if (roll < limit / 10000) return fromGrade(grade, pick)
  }
  throw new RangeError('Invalid loot roll')
}
export function initial() {
  return {
    credits: 12000,
    stash: items.map(() => 0),
    mods: [0, 0, 0],
    log: [],
    stats: { runs: 0, wins: 0, kills: 0, soldiers: 0, value: 0 },
    settings: { quality: 1, volume: 44, sensitivity: 50, muted: false },
  }
}
export function restore(raw) {
  const d = JSON.parse(raw)
  const number = (n) => Number.isSafeInteger(n) && n >= 0
  const slots = (a, n, valid) => Array.isArray(a) && a.length === n && a.every(valid)
  const s = d?.settings
  if (slots(d?.stash, 8, number)) d.stash.push(...Array(items.length - 8).fill(0))
  if (d?.stats && !number(d.stats.soldiers)) d.stats.soldiers = 0
  if (
    !s ||
    !number(d.credits) ||
    !slots(d.stash, items.length, number) ||
    !slots(d.mods, mods.length, (n) => number(n) && n <= 3)
  )
    return initial()
  if (
    ![0, 1, 2].includes(s.quality) ||
    !number(s.volume) ||
    s.volume > 100 ||
    !number(s.sensitivity) ||
    s.sensitivity > 100 ||
    typeof s.muted !== 'boolean'
  )
    return initial()
  if (!['runs', 'wins', 'kills', 'value'].every((k) => number(d.stats?.[k]))) return initial()
  if (
    !Array.isArray(d.log) ||
    !d.log.every(
      (r) =>
        r &&
        [r.seconds, r.value, r.kills, r.date].every(number) &&
        Array.isArray(r.haul) &&
        r.haul.every((id) => number(id) && id < items.length)
    )
  )
    return initial()
  return d
}
export function upgrade(data, id) {
  const level = data.mods[id],
    cost = mods[id][3] * (level + 1)
  if (level >= 3 || data.credits < cost) return false
  data.credits -= cost
  data.mods[id]++
  return true
}
export function sell(data) {
  const total = data.stash.reduce((n, count, id) => n + count * items[id][1], 0)
  data.credits += total
  data.stash.fill(0)
  return total
}
export function settle(data, run, win, reason) {
  if (run.done) return
  run.done = true
  const haul = win ? run.bag : run.secure.ids
  const value = sum(haul)
  const record = {
    win,
    reason,
    value,
    kills: run.kills,
    seconds: Math.floor(run.elapsed),
    haul,
    lost: win ? 0 : run.pack.list.length,
    lostValue: win ? 0 : sum(run.pack.ids),
    soldiers: run.soldierKills,
    date: Date.now(),
  }
  for (const id of haul) data.stash[id]++
  data.stats.runs++
  data.stats.wins += Number(win)
  data.stats.kills += run.kills
  data.stats.soldiers += run.soldierKills
  data.stats.value += value
  data.log.unshift(record)
  data.log.length = Math.min(30, data.log.length)
  return record
}
