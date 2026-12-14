import { clear, dist, obstacles, width, depth, bounds as area } from './zone.js'

// Build once per raid, so inactive crate sites never block moving characters.
export function groundNavigation(sites) {
  // Keep ground movement out of both structural geometry and low supply boxes.
  function walkable(x, z) {
    return (
      clear(x, z, 0.39) && !sites.some(({ x: u, z: v }) => Math.abs(x - u) < 1.07 && Math.abs(z - v) < 0.84)
    )
  }
  const bounds = [
    ...obstacles.map((b) => [b.left - 0.39, b.right + 0.39, b.back - 0.39, b.front + 0.39]),
    ...sites.map(({ x, z }) => [x - 1.07, x + 1.07, z - 0.84, z + 0.84]),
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
  // Rasterize expanded footprints, not the entire world against every wall.
  const stride = width * 2 + 1,
    count = stride * (depth * 2 + 1)
  const col = (x) => (x - area.west) * 2,
    row = (z) => (z - area.north) * 2
  const point = (k) => ({ x: area.west + (k % stride) / 2, z: area.north + Math.floor(k / stride) / 2 })
  let solid, prev, queue
  function rasterize() {
    solid = new Uint8Array(count)
    prev = new Int32Array(count)
    queue = new Int32Array(count)
    solid.fill(1, 0, stride)
    solid.fill(1, count - stride)
    for (let i = 0; i < count; i += stride) solid[i] = solid[i + stride - 1] = 1
    for (const [x0, x1, z0, z1] of bounds) {
      const left = Math.max(0, Math.floor(col(x0)) + 1),
        right = Math.min(stride, Math.ceil(col(x1)))
      for (let i = Math.max(0, Math.floor(row(z0)) + 1); i < Math.min(depth * 2, Math.ceil(row(z1))); i++)
        solid.fill(1, i * stride + left, i * stride + right)
    }
  }
  const offsets = [1, -1, stride, -stride]
  function detour(a, target) {
    if (!solid) rasterize()
    prev.fill(-1)
    let length = 0
    const base = Math.round(row(a.z)) * stride + Math.round(col(a.x))
    for (const offset of [0, ...offsets, stride - 1, stride + 1, -stride + 1, -stride - 1]) {
      const k = base + offset
      if (solid[k] === 0 && segment(a, point(k))) {
        queue[length++] = k
        prev[k] = k
        break
      }
    }
    if (!length) return a
    let best = queue[0],
      range = Infinity
    for (let i = 0; i < length; i++) {
      const k = queue[i],
        p = point(k),
        distance = dist(p, target)
      if (distance < range) {
        best = k
        range = distance
      }
      if (distance < 1.22 && (distance < 0.55 || segment(p, target))) {
        best = k
        break
      }
      for (const offset of offsets) {
        const next = k + offset
        if (solid[next] || prev[next] !== -1) continue
        prev[next] = k
        queue[length++] = next
      }
    }
    while (prev[best] !== best && !segment(a, point(best))) best = prev[best]
    return point(best)
  }
  return { walkable, segment, detour }
}
