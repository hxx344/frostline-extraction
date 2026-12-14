import {
  obstacles,
  exits,
  dist,
  start,
  sight,
  clamp,
  radius,
  bounds,
  depth,
  width,
  roads,
  cabins,
  roomAt,
  venueAt,
  destination,
} from './zone.js'
import { sum } from './economy.js'
import { titleOf } from './inventory.js'
import { extractTime, chargeTime } from './raid.js'

const PI = Math.PI,
  deg = 180 / PI
const white = '#f7fcff',
  mint = '#6affd8',
  amber = '#ff8a43',
  ice = '#88e3ff',
  red = '#ff533c',
  ink = 'rgba(7,18,29,.76)'
const danger = '#ffbc93'
export const fmt = (n) => n.toLocaleString('en-US')
export function clock(t) {
  const s = Math.ceil(Math.max(0, t))
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function line(c, x, y, xx, yy, color, w = 1) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(xx, yy)
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}
function circle(c, x, y, r, color, stroke = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, PI * 2)
  if (stroke) {
    c.strokeStyle = color
    c.lineWidth = stroke
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
function text(c, s, x, y, size = 15, color = white, align = 'left', numeric = false) {
  c.font = numeric ? '600 ' + size + 'px Raj, sans-serif' : '600 ' + size + 'px "Microsoft YaHei", sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(s, x, y)
}
function marker(c, x, y, d, col, fill = ink) {
  c.save()
  c.translate(x, y)
  c.rotate(PI / 4)
  if (fill) box(c, -d / 2, -d / 2, d, d, fill)
  c.lineWidth = 1.7
  c.strokeStyle = col
  c.strokeRect(-d / 2, -d / 2, d, d)
  c.restore()
}
function geo(c, game, s, minimap = false, sites, target = game?.waypoint) {
  const p = game?.p || { ...start, yaw: 0 }
  const { west, east, north, south } = bounds
  const nearby = (o) => !minimap || (Math.abs(o.x - p.x) < 22 + o.w / 2 && Math.abs(o.z - p.z) < 22 + o.d / 2)
  box(c, west * s, north * s, width * s, depth * s, '#102839')
  c.lineWidth = 1
  const step = minimap ? 10 : 20
  for (let i = Math.ceil(west / step) * step; i < east; i += step)
    line(c, i * s, north * s, i * s, south * s, '#94bed923')
  for (let i = Math.ceil(north / step) * step; i < south; i += step)
    line(c, west * s, i * s, east * s, i * s, '#94bed923')
  for (const [x, z, w, d] of roads) box(c, (x - w / 2) * s, (z - d / 2) * s, w * s, d * s, '#284357')
  for (const v of cabins) {
    if (!nearby(v)) continue
    const color = '#' + v.light.toString(16).padStart(6, '0')
    box(c, (v.x - v.w / 2) * s, (v.z - v.d / 2) * s, v.w * s, v.d * s, color + (v === target ? '60' : '22'))
    if (v === target) {
      c.lineWidth = minimap ? 2 : 5
      c.strokeStyle = '#8cffff'
      c.strokeRect((v.x - v.w / 2 - 1) * s, (v.z - v.d / 2 - 1) * s, (v.w + 2) * s, (v.d + 2) * s)
    }
    for (const gate of v.doors) {
      if (!gate.outer) continue
      const w = (gate.horizontal ? gate.span : 1.3) * s,
        h = (gate.horizontal ? 1.3 : gate.span) * s
      box(c, gate.x * s - w / 2, gate.z * s - h / 2, w, h, color)
    }
  }
  const tints = { rail: '#6f828c', wall: '#a0bac9', cargo: '#986249', stack: '#476079', fixture: '#385265' }
  for (const b of obstacles) {
    if (!nearby(b)) continue
    box(c, b.left * s, b.back * s, b.w * s, b.d * s, tints[b.kind] || '#486071')
    if (b.kind === 'lab') box(c, b.left * s, b.back * s, b.w * s, minimap ? 1.6 : 3, '#84a4b8')
  }
  if (!minimap)
    for (const v of cabins) {
      const color = '#' + v.light.toString(16).padStart(6, '0')
      const size = v.large ? 8.3 : 6
      box(c, (v.x - size * 0.79) * s, (v.z - size * 0.51) * s, 1.58 * size * s, size * 1.02 * s, '#07121fff')
      text(c, v.code, v.x * s, v.z * s, size * s, color, 'center', true)
    }
  for (const b of game?.boxes ?? sites) {
    if (b.open || (minimap && dist(p, b) > 16 && !game?.ping)) continue
    const r = minimap ? 4.4 : 3.82 * s
    const tint = b.tier === 2 ? '#ec9aff' : '#ffd267'
    marker(c, b.x * s, b.z * s, r, white, tint)
  }
  for (const e of exits) {
    const r = minimap ? radius : 5.8
    circle(c, e.x * s, e.z * s, r * s, '#14635e')
    circle(c, e.x * s, e.z * s, r * s, mint, minimap ? 1.35 : 3)
    text(c, e.code, e.x * s, e.z * s, minimap ? 14 : 8.8 * s, mint, 'center', true)
    if (!minimap) {
      const cx = clamp(e.x, west + 18, east - 18)
      box(c, (cx - 15.5) * s, (e.z + 6.35) * s, 31 * s, 6.8 * s, '#071624ed')
      text(c, e.title, cx * s, (e.z + 9.7) * s, 5.12 * s, mint, 'center')
    }
  }
  if (!minimap) {
    text(c, 'N ↑', (west + 8) * s, (north + 8) * s, 6.1 * s, white, 'center', true)
    line(c, (east - 29) * s, (south - 6) * s, (east - 9) * s, (south - 6) * s, '#d4effb', 4)
    text(c, '20 m', (east - 19) * s, (south - 10) * s, 4.7 * s, white, 'center', true)
  }
  if (game)
    for (const b of game.bots)
      if (b.hp > 0 && (game.ping || b.seen || b.inquiry)) {
        const radius = minimap ? 3 : s * 1.6
        if (b.kind === 'soldier')
          marker(c, b.x * s, b.z * s, radius * 1.64, amber, b.mode === 'combat' ? red : amber)
        else circle(c, b.x * s, b.z * s, radius, red)
      }
  c.save()
  c.translate(p.x * s, p.z * s)
  c.rotate(p.yaw)
  const r = minimap ? 7 : s * 3.95
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, r * 5, -PI * 0.72, -PI * 0.28)
  c.closePath()
  c.fillStyle = '#ccedff40'
  c.fill()
  c.beginPath()
  c.moveTo(0, -r * 1.24)
  c.lineTo(r, r)
  c.lineTo(0, r * 0.55)
  c.lineTo(-r, r)
  c.closePath()
  c.fillStyle = white
  c.fill()
  c.restore()
}
export function areaMap(el, game, sites, target) {
  const s = 5
  el.width = width * s
  el.height = depth * s
  const c = el.getContext('2d')
  c.translate(-bounds.west * s, -bounds.north * s)
  geo(c, game, s, false, sites, target)
}
function compass(c, p, W) {
  const heading = p.yaw * deg,
    letters = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  c.save()
  const len = Math.min(282, W * 0.195)
  for (let i = Math.floor(heading / 5) - 16; i < heading / 5 + 16; i++) {
    const n = (i * 5 + 360) % 360,
      x = W / 2 + (i * 5 - heading) * 3.72
    if (Math.abs(x - W / 2) > len) continue
    c.globalAlpha = Math.min(1, (len - Math.abs(x - W / 2)) / 58)
    if (i % 9 === 0) text(c, letters[n / 45], x, 33, 20, n === 0 ? amber : white, 'center', true)
    else if (i % 3 === 0) text(c, n, x, 33, 14, white, 'center', true)
    line(c, x, 48, x, i % 3 ? 52 : 56, white, 1.52)
  }
  line(c, W / 2, 47, W / 2, 59, amber, 3)
  c.restore()
}
function tag(c, x, y, code, label, col, sz = 13) {
  marker(c, x, y, sz, col)
  if (code) text(c, code, x, y, sz * 0.94, col, 'center', true)
  else box(c, x - 2, y - 2, 4, 4, col)
  if (label) {
    const len = 7.5 * label.length + 12
    box(c, x - len * 0.5, y + sz * 0.88, len, 18, ink)
    text(c, label, x, y + sz * 0.88 + 9, 14, white, 'center', true)
  }
}
function edge(c, x, y, w, h, color, alpha) {
  const g = c.createRadialGradient(x, y, h * 0.33, x, y, Math.hypot(x, y))
  g.addColorStop(0, 'transparent')
  g.addColorStop(1, color)
  c.globalAlpha = alpha
  box(c, 0, 0, w, h, g)
  c.globalAlpha = 1
}
export function drawHUD(el, game, scene, info) {
  const c = el.getContext('2d'),
    ratio = el.width / innerWidth
  const unit = clamp(Math.min(innerWidth / 1360, innerHeight / 760), 0.69, 1.6)
  const W = innerWidth / unit,
    H = innerHeight / unit,
    x = W / 2,
    y = H / 2
  const { p } = game
  c.setTransform(ratio * unit, 0, 0, ratio * unit, 0, 0)
  c.clearRect(0, 0, W, H)
  edge(c, x, y, W, H, '#030c1b', 0.43)
  const g = c.createLinearGradient(0, 0, 0, 93)
  g.addColorStop(0, '#031225ac')
  g.addColorStop(1, '#03122500')
  box(c, 0, 0, W, 94, g)
  if (game.hurt || game.hp < 26) {
    edge(c, x, y, W, H, '#df2218', Math.max(game.hp < 26 ? 0.52 : 0, game.hurt * 1.8))
    if (game.hurt) {
      const a = game.hurtDir - p.yaw - PI / 2
      c.beginPath()
      c.arc(x, y, 70, a - 0.37, a + 0.37)
      c.lineWidth = 5
      c.strokeStyle = red
      c.stroke()
    }
  }
  c.shadowColor = '#061428aa'
  c.shadowBlur = 3
  if (W > 700) compass(c, p, W)
  // Local overhead view keeps north up, like the full sector plan.
  const size = H < 620 || W < 760 ? 118 : 154,
    bx = 28,
    by = 27
  c.save()
  c.beginPath()
  c.rect(bx, by, size, size)
  c.clip()
  box(c, bx, by, size, size, '#07101ba1')
  const s = size / 40
  c.translate(bx + size / 2 - p.x * s, by + size / 2 - p.z * s)
  geo(c, game, s, true)
  c.restore()
  c.strokeStyle = '#c6deed99'
  c.lineWidth = 1
  c.strokeRect(bx, by, size, size)
  text(c, 'N', bx + size / 2, by + 10, 15, white, 'center', true)
  box(c, bx, by + size, size, 25, ink)
  text(c, info?.mobile ? '战区地图' : 'M   战区地图', bx + size * 0.5, by + size + 13, 13, white, 'center')
  const here = venueAt(p)
  if (here && H > 520) {
    const label = here.large ? roomAt(p, here)?.title : here.title
    box(c, bx, by + size + 27, size, 25, ink)
    text(c, here.code + '   ' + (label || here.title), bx + size / 2, by + size + 40, 13, '#93f4ff', 'center')
  }
  const rx = W - 30
  box(c, rx - 201, 27, 201, 77, ink)
  box(c, rx - 3, 27, 3, 77, amber)
  text(c, '风暴倒计时', rx - 184, 50, 14)
  text(c, clock(game.time), rx - 16, 51, 27, game.time < 60 ? red : white, 'right', true)
  text(
    c,
    game.bag.length ? '已取得物资，前往撤离点' : '搜索物资并安全撤离',
    rx - 184,
    83,
    14,
    game.bag.length ? mint : danger
  )
  const goal = game.waypoint
  if (goal) {
    const inside = here === goal
    const at = destination(goal, p, game.boxes)
    const a = Math.atan2(at.x - p.x, p.z - at.z) - p.yaw
    const distance = Math.ceil(dist(p, at))
    const compact = W < 750
    const markerX = clamp(
      x + Math.atan2(Math.sin(a), Math.cos(a)) * W * 0.26,
      compact ? 102 : 287,
      compact ? W - 102 : W - 333
    )
    const navLabel =
      goal.code + ' ' + (inside ? (at.open ? '已搜空' : '物资箱') : goal.title) + '  ' + distance + ' m'
    const y = compact ? by + size + 80 : H < 600 ? 84 : 99
    box(c, markerX - 94, y - 15, 188, 29, ink)
    text(c, navLabel, markerX, y, 13, '#93f4ff', 'center')
    c.save()
    c.translate(markerX - 80, y)
    c.rotate(a)
    c.beginPath()
    c.moveTo(0, -8)
    c.lineTo(5, 6)
    c.lineTo(0, 3)
    c.lineTo(-5, 6)
    c.closePath()
    c.fillStyle = '#74edff'
    c.fill()
    c.restore()
  }
  let lastPin
  for (const e of exits) {
    if (game.exit === e) continue
    const d = dist(p, e),
      pos = scene.project(e.x, 3.65, e.z),
      angle = Math.atan2(e.x - p.x, p.z - e.z) - p.yaw
    let xx = (pos?.[0] ?? (Math.sin(angle) < 0 ? 0 : 1)) * W,
      yy = (pos?.[1] ?? 0.44) * H
    const off = xx < 39 || xx > W - 39
    xx = clamp(xx, 39, W - 39)
    yy = off ? H * 0.43 : clamp(yy, 88, H - 144)
    if (xx < 201 && yy < by + size + 66) yy = by + size + 66
    if (xx > rx - 210 && yy < 135) yy = 135
    if (lastPin && Math.abs(lastPin[0] - xx) < 58 && Math.abs(lastPin[1] - yy) < 60)
      yy = lastPin[1] + (lastPin[1] > H * 0.58 ? -66 : 66)
    lastPin = [xx, yy]
    if (off) text(c, xx < 50 ? '‹' : '›', xx + (xx < 50 ? -24 : 24), yy, 26, mint, 'center')
    tag(c, xx, yy, e.code, Math.ceil(d) + ' m', mint, 20)
  }
  for (const b of game.boxes) {
    const d = dist(b, p)
    if (b.open || d > (game.ping ? 37 : 10) || (!game.ping && !sight(p, b))) continue
    const pos = scene.project(b.x, b.drop ? (b.base || 0) + 0.91 : 1.28, b.z)
    if (pos && game.nearby !== b)
      tag(c, pos[0] * W, pos[1] * H, '', Math.ceil(d) + ' m', b.tier === 2 ? '#ec9aff' : '#ffd267', 14)
  }
  for (const b of game.bots) {
    if (b.hp <= 0 || dist(b, p) > 45 || (!game.ping && ((!b.seen && !b.inquiry && !b.alert) || !sight(p, b))))
      continue
    const pos = scene.project(b.x, b.y + 0.79, b.z)
    if (!pos) continue
    const mx = pos[0] * W,
      my = pos[1] * H
    box(c, mx - 21, my, 42, 4, ink)
    box(c, mx - 21, my, (42 * b.hp) / b.max, 4, red)
    if (b.kind === 'soldier') {
      const label =
        (b.elite ? '重装巡逻兵' : '巡逻兵') +
        (b.mode === 'combat' ? '  !' : b.mode === 'investigate' || b.alert > 0 ? '  ?' : '')
      box(c, mx - 43, my - 25, 86, 22, ink)
      text(c, label, mx, my - 13, 13, b.mode === 'combat' ? danger : amber, 'center')
    } else if (game.ping) marker(c, mx, my - 14, 8, red, red)
  }
  const space = (game.running ? 13 : 7) + game.kick * 43
  if (game.focus < 0.72) {
    for (let i = 0; i < 4; i++) {
      const sn = Math.sin((i * PI) / 2),
        cs = Math.cos((i * PI) / 2)
      line(c, x + sn * space, y + cs * space, x + sn * (space + 7), y + cs * (space + 7), white, 1.8)
    }
  } else circle(c, x, y, 7, '#ff6a3088', 1.35)
  circle(c, x, y, 1.88, game.focus > 0.72 ? red : white)
  if (game.hit)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        line(c, x + 5 * a, y + 5 * b, x + 11 * a, y + 11 * b, game.hit > 0.17 ? red : amber, 2.4)
  let prompt = '',
    progress = 0
  if (game.exit) {
    prompt = game.bag.length
      ? '正在撤离    ' + Math.ceil(extractTime - game.extract) + ' s'
      : '先搜索至少一件物资'
    progress = game.extract / extractTime
  } else if (game.heal) {
    prompt = '正在恢复生命'
    progress = 1 - game.heal / 1.8
  } else if (game.nearby && !game.nearby.open) {
    const action = game.nearby.started ? '查看' : '搜索'
    prompt = (info.mobile ? '长按搜索   ' : '按住 F   ' + action) + titleOf(game.nearby)
    progress = game.search / game.unlockTime
  } else if (game.recharge) {
    prompt = '脉冲充能中'
    progress = 1 - game.recharge / chargeTime
  }
  if (prompt) {
    const y0 = y + H * 0.148
    box(c, x - 128, y0, 256, 40, ink)
    text(c, prompt, x, y0 + 21, 16, white, 'center')
    box(c, x - 128, y0 + 39, 256, 3, '#8293a3a1')
    box(c, x - 128, y0 + 39, 256 * progress, 3, mint)
  }
  if (info && game.elapsed < info.until) {
    box(c, x - 166, H * 0.248, 332, 34, ink)
    text(c, info.msg, x, H * 0.248 + 18, 15, info.color || white, 'center')
  }
  const y0 = H - 92
  box(c, 28, y0, 234, 66, ink)
  text(c, '+', 43, y0 + 24, 26, white, 'left', true)
  text(c, Math.ceil(game.hp), 66, y0 + 24, 26, white, 'left', true)
  text(c, '护盾  ' + game.armor, 245, y0 + 23, 14, ice, 'right')
  for (const [i, val, col] of [
    [0, game.armor / game.maxArmor, ice],
    [1, game.hp / 100, game.hp > 25 ? white : red],
    [2, game.stamina / 100, amber],
  ]) {
    box(c, 44, y0 + 38 + i * 8, 201, i === 2 ? 2 : 5, '#43515f')
    box(c, 44, y0 + 38 + i * 8, 201 * val, i === 2 ? 2 : 5, col)
  }
  box(c, 28, y0 - 34, 234, 29, ink)
  text(c, (info.mobile ? '背包  ' : 'Tab   背包  ') + game.pack.used + ' / ' + game.capacity, 42, y0 - 19, 13)
  text(c, '₡ ' + fmt(sum(game.bag)), 244, y0 - 18, 16, '#ffca74', 'right', true)
  box(c, rx - 208, y0, 208, 66, ink)
  text(c, 'P–07', rx - 190, y0 + 20, 19, white, 'left', true)
  text(c, '脉冲器', rx - 190, y0 + 44, 13, '#bed9e6')
  text(
    c,
    String(game.charge).padStart(2, '0'),
    rx - 60,
    y0 + 33,
    42,
    game.charge < 7 ? amber : white,
    'right',
    true
  )
  text(c, '/  30', rx - 15, y0 + 39, 20, '#bccdda', 'right', true)
  if (W > 890 && !info?.mobile) {
    const labels = [
      'Q   扫描' + (game.scan ? '  ' + Math.ceil(game.scan) + 's' : ''),
      'V   医疗包  ×' + game.meds,
      'R   充能',
    ]
    labels.forEach((s, i) => {
      const xx = x - 112 + i * 112
      box(c, xx - 53, H - 62, 105, 32, ink)
      text(c, s, xx, H - 45, 13, i === 0 && game.scan ? '#91a6b7' : white, 'center')
    })
  }
  c.shadowBlur = 0
}
