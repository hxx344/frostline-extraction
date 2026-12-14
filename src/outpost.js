import * as T from 'three'
import { Forge } from './forge.js'
import {
  obstacles,
  buildings,
  cabins,
  exits,
  navy,
  white,
  orange,
  yellow,
  radius,
  bounds,
  width,
  depth,
  centre,
  stacks,
  roads,
  venueAt,
  gantries,
} from './zone.js'
import { buildVenue } from './interior.js'
export const iron = 0x263343,
  dark = 0x131d26,
  silver = 0x82949e,
  cyan = 0x73faff,
  amber = 0xff872e,
  snow = 0xe3f3ff
const down = [-Math.PI / 2, 0, 0],
  flat = [0, 0, Math.PI / 2]
const pi = Math.PI
// Snow piles build up at the leeward edges of the freight yard.
function snowbanks(f) {
  let seed = 1432
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const lump = new T.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)
  const pos = lump.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const n = Math.cos(x * 9 + z * 12) * 0.067 + Math.sin(z * 23) * 0.05
    pos.setXYZ(i, x * (1 + n), y * (1.05 + n), z * (1 + n))
  }
  lump.computeVertexNormals()
  function pile(x, y, z, w, h, d) {
    f.add(lump, 'drift', 0xf2f8fe, x, y - 0.019, z, [0, rnd() * 0.35 - 0.18, 0], [w, h, d])
  }
  for (const b of obstacles) {
    const { x, z, w, d, h, kind } = b
    if (!['lab', 'cargo', 'crate'].includes(kind)) continue
    for (const k of [-1, 1]) {
      const n = Math.floor((w + d) / 4) + 1
      for (let j = 0; j < n; j++) {
        const u = 0.5 + (j / n) * 0.5
        const r = 0.47 + rnd() * 0.87
        const ht = (kind === 'lab' ? 0.33 : 0.18) * r
        pile(x + w * (0.5 - rnd()), 0, z + k * d * 0.5, r * 1.82, ht, r * 0.76)
        pile(x + k * w * 0.5, 0, z + d * (0.5 - rnd()), r * 0.67, ht * 0.91, r * 1.9)
        if (kind !== 'lab')
          pile(
            x + k * w * 0.36,
            h + 0.035,
            z + (u - 0.7) * d,
            Math.min(r, w * 0.22),
            ht * 0.63,
            Math.min(0.72 * r, d * 0.21)
          )
      }
    }
  }
  for (let i = 0; i < 680; i++) {
    const x = bounds.west + rnd() * width,
      z = bounds.north + rnd() * depth
    if (venueAt({ x, z })) continue
    pile(x, 0, z, rnd() * 1.76 + 0.34, 0.03 + rnd() * 0.05, rnd() * 0.3 + 0.19)
  }
}
function facade(f, b) {
  const { x, z, w, d, h, code, color } = b
  const top = h + 0.38
  f.box(x, h / 2, z, w, h, d, 0x9faeb4, 'paint')
  f.box(x, 0.53, z, w + 0.2, 1.06, d + 0.2, iron, 'paint')
  f.box(x, h - 0.42, z, w + 0.3, 0.68, d + 0.3, color, 'paint')
  f.box(x, h + 0.08, z, w + 0.64, 0.32, d + 0.7, iron)
  f.box(x, h + 0.27, z, w + 0.74, 0.18, d + 0.8, snow, 'rubber')
  f.shade(x, z, w + 7, d + 7)
  for (let side = 0; side < 4; side++) {
    const yaw = side * pi * 0.5,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    const len = side % 2 ? d : w,
      edge = (side % 2 ? w : d) / 2
    const inset = (u, v) => [x + u * c + (edge + v) * s, z - u * s + (edge + v) * c]
    function panel(u, y, v, width, height, depth, tint, mat = 'steel', ang = 0) {
      const [xx, zz] = inset(u, v)
      f.box(xx, y, zz, width, height, depth, tint, mat, [0, yaw, ang, 'YXZ'])
    }
    function sign(u, y, v, width, height, tint, mat, name) {
      const [xx, zz] = inset(u, v)
      f.plane(xx, y, zz, width, height, tint, mat, [0, yaw, 0], name)
    }
    const n = Math.round(len / 3.45)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * len) / n - len * 0.5
      panel(u, h * 0.43 + 0.42, 0.02, len / n - 0.08, h * 0.78, 0.18, i === 0 ? color : 0xb1bbc1, 'paint')
      panel(u, h * 0.17, 0.12, len / n - 0.1, 0.31, 0.12, iron)
      panel(u, h - 0.91, 0.16, len / n - 0.12, 0.59, 0.22, 0x122331)
      for (let j = 0; j < 4; j++)
        panel(
          u + ((0.5 + j - 2) * len) / n / 4,
          h - 0.91,
          0.283,
          len / n / 4 - 0.08,
          0.35,
          0.028,
          (i + j * side) % 6 === 0 ? 0xffc787 : 0x4a6679,
          (i + j * side) % 6 === 0 ? 'lit' : 'steel'
        )
      panel(u - len / n / 2, h * 0.48, 0.14, 0.18, h * 0.95, 0.4, iron)
      panel(u - len / n / 2, h * 0.37, 0.36, 0.083, h * 0.65, 0.04, silver)
      if (i && i === n - 1) {
        panel(u, h * 0.52, 0.15, len / n - 0.67, 1.72, 0.19, iron)
        for (let m = 0; m < 8; m++)
          panel(u, h * 0.52 - 0.7 + 0.2 * m, 0.3, len / n - 0.68, 0.075, 0.24, silver, 'steel')
      }
    }
    const tag = -len / 2 + (len / n) * 0.5
    sign(
      tag,
      h * 0.53,
      0.4,
      Math.min(3, (len / n) * 0.87),
      Math.min(3.15, h * 0.5),
      0xffffff,
      'letters',
      code
    )
    if (side % 2 === 0 && len >= 12) {
      panel(0, 1.94, 0.14, 4.35, 3.95, 0.12, iron, 'paint')
      for (let j = 0; j < 14; j++) panel(0, 0.14 + j * 0.25, 0.24, 3.8, 0.23, 0.09, 0x4a5963, 'paint')
      for (const k of [-1, 1]) {
        panel(k * 2.23, 2, 0.11, 0.34, 4, 0.58, iron)
        panel(k * 2.23, 1.04, 0.41, 0.26, 1.76, 0.08, orange)
        panel(k * 2.23, 2.87, 0.41, 0.15, 0.83, 0.09, amber, 'lit')
      }
      panel(0, 4.25, 0.18, 5.4, 0.72, 1.1, iron)
      panel(0, 4.39, 0.75, 5.2, 0.23, 0.025, white, 'bands')
      panel(0, 4, 0.75, 2.73, 0.081, 0.08, 0xffe1a1, 'lit')
      sign(0, 4, 0.81, 5, 1.1, 0xff9c42, 'glow')
    }
    // Tie plates and paired angled struts at the edges of each module
    for (const k of [-1, 1]) {
      const u = k * (len / 2 - 0.79)
      panel(u, 1.47, 0.2, 0.69, 2.94, 0.49, dark, 'paint')
      panel(u, 0.25, 0.47, 0.64, 0.23, 0.09, white, 'bands')
      panel(u, h * 0.51, 0.42, 0.12, h * 0.62, 0.12, silver)
      panel(u - k * 0.72, h - 2.25, 0.48, 0.26, 3.25, 0.27, iron, 'steel', -k * 0.52)
      panel(u - k * 1.42, h - 0.925, 0.51, 0.89, 0.24, 0.36, iron)
      panel(u, h * 0.48, 0.49, 0.13, 1.32, 0.095, amber, 'lit')
      sign(u, h * 0.48, 0.59, 0.86, 2.6, 0xff7c36, 'glow')
    }
    panel(0, top + 0.81, 0, len, 0.072, 0.065, silver)
    for (let i = 0; i <= n; i++) panel((i * len) / n - len / 2, top + 0.4, 0, 0.064, 0.8, 0.064, iron)
    for (let i = 0; i < 2; i++) {
      const u = len * 0.5 - 0.55 - i * 0.34
      panel(u, h * 0.51, 0.34, 0.26, h, 0.32, i === 0 ? orange : dark)
      for (let j = 1; j <= 4; j++) panel(u, (h * j) / 5, 0.34, 0.32, 0.15, 0.41, silver)
    }
  }
  // HVAC plant, communication masts and beacon
  f.box(x, top + 0.72, z, w * 0.48, 1.44, d * 0.52, navy, 'paint')
  f.box(x, top + 1.49, z, w * 0.5, 0.14, d * 0.53, snow)
  for (let i = 0; i < 3; i++) {
    const xx = x + w * 0.29,
      zz = z - 1.7 + i * 1.7
    f.tube(xx, top + 1, zz, 0.58, 0.6, 2, silver, 'paint')
    f.tube(xx, top + 2, zz, 0.68, 0.65, 0.35, iron)
  }
  const mx = x - w * 0.31
  f.tube(mx, top + 2, z, 0.06, 0.18, 4.6, iron)
  f.tube(mx, top + 4.4, z, 0.075, 0.09, 0.31, 0xff421c, 'lit')
  f.plane(mx, top + 4.4, z, 1.5, 1.5, 0xff4811, 'glow')
  for (let j = 0; j < 4; j++) f.box(mx, top + 3 - j * 0.43, z, 1 + j * 0.25, 0.08, 0.1, dark)
}
function cargo(f, b) {
  const { x, z, w, d, h, color } = b
  f.shade(x, z, w + 3, d + 3)
  f.box(x, h / 2, z, w, h, d, color, 'paint')
  f.box(x, h + 0.036, z, w + 0.04, 0.08, d + 0.04, snow, 'rubber')
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      f.box(x + (s * (w - 0.16)) / 2, h * 0.5, z + (t * (d - 0.16)) / 2, 0.24, h, 0.24, iron)
      f.box(x + (s * (w - 0.3)) / 2, h * 0.5, z + (t * (d - 0.16)) / 2, 0.12, h * 0.75, 0.26, silver)
    }
    for (let i = 0; i < 15; i++) {
      const u = (i - 7) * 0.42
      if (w > d) f.box(x + u, h * 0.5, z + (d * s) / 2, 0.16, h - 0.34, 0.16, color, 'paint')
      else f.box(x + (w * s) / 2, h * 0.5, z + u, 0.16, h - 0.34, 0.15, color, 'paint')
    }
    for (const t of [-1, 1]) {
      if (w > d) f.box(x + (s * w) / 2, h * 0.5, z + t * 0.54, 0.18, h - 0.1, 0.08, silver)
      else f.box(x + t * 0.54, h * 0.5, z + (s * d) / 2, 0.082, h - 0.1, 0.19, silver)
      f.box(x, h * 0.5 + t * (h * 0.5 - 0.11), z, w + 0.13, 0.19, d + 0.12, iron)
    }
    const a = w > d ? (pi / 2) * s : s === 1 ? 0 : pi
    f.plane(x + s * w * 0.51, 1.5, z, 1.16, 1.12, 0xffffff, 'letters', [0, (s * pi) / 2, 0], '07')
    f.plane(
      x + Math.sin(a) * (w * 0.5 + 0.14),
      h - 0.38,
      z + Math.cos(a) * (d * 0.5 + 0.14),
      1.38,
      0.23,
      0xffffff,
      'bands',
      [0, a, 0]
    )
  }
}
function crate(f, b) {
  const { x, z, w, d, h } = b
  f.shade(x, z, w + 2, d + 2)
  for (let k = 0; k < h / 1.55; k++) {
    const y = 0.78 + 1.55 * k
    f.box(x, y, z, w, 1.52, d, 0x7b8a91, 'paint', null, 0.065)
    for (const s of [-1, 1]) {
      f.box(x, y + s * 0.66, z, w + 0.026, 0.15, d + 0.03, iron)
      f.box(x + s * 0.68, y, z, 0.15, 1.56, d + 0.048, iron)
      f.box(x + s * 0.68, y + 0.36, z, 0.098, 0.22, d + 0.06, yellow)
      f.box(x, y, z + s * d * 0.5, 0.96, 0.4, 0.035, iron, 'paint')
      f.box(x, y, z + s * d * 0.51, 0.49, 0.06, 0.045, amber, 'lit')
    }
    for (const s of [-1, 1]) {
      f.plane(x, y, z + s * (d / 2 + 0.045), 1.33, 0.36, amber, 'glow', [0, s > 0 ? 0 : pi, 0])
      f.box(x + s * w * 0.5, y, z, 0.055, 0.43, 0.92, iron, 'paint')
      f.box(x + s * w * 0.51, y, z, 0.065, 0.06, 0.51, amber, 'lit')
      f.plane(x + s * (w / 2 + 0.058), y, z, 1.46, 0.54, amber, 'glow', [0, (s * pi) / 2, 0])
    }
    f.box(x, y + 0.755, z, w - 0.1, 0.04, d - 0.1, snow)
  }
}
function rail(f, b) {
  const { x, z, w, d } = b
  f.box(x, 0.48, z, w, 0.92, d, 0x808b8c, 'paint')
  f.box(x, 0.93, z, w, 0.22, d, white, 'bands')
  f.box(x, 1.05, z, w, 0.04, d, snow)
  for (const k of [-1, 1]) {
    const xx = x + (w > d ? k * (w / 2 - 0.24) : 0),
      zz = z + (d > w ? k * (d / 2 - 0.24) : 0)
    f.box(xx, 0.51, zz, w > d ? 0.215 : 1.1, 1.09, d > w ? 0.215 : 1.1, iron)
    f.box(xx, 0.75, zz, w > d ? 0.218 : 1.11, 0.11, d > w ? 0.218 : 1.11, amber, 'lit')
  }
  f.shade(x, z, w + 2, d + 2)
}
function tower(f, x, z, h) {
  f.tube(x, h * 0.41, z, 2.4, 3.8, h * 0.82, 0x778791, 'paint', null, 16)
  for (let i = 0; i <= 6; i++) {
    const r = 3.98 - 0.19 * i
    f.tube(x, h * (0.1 + i * 0.11), z, r, r, 0.45, i % 3 === 0 ? orange : iron, 'steel', null, 16)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    f.bar(
      [x + Math.cos(a) * 4.4, 0, z + Math.sin(a) * 4.4],
      [x + Math.cos(a) * 2.6, h * 0.82, z + Math.sin(a) * 2.6],
      0.24,
      iron
    )
  }
  f.tube(x, h * 0.87, z, 1.78, 2.44, h * 0.19, iron, 'paint')
  for (let i = 0; i < 3; i++)
    f.tube(x, h * (0.91 + 0.035 * i), z, 2, 2, 0.4, i === 2 ? 0xff8844 : orange, i === 2 ? 'lit' : 'steel')
  f.tube(x, h, z, 2.24, 2.28, 0.55, silver)
}
function cable(f, a, b, sag) {
  let last = a
  for (let j = 1; j <= 12; j++) {
    const t = j / 12,
      p = a.map((v, i) => v + (b[i] - v) * t)
    p[1] -= 4 * sag * t * (1 - t)
    f.bar(last, p, 0.036, dark, 'rubber', 5)
    last = p
  }
}
function frame(f, x, z, width, h) {
  for (const k of [-1, 1]) {
    const xx = x + (k * width) / 2
    f.box(xx, h / 2, z, 0.55, h, 1.16, iron, 'paint')
    f.bar([xx, h - 3, z], [xx - 2.5 * k, h, z], 0.22, silver)
  }
  for (let i = 0; i < 2; i++)
    f.tube(x, h + i * 0.54, z, 0.18, 0.18, width, i === 0 ? orange : iron, 'steel', flat)
  f.box(x, h - 0.36, z, width, 0.26, 1.3, iron)
  f.box(x, h + 0.91, z, width, 0.13, 1.3, snow)
  for (let j = 0; j < width; j++)
    f.box(x - width / 2 + j + 0.5, h + 0.23, z + 0.64, 0.105, 1.58, 0.1, navy, 'steel', [
      0,
      0,
      j % 2 ? 0.72 : -0.72,
    ])
  f.box(x, h - 0.55, z, 3, 0.09, 0.24, 0xffc581, 'lit')
}
function pad(f, e) {
  const { x, z, code } = e
  const mint = 0x4bffca
  f.add(new T.RingGeometry(radius - 0.13, radius, 64), 'lit', mint, x, 0.045, z, down)
  f.add(new T.RingGeometry(3.65, 3.7, 64), 'lit', mint, x, 0.05, z, down)
  f.box(x, 0.012, z, 7.5, 0.028, 7.5, 0x587379, 'paint')
  for (const s of [-1, 1]) {
    f.box(x + 4.6 * s, 2, z - 4.7, 0.57, 4, 0.59, iron)
    f.box(x + 4.6 * s, 2, z - 4.7, 0.59, 3.32, 0.6, mint, 'lit')
    f.plane(x + 4.6 * s, 2, z - 4.32, 2, 6, mint, 'glow')
  }
  f.box(x, 4, z - 4.7, 9.86, 0.52, 0.78, iron)
  f.box(x, 4.22, z - 4.7, 9.86, 0.09, 0.85, mint, 'lit')
  f.plane(x, 0.056, z, 3.9, 3.9, 0xffffff, 'letters', down, code === 'A' ? 'A1' : 'B2')
  f.tube(x, 0.08, z, 0.4, 0.4, 0.02, mint, 'lit')
}
export function outpost(m) {
  const f = new Forge(m),
    group = new T.Group()
  function flush() {
    group.add(f.finish())
  }
  f.plane(centre.x, 0, centre.z, width + 12, depth + 12, 0xd6e9f3, 'ground', down)
  snowbanks(f)
  flush()
  for (const side of [-1, 1]) {
    for (const b of buildings) if ((b.x < 0 ? -1 : 1) === side) facade(f, b)
    for (const b of obstacles) {
      if ((b.x < 0 ? -1 : 1) !== side) continue
      if (b.kind === 'cargo') cargo(f, b)
      if (b.kind === 'crate') crate(f, b)
      if (b.kind === 'rail') rail(f, b)
    }
    flush()
  }
  for (const site of cabins) group.add(buildVenue(m, site))
  for (const e of exits) pad(f, e)
  for (const [x, z, w, h] of gantries) frame(f, x, z, w, h)
  for (let i = 0; i < 3; i++) {
    cable(f, [-10, 10.8, 27 + i * 0.6], [15, 12.4, 22 + i], 2.3 + i * 0.39)
    cable(f, [-37, 12, -17 + i], [-15, 9, 8 + i], 2.4)
    cable(f, [15, 7.7, 6 + i], [35, 11, 37 + i], 3 + i * 0.4)
  }
  for (const [x, z, h] of stacks) tower(f, x, z, h)
  for (let i = 0; i < 4; i++) {
    const h = i % 2 ? depth / 2 : width / 2
    const side = i < 2 ? 1 : -1
    const X = (u) => centre.x + (i % 2 ? (width / 2 + 0.34) * side : u),
      Z = (u) => centre.z + (i % 2 ? u : (depth / 2 + 0.34) * side)
    f.box(X(0), 0.48, Z(0), i % 2 ? 0.68 : 2 * h, 1, i % 2 ? 2 * h : 0.68, navy, 'paint')
    f.bar([X(-h), 1.37, Z(-h)], [X(h), 1.37, Z(h)], 0.067, orange)
    for (let j = -h; j <= h; j += 4) {
      f.box(X(j), 0.73, Z(j), 0.29, 1.54, 0.29, iron)
      if ((j + h) % 16 === 0) f.box(X(j), 1.54, Z(j), 0.26, 0.12, 0.26, amber, 'lit')
    }
  }
  // Snow-dusted roads and overhead utilities tie the separate yards together.
  for (const [x, z, w, d] of roads) {
    const across = w > d
    const len = Math.max(w, d)
    f.plane(x, across ? 0.006 : 0.004, z, w, d, 0x869dad, 'paint', down)
    for (const side of [-1, 1]) {
      const shift = (Math.min(w, d) / 2 - 0.41) * side
      f.plane(
        x + (across ? 0 : shift),
        0.009,
        z + (across ? shift : 0),
        across ? len : 0.115,
        across ? 0.115 : len,
        0xffbe52,
        'rubber',
        down
      )
    }
    for (let j = -len / 2 + 2; j < len / 2; j += 6) {
      f.plane(
        x + (across ? j : 0),
        0.011,
        z + (across ? 0 : j),
        across ? 3 : 0.12,
        across ? 0.12 : 3,
        0xc9d4d6,
        'rubber',
        down
      )
    }
  }
  for (const side of [-1, 1]) {
    for (const x of [side * 40.5, side * 51.5]) {
      for (const [z, end] of [
        [32, -55],
        [-55, -89],
        [-89, -127],
        [-127, -203],
      ]) {
        cable(f, [x, 9.1, z], [x, 9.1, end], 3)
        cable(f, [x, 8.5, z], [x, 8.5, end], 3.5)
      }
    }
  }
  // Service road inlaid markings and grilles
  for (const side of [-1, 1]) {
    for (let i = -4; i < 12; i++) {
      const z = i * 3.8
      f.plane(2.48 * side, 0.012, z, 0.12, 3.38, 0xeead53, 'steel', down)
      f.plane(2.72 * side, 0.012, z, 0.032, 3.38, 0xecf5ff, 'steel', down)
      if (i % 4 === 1) {
        f.plane(3.14 * side, 0.012, z, 0.42, 2, iron, 'steel', down)
        for (let j = 0; j < 12; j++)
          f.plane(3.14 * side, 0.017, z + j * 0.16 - 0.89, 0.44, 0.062, silver, 'steel', down)
      }
    }
  }
  for (const z of [30, 40, -12]) {
    for (const i of [-1, 1])
      f.box(i * 0.49, 0.019, z, 0.186, 0.009, 1.37, 0xf5e2ad, 'steel', [0, -i * 0.83, 0])
  }
  flush()
  return group
}
