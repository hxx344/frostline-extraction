import * as T from 'three'
import { Forge } from './forge.js'
const metal = 0x415467,
  ice = 0xc6d2db,
  slate = 0x222f3e,
  black = 0x0b141f,
  white = 0xf2f8ff,
  orange = 0xef7524
const pi = Math.PI,
  down = [-pi / 2, 0, 0],
  horizontal = [pi / 2, 0, 0]
const ring = new T.RingGeometry(0.962, 1, 64)
const disc = new T.CircleGeometry(1, 40)
function halo(f, x, y, z, r, color) {
  f.add(ring, 'lit', color, x, y, z, down, [r, r, r])
  f.plane(x, y - 0.002, z, r * 3, r * 3, color, 'glow', down)
}
// Coordinates parallel to a wall, with positive depth facing the viewer.
function aligned(f, x, z, yaw) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    rot = [0, yaw, 0]
  const point = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v]
  return {
    box(u, y, v, w, h, d, tint, mat = 'paint') {
      f.box(...point(u, y, v), w, h, d, tint, mat, rot)
    },
    sign(u, y, v, w, h, tint, mat, code) {
      f.plane(...point(u, y, v), w, h, tint, mat, rot, code)
    },
  }
}
function wall(f, hall, b) {
  const len = b.horizontal ? b.w : b.d,
    height = b.h
  const n = Math.max(1, Math.round(len / 5.8))
  f.box(b.x, height / 2, b.z, b.w, height, b.d, 0x59697c, 'paint')
  for (const side of [0, pi]) {
    const { box, sign } = aligned(f, b.x, b.z, side + (b.horizontal ? 0 : pi / 2))
    box(0, 0.46, 0.39, len, 0.91, 0.14, slate)
    box(0, 1, 0.46, len, 0.105, 0.035, hall.light, 'lit')
    box(0, height - 0.71, 0.4, len, 1.33, 0.21, slate)
    const w = len / n
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w - len / 2
      box(u, height / 2, 0.368, w - 0.075, height - 2.3, 0.038, i % 3 === 1 ? 0x818c97 : 0xa6b0b7)
      box(u, 3.86, 0.41, w - 0.11, 0.93, 0.1, b.outer ? hall.color : metal)
      box(u - w / 2 + 0.14, height / 2, 0.5, 0.27, height, 0.33, slate, 'steel')
      box(u - w / 2 + 0.14, 1.2, 0.68, 0.22, 1.2, 0.06, orange)
      if (w > 3) {
        box(u, height - 2.1, 0.42, w - 0.76, 1.03, 0.16, black)
        box(
          u,
          height - 2.1,
          0.511,
          w - 1.04,
          0.73,
          0.03,
          i % 4 === 0 ? hall.light : metal,
          i % 4 === 0 ? 'lit' : 'steel'
        )
        if (i % 3 === 0) {
          box(u, 2.2, 0.442, 2.53, 1.46, 0.13, black)
          sign(u, 2.21, 0.52, 2.32, 1.23, white, 'display')
        } else {
          for (let j = 0; j < 4; j++) box(u, 1.92 + j * 0.19, 0.465, w - 0.99, 0.09, 0.09, metal, 'steel')
        }
      }
    }
    if (len >= 7 && b.outer) {
      const y = height > 9 ? height * 0.55 : 4.1
      const scale = height > 9 ? 4.6 : 2.6
      box(0, y, 0.72, scale + 0.62, scale + 0.35, 0.21, hall.color)
      sign(0, y, 0.835, scale, scale, white, 'letters', hall.code)
    }
  }
}
function arch(f, b, door) {
  const w = door.span,
    h = b.large ? 5.9 : 4.5
  const yaw = door.horizontal ? 0 : pi / 2
  const { box } = aligned(f, door.x, door.z, yaw)
  box(0, (h + b.h) / 2, 0, w, b.h - h, 0.76, b.color)
  for (const side of [-1, 1]) {
    box((side * w) / 2, h * 0.5, 0, 0.54, h, 1.35, slate, 'steel')
    box((side * w) / 2, 1, 0, 0.45, 2, 1.4, orange)
    box(side * (w / 2 - 0.06), 3.12, 0, 0.2, 1.84, 1.42, b.light, 'lit')
  }
  box(0, h, 0, w + 1, 0.64, 1.64, black)
  box(0, h - 0.23, 0, w - 0.25, 0.12, 1.7, b.light, 'lit')
  box(0, 0.056, 0, w, 0.01, 0.46, white, 'bands')
  for (const dir of [0, pi]) {
    const face = aligned(f, door.x, door.z, yaw + dir)
    // Numbered entrance plaques face the main hall.
    if (!door.outer && !door.horizontal && (dir === 0) === door.x < b.x) {
      const index = (door.x < b.x ? 0 : 2) + (door.z < b.z ? 0 : 1)
      face.box(0, h + 3.28, 0.51, 4.1, 3.94, 0.24, b.color)
      face.sign(0, h + 3.28, 0.64, 3.62, 3.64, white, 'letters', b.code + '-' + index)
    }
    face.sign(0, h, 0.85, w, 1.8, b.light, 'glow')
    face.box(0, h + 0.8, 0.46, w, 0.78, 0.19, slate)
    for (const side of [-1, 1])
      face.box(side * (w / 2 - 0.6), h + 0.79, 0.58, 0.92, 0.29, 0.06, b.light, 'lit')
    face.sign(0, h + 0.13, 0.844, w - 0.4, 0.21, white, 'bands')
  }
}
// Lighting strips and roof trusses reinforce the scale of the interior.
function deck(f, b) {
  const { x, z, h, w, d, light, large } = b
  f.box(x, h + 0.13, z, w + 0.6, 0.54, d + 0.55, slate)
  f.box(x, h + 0.45, z, w + 1, 0.16, d + 1, white, 'rubber')
  f.box(x, 0.02, z, w - 0.5, 0.04, d - 0.5, metal, 'paint')
  for (let u = -w / 2 + 4; u < w / 2; u += 4) f.box(x + u, 0.042, z, 0.028, 0.004, d - 0.4, black)
  for (let v = -d / 2 + 4; v < d / 2; v += 4) f.box(x, 0.042, z + v, w - 0.45, 0.004, 0.032, black)
  for (const side of [-1, 1]) {
    for (const u of large ? [3, w * 0.375] : [2.1]) {
      const xx = x + u * side
      f.box(xx, 0.047, z, 0.115, 0.005, d - 0.2, light, 'lit')
      f.box(xx + 0.23 * side, 0.047, z, 0.066, 0.005, d - 0.2, white)
      f.box(xx, h - 0.52, z, 0.54, 0.62, d, black)
      f.tube(xx + side * 0.6, h - 0.82, z, 0.21, 0.21, d - 0.15, b.color, 'steel', horizontal)
      for (let v = -d / 2 + 4; v < d / 2; v += 8) {
        f.box(xx, h - 0.98, z + v, 0.41, 0.16, 5.7, 0xe1f7ff, 'lit')
        f.plane(xx, 0.054, z + v, 6.6, 9.2, 0x7db2cc, 'glow', down)
      }
    }
    for (const end of large ? [-1, 1] : [0]) {
      const zz = z + (end * d) / 4 + side * 2
      f.box(x, 0.048, zz, w - 0.36, 0.005, 0.084, light, 'lit')
      for (let j = -w / 2 + 2; j < w / 2; j += 4)
        f.box(x + j, 0.047, zz + side * 0.35, 1.7, 0.006, 0.11, white, 'paint')
    }
  }
  const span = large ? 8 : 6
  for (let i = -d / 2 + span / 2; i < d / 2; i += span) {
    f.box(x, h - 0.42, z + i, w, 0.72, 0.39, slate)
    f.box(x, h - 1.44, z + i, w, 0.14, 0.28, b.color)
    for (let j = -w / 2 + 1.6; j < w / 2 - 1; j += 2.6)
      f.box(x + j, h - 1, z + i, 0.12, 1.48, 0.115, ice, 'steel', [
        0,
        0,
        (Math.round(j / 2.6) % 2 ? 1 : -1) * 0.82,
      ])
  }
  for (const [i, room] of b.rooms.slice(1).entries()) {
    const dir = room.z < z ? 1 : -1
    const face = aligned(f, room.x, z - dir * (d / 2 - 0.36), dir > 0 ? 0 : pi)
    face.box(0, 4.35, 1.05, 4.7, 5.2, 0.08, b.color)
    face.sign(0, 4.35, 1.12, 4.2, 4.35, white, 'letters', b.code + '-' + i)
    f.plane(room.x, 0.057, room.z, 5.2, 5.2, light, 'letters', down, b.code + '-' + i)
  }
  if (large) {
    for (const side of [-1, 1]) {
      f.box(x + side * w * 0.35, h + 1.4, z, w * 0.14, 2.15, d * 0.66, metal, 'paint')
      f.box(x + side * w * 0.35, h + 2.54, z, w * 0.15, 0.17, d * 0.67, white)
      for (let v = -2; v <= 2; v++) {
        f.tube(x + side * w * 0.35, h + 3, z + v * 7, 1.48, 1.7, 1.4, slate)
        f.tube(x + side * w * 0.35, h + 3.7, z + v * 7, 1.55, 1.55, 0.15, light, 'lit')
      }
    }
  }
}
function machinery(f, hall, b) {
  const { x, z, w, d, h, type, face } = b,
    { light, color } = hall
  f.shade(x, z, w + 3, d + 3, 0.058)
  f.box(x, 0.18, z, w, 0.27, d, black)
  if (['server', 'desk', 'locker', 'rack'].includes(type)) {
    const tall = w < d,
      len = Math.max(w, d)
    const yaw = tall ? (face * pi) / 2 : face < 0 ? pi : 0
    const depth = Math.min(w, d)
    f.box(x, h * 0.5, z, w - 0.12, h, d - 0.12, slate, 'paint')
    for (const dir of [0, pi]) {
      const { box, sign } = aligned(f, x, z, yaw + dir)
      const n = Math.max(2, Math.floor(len / 1.48)),
        step = len / n
      const y = depth / 2
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * step - len / 2
        box(u, h * 0.5, y - 0.04, step - 0.15, h - 0.41, 0.13, i % 3 === 0 ? color : metal)
        if (type === 'rack' || type === 'locker') {
          box(u, 1.8, y + 0.08, 0.08, 0.51, 0.12, ice)
          box(u, 2.42, y + 0.06, step * 0.47, 0.091, 0.053, i % 3 ? light : orange, 'lit')
          for (let j = 0; j < 4; j++) box(u, 0.57 + j * 0.15, y + 0.04, step * 0.67, 0.061, 0.07, black)
        } else {
          box(u, h * 0.56, y + 0.02, step - 0.13, h * 0.65, 0.17, black)
          sign(u, 1.82, y + 0.13, step - 0.22, 0.85, white, 'display')
          for (let j = 0; j < 4; j++) {
            box(u, 0.59 + j * 0.164, y + 0.135, step - 0.29, 0.127, 0.08, metal)
            box(u - 0.19, 0.62 + j * 0.164, y + 0.182, 0.23, 0.034, 0.03, light, 'lit')
          }
          box(u, h - 0.42, y + 0.12, 0.57, 0.09, 0.045, light, 'lit')
        }
      }
    }
    f.box(x, h, z, w + 0.06, 0.16, d + 0.06, ice)
    return
  }
  if (type === 'vessel') {
    // Suspended orbital freight pod in its maintenance cradle.
    f.box(x, 0.71, z, 5.7, 1.03, 17.5, metal)
    f.tube(x, 3.42, z, 2.18, 2.18, 13.4, ice, 'paint', horizontal, 24)
    f.tube(x, 3.42, z + 7.45, 1.02, 2.18, 1.62, slate, 'steel', horizontal, 24)
    f.tube(x, 3.42, z - 7.45, 2.18, 1.2, 1.62, orange, 'steel', horizontal, 24)
    for (const end of [-1, 1]) {
      f.tube(x, 3.42, z + end * 8.3, 1.04, 1.04, 0.21, slate, 'steel', horizontal, 24)
      const rot = [0, end === 1 ? 0 : pi, 0]
      f.add(ring, 'lit', light, x, 3.42, z + end * 8.42, rot, [0.84, 0.84, 0.84])
      f.plane(x, 3.42, z + end * 8.43, 1.05, 1.05, white, 'letters', rot, hall.code)
    }
    for (let i = -3; i <= 3; i++) {
      f.tube(
        x,
        3.42,
        z + i * 2,
        2.29,
        2.29,
        0.36,
        Math.abs(i) === 3 ? orange : slate,
        'steel',
        horizontal,
        24
      )
      f.tube(x, 3.42, z + i * 2 + 0.15, 2.31, 2.31, 0.055, light, 'lit', horizontal, 24)
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        f.box(x + u * 2.67, 2, z + v * 5.3, 0.49, 3.48, 1.1, orange)
        f.tube(x + u * 2.67, hall.h * 0.5 + 1.5, z + v * 5.3, 0.056, 0.056, hall.h - 3, black)
        f.box(x + u * 2.92, 2.8, z + v * 5.3, 0.03, 0.76, 0.24, light, 'lit')
      }
    return
  }
  const r = Math.min(w, d) * 0.48
  if (type === 'globe') {
    f.tube(x, 1, z, r, r, 1.9, metal, 'paint', null, 24)
    for (let i = 0; i < 4; i++)
      f.tube(
        x,
        0.44 + i * 0.42,
        z,
        r + 0.08,
        r + 0.08,
        0.095,
        i % 2 ? light : slate,
        i % 2 ? 'lit' : 'paint',
        null,
        32
      )
    f.add(disc, 'lit', 0x233658, x, 2, z, down, [r, r, 1])
    halo(f, x, 2.03, z, r * 0.92, 0x76f5ff)
    f.plane(x, 5, z, 14, 14, 0x5567fc, 'glow')
    for (const side of [1, -1]) {
      const face = aligned(f, x, z, side === 1 ? 0 : pi)
      face.sign(0, 1, r + 0.13, 4.6, 1.52, white, 'display')
    }
    return
  }
  const high = type === 'core'
  const end = type === 'pump' ? hall.h : h
  f.tube(x, end * 0.5, z, r * 0.85, r * 0.85, end, high ? 0x65dfff : 0x57a3af, 'lit', null, 22)
  for (let j = 0; j < 12; j++) {
    const a = (2 * pi * j) / 12
    const u = x + Math.sin(a) * r * 0.9,
      v = z + Math.cos(a) * r * 0.9
    f.tube(u, end / 2, v, r * 0.11, r * 0.11, end, j % 3 ? slate : color, 'steel', null, 8)
    f.tube(
      x + Math.sin(a) * r * 0.76,
      end / 2,
      z + Math.cos(a) * r * 0.76,
      r * 0.105,
      r * 0.105,
      end,
      0xc3faff,
      'lit',
      null,
      8
    )
  }
  for (const y of [0.5, end * 0.26, end * 0.76, end - 0.48]) {
    f.tube(x, y, z, r * 1.04, r * 1.04, Math.min(1, end * 0.12), metal, 'paint', null, 24)
    f.tube(x, y, z, r * 1.07, r * 1.07, Math.min(0.55, end * 0.09), color, 'steel', null, 24)
    f.tube(x, y, z, r * 1.08, r * 1.08, 0.105, light, 'lit', null, 24)
  }
  if (high)
    for (let i = 1; i <= 4; i++) {
      const size = 5.3 + i * 0.62
      f.tube(x, 5.1 + i * 1.65, z, size, size, 0.39, slate, 'steel', null, 32)
      f.tube(x, 5.22 + i * 1.65, z, size + 0.08, size + 0.08, 0.15, i % 2 ? light : 0x84efff, 'lit', null, 32)
    }
  halo(f, x, 0.061, z, r * 1.36, light)
  for (const s of [-1, 1]) {
    const face = aligned(f, x, z, s > 0 ? 0 : pi)
    face.sign(0, Math.min(end * 0.56, 3.6), r * 1.12, r * 2.7, end * 0.98, 0x49cdeb, 'glow')
  }
}
function hologram(site) {
  const model = new T.Group()
  const globe = new T.Mesh(
    new T.IcosahedronGeometry(3.32, 4),
    new T.MeshBasicMaterial({
      color: 0x6be5ff,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
      blending: T.AdditiveBlending,
    })
  )
  model.add(globe)
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(4.4 + i * 0.41, 0.038, 5, 80),
      new T.MeshBasicMaterial({ color: i === 1 ? 0xff9144 : 0x90dcff })
    )
    ring.rotation.set(0.9 + i * 0.37, 0.4 + i * 0.67, i * 0.5)
    model.add(ring)
  }
  model.position.set(site.x, 6.4, site.z)
  return model
}
export function buildVenue(materials, site) {
  const f = new Forge(materials)
  deck(f, site)
  for (const w of site.walls) wall(f, site, w)
  for (const door of site.doors) arch(f, site, door)
  for (const b of site.props) machinery(f, site, b)
  const group = f.finish()
  if (site.style === 'command') {
    const globe = hologram(site)
    group.userData.hologram = globe
    group.add(globe)
  }
  group.userData.venue = site
  return group
}
