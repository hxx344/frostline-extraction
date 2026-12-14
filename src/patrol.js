import { dist, footPatrols, sight } from './zone.js'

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
      next: elite ? 0.53 : 0.76,
      side: i % 2 ? 1 : -1,
      shift: 0,
      sidestep: 0,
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
  const { segment, detour, walkable } = game.nav
  b.repath -= dt
  if (b.repath <= 0 || !b.corner || (b.corner !== target && dist(b, b.corner) < 0.027 && !b.stuck)) {
    b.corner = segment(b, target) ? target : detour(b, target)
    b.repath = 0.36
    b.stuck = dist(b, b.corner) < 0.01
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
  stride(b, x, z, game)
  return true
}
function stride(b, x, z, game) {
  const step = Math.hypot(x - b.x, z - b.z)
  b.x = x
  b.z = z
  b.phase += step * 4.2
  b.step += step
  if (b.step > 0.77) {
    b.step = 0
    if (dist(b, game.p) < 11) game.emit('footfall', b)
  }
}
// In combat, change position while facing the player. Never step through a
// blocked corner, move off the map, or use a position the unit cannot see from.
function reposition(game, b, dt, d) {
  if (d < 0.05) return false
  b.shift -= dt
  if (b.shift <= 0) {
    b.shift = 0.96 + (b.i % 3) * 0.17 + 0.12 * Math.cos(b.phase)
    b.side *= -1
  }
  const { p, nav } = game
  const ux = (p.x - b.x) / d,
    uz = (p.z - b.z) / d
  const speed = (b.elite ? 2.65 : 2.04) * dt
  const radial = d < 3.5 ? -0.64 : d > 6.7 ? 0.28 : 0
  for (const side of [b.side, -b.side]) {
    const x = b.x + speed * (ux * radial + uz * side)
    const z = b.z + speed * (uz * radial - ux * side)
    const next = { x, y: b.y, z }
    if (!nav.walkable(x, z) || !nav.segment(b, next) || !sight(next, p)) continue
    if (game.bots.some((o) => o !== b && o.kind === 'soldier' && o.hp > 0 && dist(next, o) < 0.85)) continue
    b.side = side
    b.sidestep = side
    stride(b, x, z, game)
    return true
  }
  return false
}
export function tickSoldier(game, b, dt) {
  const { p } = game
  const d = dist(p, b)
  const dot = ((p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw)) / Math.max(d, 0.01)
  b.flash = Math.max(0, b.flash - dt)
  b.glint = Math.max(0, b.glint - dt)
  b.seen = Math.max(0, b.seen - dt)
  b.inquiry = Math.max(0, b.inquiry - dt)
  const los = d < (b.elite ? 29 : 26) && sight(b, p)
  const visible = los && (b.seen > 0 || d < 3.8 || (d < (game.crouch ? 11 : b.elite ? 22 : 19) && dot > 0.52))
  const rummaging = game.search > 0 || (game.browsing && game.container?.grid.pending)
  const audible =
    d < (game.kick > 0 ? 21 : game.running ? 13 : game.moving && !game.crouch ? 6 : rummaging ? 6.5 : 0)
  b.alert = Math.min(1, Math.max(0, b.alert + dt * (visible ? (b.elite ? 4.4 : 3.1) : -1.55)))
  if (visible && b.alert >= 1) b.seen = 5.2
  if ((los && b.seen) || audible) {
    b.last = { x: p.x, z: p.z }
    b.inquiry = 7.5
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
    if (b.mode === 'combat') {
      game.emit('alert', b)
      game.reportContact(b)
    }
  }
  let moving = false
  b.sidestep = 0
  if (b.mode === 'alert') {
    b.yaw = Math.atan2(p.x - b.x, p.z - b.z)
  } else if (b.mode === 'combat') {
    if (d > 9.3) moving = walk(b, b.last, b.elite ? 3.75 : 3.25, dt, game)
    else moving = reposition(game, b, dt, d)
    b.yaw = Math.atan2(p.x - b.x, p.z - b.z)
    b.next -= dt
    if (b.next <= 0 && sight(b, p)) {
      b.next = b.elite ? 1.02 : 1.32
      b.glint = 0.18
      game.launch(b, b.elite ? 21 : 17, b.elite ? 27 : 23)
    }
  } else {
    // A short break in contact should not reset the entire wind-up.
    b.next = b.inquiry ? Math.max(0.32, b.next - dt) : b.elite ? 0.53 : 0.76
    if (b.mode === 'investigate' && b.last) {
      if (dist(b, b.last) > 0.78) moving = walk(b, b.last, b.elite ? 3.35 : 2.85, dt, game)
      else b.yaw += dt * 1.67
    } else {
      const [x, z] = b.route[b.waypoint]
      if (Math.hypot(b.x - x, b.z - z) < 0.28) {
        b.waypoint = (b.waypoint + 1) % b.route.length
        b.repath = 0
        b.mode = 'patrol'
      } else moving = walk(b, { x, z }, b.mode === 'return' ? 2.35 : 1.32, dt, game)
    }
  }
  b.motion += ((moving ? 1 : 0) - b.motion) * (1 - Math.exp(-dt * 14))
}
