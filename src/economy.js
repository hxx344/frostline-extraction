export const items = [
  ['钛合金板', 1200, 0, 'plate'],
  ['热能电池', 1800, 0, 'battery'],
  ['光纤模块', 2400, 0, 'chip'],
  ['伺服阵列', 4200, 1, 'gear'],
  ['低温导体', 5600, 1, 'battery'],
  ['神经芯片', 8900, 2, 'chip'],
  ['反应堆晶体', 15600, 3, 'crystal'],
  ['巡逻机核心', 3200, 1, 'drone'],
]
export const mods = [
  ['扩容背包', 'pack', '每级增加 2 格物资容量', 6500],
  ['复合护甲', 'shield', '每级增加 20 点初始护盾', 8200],
  ['脉冲增幅', 'bolt', '每级增加 5 点脉冲伤害', 11000],
]
export const sum = (ids) => ids.reduce((v, i) => v + items[i][1], 0)
export function reward(tier, roll = Math.random()) {
  const pool = [
    [0, 1, 2],
    [1, 2, 3, 4],
    [4, 5, 6],
  ][tier]
  return pool[Math.floor(roll * pool.length)]
}
export function initial() {
  return {
    credits: 12000,
    stash: items.map(() => 0),
    mods: [0, 0, 0],
    log: [],
    stats: { runs: 0, wins: 0, kills: 0, value: 0 },
    settings: { quality: 1, volume: 44, sensitivity: 50, muted: false },
  }
}
export function restore(raw) {
  const d = JSON.parse(raw)
  const number = (n) => Number.isSafeInteger(n) && n >= 0
  const slots = (a, n, valid) => Array.isArray(a) && a.length === n && a.every(valid)
  const s = d?.settings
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
  const value = win ? sum(run.bag) : 0
  const record = {
    win,
    reason,
    value,
    kills: run.kills,
    seconds: Math.floor(run.elapsed),
    haul: [...run.bag],
    date: Date.now(),
  }
  if (win) for (const id of run.bag) data.stash[id]++
  data.stats.runs++
  data.stats.wins += Number(win)
  data.stats.kills += run.kills
  data.stats.value += value
  data.log.unshift(record)
  data.log.length = Math.min(30, data.log.length)
  return record
}
