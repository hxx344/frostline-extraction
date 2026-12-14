import { clear, dist, obstacles } from './zone.js'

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
  function detour(a, target) {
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

  return { walkable, segment, detour }
}
