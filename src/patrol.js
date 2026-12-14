import { caches, clear, dist, footPatrols, obstacles, sight } from './zone.js'

// Keep ground movement out of both structural geometry and low supply boxes.
export function walkable(x, z) {
  return clear(x, z, 0.39) && !caches.some(([u, v]) => Math.abs(x - u) < 1.07 && Math.abs(z - v) < 0.84)
}
const bounds = [
  ...obstacles.map((b) => [b.left - 0.39, b.right + 0.39, b.back - 0.39, b.front + 0.39]),
  ...caches.map(([x, z]) => [x - 1.07, x + 1.07, z - 0.84, z + 0.84]),
]
// Sweep the complete segment so a diagonal shortcut cannot clip a corner
// between samples. Check the same expanded footprints as walkable().
function segment(a, b) {
  const dx = b.x - a.x || 1e-10,
    dz = b.z - a.z || 1e-10
  for (const [x0, x1, z0, z1] of bounds) {
    const u = (x0 - a.x) / dx,
      v = (x1 - a.x) / dx,
      w = (z0 - a.z) / dz,
      q = (z1 - a.z) / dz
    const near = Math.max(0, Math.min(u, v), Math.min(w, q))
    const far = Math.min(1, Math.max(u, v), Math.max(w, q))
    if (near < far) return false
  }
  return true
}
// Lazy half-metre navigation lattice. Return just the next visible turn.
// Replan on a timer when a moving target leaves the straight path.
const stride = 169
let lanes
function lattice() {
  if (lanes) return lanes
  lanes = new Array(stride * 201)
  for (let z = -49.5; z < 50; z += 0.5)
    for (let x = -41.5; x < 42; x += 0.5) {
      if (walkable(x, z)) lanes[(z * 2 + 100) * stride + x * 2 + 84] = { x, z }
    }
  return lanes
}
export function detour(a, target) {
  const nodes = lattice(),
    prev = new Int32Array(nodes.length).fill(-1)
  const queue = []
  const base = (Math.round(a.z * 2) + 100) * stride + Math.round(a.x * 2) + 84
  for (const offset of [0, 1, -1, stride, -stride, stride - 1, stride + 1, -stride + 1, -stride - 1]) {
    const k = base + offset
    if (nodes[k] && segment(a, nodes[k])) {
      queue.push(k)
      prev[k] = k
      break
    }
  }
  if (!queue.length) return a
  let best = queue[0],
    range = Infinity
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i],
      distance = dist(nodes[k], target)
    if (distance < range) {
      best = k
      range = distance
    }
    if (range < 1.22 && segment(nodes[k], target)) {
      best = k
      break
    }
    for (const offset of [1, -1, stride, -stride]) {
      const next = k + offset
      if (!nodes[next] || prev[next] !== -1) continue
      prev[next] = k
      queue.push(next)
    }
  }
  while (prev[best] !== best && !segment(a, nodes[best])) best = prev[best]
  return nodes[best]
}
export function guards() {
  return footPatrols.map((route, i) => {
    const [x, z] = route[0],
      [tx, tz] = route[1],
      elite = i >= 4
    const max = elite ? 158 : 112
    return {
      kind: 'soldier',
      route,
      waypoint: 1,
      x,
      y: 1.42,
      z,
      i,
      elite,
      hp: max,
      max,
      yaw: Math.atan2(tx - x, tz - z),
      flash: 0,
      seen: 0,
      next: 1.5,
      step: 0,
      phase: 0,
      motion: 0,
      inquiry: 0,
      mode: 'patrol',
      repath: 0,
      glint: 0,
      alert: 0,
    }
  })
}
function walk(b, target, speed, dt, game) {
  b.repath -= dt
  if (b.repath <= 0 || !b.corner || dist(b, b.corner) < 0.027) {
    b.corner = segment(b, target) ? target : detour(b, target)
    b.repath = 0.43
  }
  const tx = b.corner.x - b.x,
    tz = b.corner.z - b.z,
    d = Math.hypot(tx, tz)
  if (d < 0.01) return false
  const turn = Math.atan2(tx, tz) - b.yaw
  b.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10)
  const step = Math.min(dt * speed, d)
  const x = b.x + (tx / d) * step,
    z = b.z + (tz / d) * step
  if (!walkable(x, z) || Math.hypot(game.p.x - x, game.p.z - z) < 0.78) {
    b.repath = 0
    return false
  }
  b.x = x
  b.z = z
  b.phase += step * 4.2
  b.step += step
  if (b.step > 0.77) {
    b.step = 0
    if (dist(b, game.p) < 11) game.emit('footfall', b)
  }
  return true
}
export function tickSoldier(game, b, dt) {
  const { p } = game
  const d = dist(p, b)
  const dot = ((p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw)) / Math.max(d, 0.01)
  b.flash = Math.max(0, b.flash - dt)
  b.glint = Math.max(0, b.glint - dt)
  b.seen = Math.max(0, b.seen - dt)
  b.inquiry = Math.max(0, b.inquiry - dt)
  const los = d < 25 && sight(b, p)
  const visible = los && (b.seen > 0 || d < 3.6 || (d < (game.crouch ? 10 : 18) && dot > 0.61))
  const audible =
    d < (game.kick > 0 ? 21 : game.running ? 13 : game.moving && !game.crouch ? 5.4 : game.search > 0 ? 5 : 0)
  b.alert = Math.min(1, Math.max(0, b.alert + dt * (visible ? 2.2 : -1.6)))
  if (visible && b.alert >= 1) b.seen = 4.4
  if ((los && b.seen) || audible) {
    b.last = { x: p.x, z: p.z }
    b.inquiry = 6.6
  }
  const old = b.mode
  b.mode =
    los && b.seen
      ? 'combat'
      : visible
        ? 'alert'
        : b.inquiry > 0
          ? 'investigate'
          : old === 'patrol'
            ? 'patrol'
            : 'return'
  if (old !== b.mode) {
    b.repath = 0
    if (b.mode === 'combat') game.emit('alert', b)
  }
  let moving = false
  if (b.mode === 'alert') {
    b.yaw = Math.atan2(p.x - b.x, p.z - b.z)
  } else if (b.mode === 'combat') {
    if (d > 8.8) moving = walk(b, b.last, 2.7, dt, game)
    b.yaw = Math.atan2(p.x - b.x, p.z - b.z)
    b.next -= dt
    if (b.next <= 0) {
      b.next = b.elite ? 1.55 : 2.08
      b.glint = 0.18
      game.launch(b, b.elite ? 15 : 12, 18)
    }
  } else {
    b.next = 1.25
    if (b.mode === 'investigate' && b.last) {
      if (dist(b, b.last) > 0.78) moving = walk(b, b.last, 2.05, dt, game)
      else b.yaw += dt * 1.67
    } else {
      const [x, z] = b.route[b.waypoint]
      if (Math.hypot(b.x - x, b.z - z) < 0.28) {
        b.waypoint = (b.waypoint + 1) % b.route.length
        b.repath = 0
        b.mode = 'patrol'
      } else moving = walk(b, { x, z }, b.mode === 'return' ? 1.84 : 1.13, dt, game)
    }
  }
  b.motion += ((moving ? 1 : 0) - b.motion) * (1 - Math.exp(-dt * 14))
}
