// The original freight yard remains at the south end of the expanded ice shelf.
export const bounds = { west: -126, east: 126, north: -236, south: 64 }
export const width = bounds.east - bounds.west,
  depth = bounds.south - bounds.north
export const centre = { x: (bounds.east + bounds.west) / 2, z: (bounds.south + bounds.north) / 2 }
export const start = { x: 0, z: 43 }
export const exits = [
  { x: -114, z: -62, title: '西侧缆车', code: 'A' },
  { x: 81, z: -218, title: '北翼停机坪', code: 'B' },
]
export const radius = 4.1
export const obstacles = []
export const buildings = []
export const cabins = []
export const orange = 0xd45322,
  navy = 0x36546c,
  white = 0xdde6eb,
  yellow = 0xd79030
function block(kind, x, z, w, d, h, color, code) {
  const b = {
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
  }
  obstacles.push(b)
  return b
}
function lab(x, z, w, d, h, code, color) {
  buildings.push(block('lab', x, z, w, d, h, color, code))
}

// Every opening, fixture and room is shared by the renderer, navigation and map.
function venue(code, title, style, x, z, w, d, h, color, light, tier, wingNames = []) {
  const large = wingNames.length > 0,
    flip = cabins.length % 2 ? 1 : -1,
    split = w * 0.245
  const site = {
    code,
    title,
    style,
    x,
    z,
    w,
    d,
    h,
    color,
    light,
    tier,
    large,
    split,
    flip,
    doors: [],
    walls: [],
    rooms: [],
    props: [],
  }
  cabins.push(site)
  // A run goes along X when horizontal. Gaps are measured from its centre.
  function run(px, pz, length, horizontal, outer, gaps) {
    const pos = (u) => [x + px + (horizontal ? u : 0), z + pz + (horizontal ? 0 : u)]
    const part = (lo, hi) => {
      if (hi - lo < 0.01) return
      const size = hi - lo
      const wall = block(
        'wall',
        ...pos((hi + lo) / 2),
        horizontal ? size : 0.72,
        horizontal ? 0.72 : size,
        h,
        outer ? color : navy
      )
      wall.outer = outer
      wall.horizontal = horizontal
      site.walls.push(wall)
    }
    let edge = -length * 0.5
    for (const [at, span] of gaps) {
      part(edge, at - span / 2)
      const [dx, dz] = pos(at)
      site.doors.push({ x: dx, z: dz, span, horizontal, outer })
      edge = at + span / 2
    }
    part(edge, length / 2)
  }
  function furnish(type, px, pz, fw, fd, fh, face = 1) {
    const item = block('fixture', x + px, z + pz, fw, fd, fh, color)
    Object.assign(item, { type, face })
    site.props.push(item)
  }
  site.rooms.push({ x, z, w: large ? split * 2 : w, d, title: large ? '中央大厅' : title })
  for (const side of [-1, 1]) {
    run(0, side * (d / 2 - 0.36), w, true, true, [[0, large ? 8 : 5.4]])
    run(side * (w / 2 - 0.36), 0, d, false, true, [[large ? (side * flip * d) / 4 : 0, large ? 6 : 4.6]])
    if (large) {
      run(side * split, 0, d, false, false, [
        [-d / 4, 8],
        [d / 4, 8],
      ])
      const wing = w / 2 - split,
        mid = side * (w / 2 + split) * 0.5
      run(mid, 0, wing, true, false, [[0, 5.6]])
      for (const end of [-1, 1]) {
        const index = site.rooms.length - 1
        site.rooms.push({ x: x + mid, z: z + (end * d) / 4, w: wing, d: d / 2, title: wingNames[index] })
        furnish(
          (index + cabins.length) % 2 ? 'server' : 'desk',
          side * (w / 2 - 2.8),
          end * (d / 4 + 7),
          2.65,
          6,
          3.1,
          -side
        )
        furnish(index % 2 ? 'locker' : 'rack', side * (split + 4.9), end * 6, 6, 2.5, 3.2, end)
        furnish(
          style === 'lab' ? 'pod' : 'rack',
          side * (split + 4.3),
          end * (d / 2 - 3.2),
          4.6,
          2.5,
          2.8,
          -end
        )
      }
      if (style === 'hangar') furnish('vessel', side * 8.6, 0, 6, 18, 5.8)
      if (style === 'pump') furnish('pump', side * 8.4, -side * 4, 6.2, 6.2, 10)
      if (style === 'lab') for (const k of [-1, 1]) furnish('pod', side * 8, k * 6.1, 5, 4.6, 5.2)
      if (style === 'command') furnish('server', side * 11, 0, 2, 10, 4, -side)
    } else {
      furnish(side === 1 ? 'locker' : 'rack', side * 6.4, side * 5.8, 5.2, 2.25, 2.9, -side)
    }
  }
  if (style === 'core') furnish('core', 0, 0, 9, 9, h)
  if (style === 'command') furnish('globe', 0, 0, 8, 8, 2.1)
  site.points = [-1, 1].map((s) => [
    x + s * (large ? w * 0.375 : 6.4),
    z + (large ? flip * s * (d / 4 + 5) : -s * 5.8),
  ])
  return site
}
export function venueAt(p) {
  return cabins.find((v) => Math.abs(v.x - p.x) < v.w / 2 && Math.abs(v.z - p.z) < v.d / 2)
}
// The map and HUD measure to the same entrance, then the live cache inside.
export function destination(site, p, boxes) {
  if (venueAt(p) === site) {
    const cache = boxes?.find((b) => !b.drop && venueAt(b) === site)
    if (cache) return cache
  }
  return site.doors.filter((d) => d.outer).reduce((a, b) => (dist(p, a) <= dist(p, b) ? a : b))
}
export function roomAt(p, site = venueAt(p)) {
  return site?.rooms.find((r) => Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.z - r.z) <= r.d / 2)
}
venue('H1', '西部回收站', 'depot', -16, 7, 22, 22, 8, navy, 0x67ecff, 0)
venue('H2', '东部转运厅', 'depot', 35, -16, 24, 22, 8.8, orange, 0xffb154, 1)
venue('D1', '远征机库', 'hangar', -82, -6, 60, 64, 14, 0xbb6929, 0xffb04c, 1, [
  '载具工坊',
  '零件库',
  '调度室',
  '检修大厅',
])
venue('P2', '深井泵站', 'pump', 82, -6, 60, 64, 13, 0x14716e, 0x45ffcd, 1, [
  '水处理室',
  '调压舱',
  '监控大厅',
  '蓄能间',
])
venue('E3', '聚变电站', 'core', 0, -92, 68, 64, 17, 0xb74424, 0xff8745, 1, [
  '配电大厅',
  '热交换室',
  '冷却舱',
  '能源调度室',
])
venue('C4', '低温实验室', 'lab', -81, -166, 64, 64, 12, 0x276392, 0x62ddff, 2, [
  '样本库',
  '制冷车间',
  '分析大厅',
  '气密舱',
])
venue('O5', '星港指挥部', 'command', 81, -166, 64, 64, 15, 0x55489a, 0xae99ff, 2, [
  '卫星通信室',
  '轨道档案库',
  '指挥大厅',
  '导航机房',
])
lab(-16.5, 31, 15, 13, 8.8, '07', orange)
lab(18.5, 26, 15, 14, 10.2, '03', navy)
lab(35, 38, 9, 16, 6, 'E', orange)
lab(15, 4, 13, 13, 6.8, '05', orange)
lab(-33, -16, 11, 15, 11.5, 'A', orange)
lab(-15, -18, 13, 15, 7.6, '09', white)
lab(5, -26, 14, 12, 9.6, '12', navy)
lab(-19, -42, 18, 9, 6.2, 'B', navy)
lab(0, 48, 19, 4, 7, '00', white)
const freight = [
  [-6.3, 32, 3, 7, navy],
  [8.7, 22, 3, 6, orange],
  [-31, 24, 3, 8, white],
  [31, 14, 7, 3, navy],
  [-2.5, 12, 3, 5, orange],
  [4, -5, 3, 7, white],
  [-33, 12, 6, 3, orange],
  [-22, -7.5, 7, 3, navy],
  [19, -17, 3, 7, orange],
  [29, 4, 3, 7, white],
  [-7, -30, 3, 6, navy],
  [14, -38, 7, 3, orange],
  [36, -32, 7, 3, navy],
  [-34, -36, 3, 7, orange],
  [-31, 39, 7, 3, navy],
]
for (const [x, z, w, d, c] of freight) block('cargo', x, z, w, d, 2.9, c)
for (const [x, z, s = 1] of [
  [-4.6, 37.5],
  [6.4, 34.6, 2],
  [8.7, 34.6],
  [4.15, 35.8],
  [4, 25.5],
  [-7, 21, 2],
  [-20, 21],
  [-28, 29],
  [-8.5, -5],
  [-4, -15],
  [7, -13, 2],
  [16, -8],
  [27.25, 26, 2],
  [37, 12],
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
  [19, 13, 4, 1],
  [21, -28, 4, 1],
  [0, -16, 4, 1],
  [-13, -33, 5, 1],
])
  block('rail', x, z, w, d, 1.04, yellow)
// Service compounds between the main buildings. Elevated conduits span the roads.
for (const side of [-1, 1]) {
  const n = side < 0 ? 0 : 1
  lab(side * 88, -68, 20, 16, 11, 'R' + n, navy)
  lab(side * 64, -106, 22, 19, 8.7, 'M' + n, orange)
  lab(side * 24, -162, 21, 25, 13, 'F' + n, white)
  lab(side * 28, -212, 34, 15, 8.5, 'S' + n, navy)
  lab(side * 94, 53, 29, 12, 7.6, 'V' + n, white)
  for (const [x, z, isWide] of [
    [58, 32, 1],
    [76, 36, 0],
    [108, 37, 1],
    [57, -51, 0],
    [64, -67, 0],
    [77, -87, 1],
    [94, -86, 1],
    [111, -106, 0],
    [95, -119, 1],
    [44, -127, 0],
    [26, -138, 1],
    [9, -150, 0],
    [24, -187, 1],
    [97, -219, 0],
    [50, -214, 0],
    [14, -229, 1],
  ]) {
    block('cargo', side * x, z, isWide ? 7 : 3, isWide ? 3 : 7, 2.9, (x + n) % 2 ? orange : navy)
    block('crate', side * (x + 5.5), z + 4.2, 2.1, 1.85, 1.55 * ((x % 2) + 1), white)
  }
  for (const [x, z, w, d] of [
    [33, 50, 4, 1],
    [36, -49, 5, 1],
    [65, 33, 6, 1],
    [111, -46, 7, 1],
    [104, -71, 1, 7],
    [51, -77, 6, 1],
    [68, -124, 7, 1],
    [109, -128, 5, 1],
    [10, -132, 6, 1],
    [7, -178, 1, 7],
    [54, -227, 8, 1],
    [100, -208, 1, 7],
  ]) {
    block('rail', side * x, z, w, d, 1.04, yellow)
  }
}
export const stacks = [
  [-63, -78, 28],
  [62, -78, 23],
  [-97, -102, 33],
  [99, -103, 38],
  [-88, -100, 24],
  [88, -103, 29],
  [-15, -189, 25],
  [14, -186, 34],
  [-112, -221, 37],
  [-87, -223, 29],
  [-138, -16, 36],
  [145, 13, 32],
  [14, 84, 37],
  [24, 84, 28],
  [-74, 83, 26],
  [-36, -253, 51],
  [65, -258, 43],
]
for (const [x, z, h] of stacks)
  if (x > bounds.west && x < bounds.east && z > bounds.north && z < bounds.south)
    block('stack', x, z, 8.6, 8.6, h, navy)
export const gantries = [[0, -19, 12.6, 7.4]]
for (const side of [-1, 1]) for (const z of [32, -55, -89, -127, -203]) gantries.push([side * 46, z, 11, 8.6])
for (const z of [-56, -130, -193]) gantries.push([0, z, 13, 8])
for (const side of [-1, 1]) {
  for (const [x, z, w, h] of gantries) block('column', x + (side * w) / 2, z, 0.55, 1.16, h, navy)
  for (const e of exits) block('column', e.x + side * 4.6, e.z - 4.7, 0.59, 0.6, 4, navy)
}
export const roads = [
  [-46, -84, 8, 302],
  [46, -84, 8, 302],
  [0, -188, 8, 96],
  [0, 42, 250, 7],
  [0, -53, 250, 8],
  [0, -91, 250, 8],
  [0, -126, 250, 7],
  [0, -204, 250, 7],
  [-82, -47, 7, 18],
  [82, -47, 7, 18],
  [81, -216, 7, 36],
  [-81, -216, 7, 36],
]
export const sectors = [
  { tier: 0, points: [[-2.2, 37]] },
  ...cabins.map(({ tier, points }) => ({ tier, points })),
]
export function rollSites(random = Math.random) {
  return sectors.map(({ tier, points }) => {
    const [x, z] = points[Math.floor(random() * points.length)]
    return { x, z, tier }
  })
}
// Ground loops pass through wide interior gates and avoid both candidate positions.
function loop(site, points) {
  const { x, z } = cabins[site]
  return points.map(([u, v]) => [x + u, z + v])
}
export const patrols = [
  [
    [0.6, 19],
    [5.4, 21],
    [-2, 22],
  ],
  [
    [-32, 32],
    [-38, 23],
    [-34, 18],
    [-38, 25],
  ],
  [
    [0, 9],
    [4, 3],
    [0, -2],
    [-1, 5],
  ],
  [
    [32, 19],
    [39, 20],
    [41, 11],
    [41, 16],
  ],
  loop(2, [
    [0, -22],
    [0, -4],
    [0, 21],
    [0, 9],
  ]),
  loop(3, [
    [0, 21],
    [0, 0],
    [0, -22],
    [0, -3],
  ]),
  loop(4, [
    [-10, -10],
    [10, -10],
    [10, 10],
    [-10, 10],
  ]),
  loop(5, [
    [0, -19],
    [0, -1],
    [0, 18],
    [0, 2],
  ]),
  loop(6, [
    [-9, -16],
    [9, -16],
    [9, 16],
    [-9, 16],
  ]),
]
export const footPatrols = [
  [
    [2.7, 29],
    [-3.1, 29],
    [-3, 27.4],
    [1.1, 27.4],
  ],
  loop(0, [
    [0, 8],
    [-2, 2],
    [0, -9],
    [2, -3],
  ]),
  loop(1, [
    [9, 0],
    [2, -2],
    [-9, 0],
    [0, 3],
  ]),
  loop(2, [
    [-23, -14],
    [-8, -16],
    [4, -16],
    [22, -14],
    [2, -15],
    [-10, -17],
  ]),
  loop(3, [
    [-23, 15],
    [-8, 16],
    [4, 15],
    [21, 17],
    [3, 16],
    [-10, 15],
  ]),
  loop(5, [
    [23, -14],
    [9, -16],
    [-6, -16],
    [-23, -14],
    [-10, -16],
    [8, -16],
  ]),
  loop(6, [
    [-23, 15],
    [-8, 16],
    [4, 16],
    [23, 15],
    [0, 17],
    [-9, 16],
  ]),
]
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function clear(x, z, r = 0.4, y = 0) {
  return (
    x >= bounds.west + r &&
    x <= bounds.east - r &&
    z >= bounds.north + r &&
    z <= bounds.south - r &&
    !obstacles.some((b) => y < b.h && x > b.left - r && x < b.right + r && z > b.back - r && z < b.front + r)
  )
}
// Ray vs. the same solids used for walking, targeting and the tactical map.
export function wallDistance(origin, dir, max = 110) {
  const x = origin.x + dir.x * max,
    z = origin.z + dir.z * max
  const x0 = Math.min(x, origin.x),
    x1 = Math.max(x, origin.x),
    z0 = Math.min(z, origin.z),
    z1 = Math.max(z, origin.z)
  for (const o of obstacles) {
    if (o.right < x0 || o.left > x1 || o.front < z0 || o.back > z1) continue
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
