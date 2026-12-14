import { items, reward } from './economy.js'

// An entry belongs to one grid. Its rectangle determines both occupancy and display.
export const sizes = items.map((row) => row.slice(3, 5))
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
export class Grid {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.list = []
  }
  get ids() {
    return this.list.filter((p) => p.known).map((p) => p.id)
  }
  get used() {
    return this.list.reduce((v, p) => v + p.w * p.h, 0)
  }
  get pending() {
    return this.list.find((p) => !p.known)
  }
  fits(p, skip, swap) {
    return (
      Number.isInteger(p.x) &&
      Number.isInteger(p.y) &&
      p.x >= 0 &&
      p.y >= 0 &&
      p.x + p.w <= this.w &&
      p.y + p.h <= this.h &&
      !this.list.some((o) => o !== skip && o !== swap && overlap(o, p))
    )
  }
  find(w, h, skip) {
    for (const [a, b] of w === h
      ? [[w, h]]
      : [
          [w, h],
          [h, w],
        ]) {
      for (let y = 0; y <= this.h - b; y++)
        for (let x = 0; x <= this.w - a; x++) {
          const rect = { x, y, w: a, h: b }
          if (this.fits(rect, skip)) return rect
        }
    }
    return null
  }
  insert(id, seconds = 0) {
    const rect = this.find(...sizes[id])
    if (!rect) return null
    const entry = { ...rect, id, known: seconds === 0, seconds, left: seconds }
    this.list.push(entry)
    return entry
  }
  // Retain object identity so selections remain valid when sorting.
  sort() {
    if (this.pending) return false
    const sorted = [...this.list].sort((a, b) => b.w * b.h - a.w * a.h || items[b.id][1] - items[a.id][1])
    const next = new Grid(this.w, this.h)
    for (const p of sorted) {
      const pos = next.find(Math.max(p.w, p.h), Math.min(p.w, p.h))
      if (!pos) return false
      next.list.push(pos)
    }
    sorted.forEach((p, i) => Object.assign(p, next.list[i]))
    return true
  }
  remove(p) {
    const index = this.list.indexOf(p)
    if (index === -1 || !p.known) return false
    this.list.splice(index, 1)
    return true
  }
}

// Validate both placements before changing either grid, including a same-grid swap.
export function planMove(from, p, to, x, y, rotated = false) {
  if (!from || !p?.known || !to || !from.list.includes(p)) return null
  const pos =
    x === undefined ? to.find(p.w, p.h, p) : { x, y, w: rotated ? p.h : p.w, h: rotated ? p.w : p.h }
  if (!pos) return null
  const other = to.list.find((o) => o !== p && overlap(o, pos))
  if (!to.fits(pos, p, other)) return null
  if (!other) return { pos }
  if (!other.known) return null
  for (const [w, h] of [
    [other.w, other.h],
    [other.h, other.w],
  ]) {
    const back = { x: p.x, y: p.y, w, h }
    if (from.fits(back, p, other) && (from !== to || !overlap(back, pos))) return { pos, other, back }
  }
  return null
}
export function transfer(from, p, to, x, y, rotated = false) {
  const move = planMove(from, p, to, x, y, rotated)
  if (!move) return false
  const { pos, other, back } = move
  if (from !== to) {
    from.remove(p)
    if (other) {
      to.remove(other)
      from.list.push(other)
    }
    to.list.push(p)
  }
  Object.assign(p, pos)
  if (other) Object.assign(other, back)
  return true
}
export function rotate(grid, p) {
  if (!p?.known || p.w === p.h || !grid?.list.includes(p)) return false
  const pos = { x: Math.min(p.x, grid.w - p.h), y: Math.min(p.y, grid.h - p.w), w: p.h, h: p.w }
  if (!grid.fits(pos, p)) return false
  Object.assign(p, pos)
  return true
}
export function takeAll(source, to) {
  let count = 0
  const revealed = source.list.filter((p) => p.known).sort((a, b) => items[b.id][1] - items[a.id][1])
  for (const p of revealed) if (transfer(source, p, to)) count++
  return count
}
export function makeCache(x, z, tier, kind = 'case', ids = null) {
  const grid = new Grid(5, 4)
  const roll = () => Math.random()
  if (!ids) {
    if (kind === 'drone') ids = [7, reward(0), 10]
    else if (kind === 'soldier') ids = [8, roll() < 0.5 ? 9 : 10, reward(1)]
    else if (tier === 2) ids = [reward(1), reward(2), reward(2, 0.37 + roll() * 0.63), roll() < 0.5 ? 10 : 5]
    else if (tier === 1) ids = [reward(0), reward(1), roll() < 0.5 ? 9 : 10, reward(1)]
    else ids = [reward(0, roll() * 0.54), roll() < 0.5 ? 9 : 10, reward(0, 0.54 + roll() * 0.46)]
  }
  for (const id of ids) {
    const grade = items[id][2]
    const time = kind === 'ground' ? 0 : [0.9, 1.12, 1.36, 1.65, 2.04, 2.55][grade] + tier * 0.12
    if (!grid.insert(id, time)) grid.insert(5, 1.65)
  }
  const drop = kind !== 'case'
  return {
    x,
    z,
    y: drop ? 0.37 : 0.64,
    kind,
    tier,
    grid,
    drop,
    started: kind === 'ground',
    get open() {
      return this.grid.list.length === 0
    },
  }
}
export function investigate(box, dt) {
  const p = box?.grid.pending
  if (!p) return null
  p.left = Math.max(0, p.left - dt)
  if (p.left > 0) return null
  p.known = true
  return p
}
export function titleOf(box) {
  return {
    case: ['货运补给箱', '工程物资箱', '密封研究箱'][box.tier],
    drone: '巡逻机残骸',
    soldier: '巡逻兵背囊',
    ground: '地面物资',
  }[box.kind]
}
