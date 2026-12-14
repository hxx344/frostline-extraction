export const limit = { x: 42, z: 50 }
export const start = { x: 0, z: 43 }
export const exits = [
  { x: -34, z: 1, title: '西侧缆车', code: 'A' },
  { x: 31, z: -42, title: '北翼停机坪', code: 'B' },
]
export const radius = 4.1
export const obstacles = []
export const buildings = []
export const cabins = []
function block(kind, x, z, w, d, h, color, code) {
  obstacles.push({
    kind,
    x,
    z,
    w,
    d,
    h,
    color,
    code,
    left: x - w / 2,
    right: x + w / 2,
    back: z - d / 2,
    front: z + d / 2,
  })
}
function lab(x, z, w, d, h, code, color) {
  buildings.push({ x, z, w, d, h, code, color })
  block('lab', x, z, w, d, h, color, code)
}
// Two short ends have open doorways, with a solid side wall on either side.
function hall(x, z, w, d, code, color) {
  const h = 5.7
  cabins.push({ x, z, w, d, h, code, color })
  for (const side of [-1, 1]) {
    block('wall', x + side * (w / 2 - 0.37), z, 0.74, d, h, color)
    for (const end of [-1, 1])
      block('wall', x + side * (w / 4 + 1.05), z + end * (d / 2 - 0.42), w / 2 - 2.1, 0.84, h, color)
  }
}
export const orange = 0xd45322,
  navy = 0x36546c,
  white = 0xdde6eb,
  yellow = 0xd79030
lab(-16.5, 31, 15, 13, 8.8, '07', orange)
lab(18.5, 26, 15, 14, 10.2, '03', navy)
lab(35, 38, 9, 16, 6, 'E', orange)
hall(-16, 7, 14, 17, 'H1', navy)
lab(16, 2, 14, 15, 6.8, '05', orange)
lab(-33, -16, 11, 15, 11.5, 'A', orange)
lab(-15, -18, 13, 15, 7.6, '09', white)
hall(30, -15, 13, 18, 'H2', orange)
lab(5, -26, 14, 12, 9.6, '12', navy)
lab(-19, -42, 18, 9, 6.2, 'B', navy)
lab(0, 48, 19, 4, 7, '00', white)
const freight = [
  [-6.3, 32, 3, 7, navy],
  [8.7, 22, 3, 6, orange],
  [-31, 24, 3, 8, white],
  [31, 14, 7, 3, navy],
  [-4, 12, 7, 3, orange],
  [4, -5, 3, 7, white],
  [-31, 11, 6, 3, orange],
  [-23, -6, 7, 3, navy],
  [19, -17, 3, 7, orange],
  [32, 4, 3, 7, white],
  [-7, -30, 3, 6, navy],
  [14, -38, 7, 3, orange],
  [36, -29, 7, 3, navy],
  [-34, -36, 3, 7, orange],
  [-31, 39, 7, 3, navy],
]
for (const [x, z, w, d, c] of freight) block('cargo', x, z, w, d, 2.9, c)
for (const [x, z, s = 1] of [
  [-4.6, 37.5],
  [6.4, 34.6, 2],
  [8.4, 34.6],
  [4.4, 35.8],
  [4, 25.5],
  [-7, 21, 2],
  [-20, 21],
  [-28, 29],
  [-21, 6],
  [-12, 11, 2],
  [-4.1, 6],
  [-8.5, -5],
  [-4, -15],
  [7, -13, 2],
  [16, -8],
  [27, 26, 2],
  [37, 12],
  [36, -5],
  [25.8, -16, 2],
  [34, -21],
  [-24, -30, 2],
  [0, -37],
  [23, -33],
  [18, 16],
  [-37, -29],
])
  block('crate', x, z, 2.1, 1.85, 1.55 * s, white)
for (const [x, z, w, d] of [
  [-2.7, 25, 4, 1],
  [3.6, 16, 4, 1],
  [-3, -7, 5, 1],
  [4, 39, 3.5, 1],
  [-27, 16, 1, 5],
  [-27, -4, 1, 5],
  [19, 13, 4, 1],
  [21, -28, 4, 1],
  [0, -16, 4, 1],
  [-13, -33, 5, 1],
  [25, 0, 1, 5],
])
  block('rail', x, z, w, d, 1.04, yellow)
// Choose one site per sector. The first supply case stays near the insertion point.
export const sectors = [
  { tier: 0, points: [[-2.2, 37]] },
  {
    tier: 0,
    points: [
      [-21, 19],
      [1, 18],
    ],
  },
  {
    tier: 1,
    points: [
      [-34, 28],
      [-18, 5],
    ],
  },
  {
    tier: 1,
    points: [
      [32, 23],
      [20.5, 11.5],
    ],
  },
  {
    tier: 1,
    points: [
      [-8, -7.5],
      [2, 2],
    ],
  },
  {
    tier: 1,
    points: [
      [5, -36],
      [-4, -22],
    ],
  },
  {
    tier: 2,
    points: [
      [-16, -35],
      [-28, -29],
    ],
  },
  {
    tier: 2,
    points: [
      [31, -13],
      [32, -32],
    ],
  },
]
export function rollSites(random = Math.random) {
  return sectors.map(({ tier, points }) => {
    const [x, z] = points[Math.floor(random() * points.length)]
    return { x, z, tier }
  })
}
export const patrols = [
  [
    [0.6, 19],
    [5.4, 21],
    [-2, 22],
  ],
  [
    [-27, 20],
    [-25, 12],
    [-30, 6],
  ],
  [
    [-15, 12],
    [-14, 0],
    [-18, 3],
  ],
  [
    [3, 9],
    [6, -1],
    [0, -1],
  ],
  [
    [30, 19],
    [32, 9],
    [23, 10],
  ],
  [
    [26, -9],
    [31, -9],
    [31, -19],
  ],
  [
    [-6, -19],
    [-9, -9],
    [0, -11],
  ],
  [
    [19, -23],
    [26, -32],
    [26, -38],
  ],
  [
    [-20, -29],
    [-29, -32],
    [-28, -26],
  ],
]
// Ground patrol circuits use separate navigable lanes from the flying sentinels.
export const footPatrols = [
  [
    [2.7, 29],
    [-3.1, 29],
    [-3, 27.4],
    [1.1, 27.4],
  ],
  [
    [-18, 13],
    [-15, 4],
    [-16, -3],
    [-16, 2],
    [-16, 9],
  ],
  [
    [-2, 9],
    [0, 5],
    [0, -2],
    [-2, 1],
  ],
  [
    [28, 24],
    [28, 18],
    [34, 18],
    [34, 24],
  ],
  [
    [31, -9],
    [29, -12],
    [29, -20],
    [33, -19],
    [33, -10],
  ],
  [
    [-26, -26],
    [-19, -28],
    [-19, -34],
    [-26, -34],
  ],
  [
    [16, -25],
    [19, -26],
    [24, -27],
    [24, -30],
    [16, -32],
  ],
]
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function clear(x, z, r = 0.4, y = 0) {
  return (
    Math.abs(x) <= limit.x - r &&
    Math.abs(z) <= limit.z - r &&
    !obstacles.some((b) => y < b.h && x > b.left - r && x < b.right + r && z > b.back - r && z < b.front + r)
  )
}
// Ray vs. the same solids used for walking, targeting and the tactical map.
export function wallDistance(origin, dir, max = 110) {
  for (const o of obstacles) {
    let near = 0,
      far = max
    for (const axis of ['x', 'y', 'z']) {
      const lo = axis === 'x' ? o.left : axis === 'z' ? o.back : 0
      const hi = axis === 'x' ? o.right : axis === 'z' ? o.front : o.h
      const a = (lo - origin[axis]) / (dir[axis] || 1e-10),
        b = (hi - origin[axis]) / (dir[axis] || 1e-10)
      near = Math.max(near, Math.min(a, b))
      far = Math.min(far, Math.max(a, b))
      if (near >= far) break
    }
    if (near < far) max = near
  }
  return max
}
export function sight(a, b) {
  const dir = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
  return wallDistance(a, dir, 1) === 1
}
