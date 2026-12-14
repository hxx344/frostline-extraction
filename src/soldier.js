import * as T from 'three'
import { Forge } from './forge.js'

// Original "embers" outpost garrison. Articulated parts share geometry across instances.
export function armorRig(m, elite = false) {
  const fabric = 0x242f39,
    shell = elite ? 0x433f50 : 0xb1bcbf,
    accent = elite ? 0xffae26 : 0xc73c21
  const dark = 0x141d26,
    trim = 0x667684,
    light = elite ? 0xff9c35 : 0xff4734
  const f = new Forge(m),
    root = new T.Group()
  function piece(parent, name, x, y, z) {
    const g = f.finish(false)
    g.name = name
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const round = (x, y, z, w, h, d, c, r = 0.02, rot = null, mat = 'paint') =>
    f.box(x, y, z, w, h, d, c, mat, rot, r)
  const torso = new T.Group()
  root.add(torso)
  torso.name = 'spine'
  // Belt, harness, insulated jacket and segmented chest armour
  round(0, 0.016, 0, 0.355, 0.19, 0.264, fabric, 0.067)
  round(0, 0.094, 0, 0.415, 0.089, 0.308, dark)
  round(0, 0.095, 0.16, 0.109, 0.061, 0.018, trim, 0.009)
  round(0, 0.265, 0, 0.38, 0.34, 0.265, fabric, 0.062)
  round(0, 0.434, 0, 0.472, 0.286, 0.282, dark, 0.083)
  round(0, 0.412, 0.088, 0.417, 0.249, 0.174, shell, 0.038)
  round(0, 0.41, 0.173, 0.275, 0.16, 0.02, fabric, 0.011)
  round(0, 0.46, 0.19, 0.164, 0.027, 0.015, light, 0.006, null, 'lit')
  f.plane(0, 0.46, 0.21, 0.53, 0.21, light, 'glow')
  f.tube(0, 0.575, 0, 0.17, 0.186, 0.108, dark, 'paint', null, 14)
  f.tube(0, 0.62, 0, 0.182, 0.17, 0.062, accent, 'paint', null, 14)
  round(0, 0.363, -0.18, 0.393, 0.493, 0.177, fabric, 0.047)
  round(0, 0.389, -0.261, 0.32, 0.38, 0.076, shell)
  round(0, 0.457, -0.302, 0.096, 0.225, 0.025, accent)
  round(0, 0.46, -0.32, 0.027, 0.16, 0.009, light, 0.004, null, 'lit')
  f.bar([0.12, 0.5, -0.23], [0.19, 0.89, -0.27], 0.009, dark)
  for (const side of [-1, 1]) {
    round(side * 0.162, 0.478, 0.154, 0.052, 0.226, 0.059, dark, 0.014, [0, 0, side * -0.17])
    round(side * 0.165, 0.525, 0.181, 0.053, 0.043, 0.024, trim, 0.003)
    round(side * 0.217, 0.066, 0.015, 0.112, 0.155, 0.175, fabric)
    round(side * 0.217, 0.093, 0.1, 0.121, 0.071, 0.031, trim, 0.012)
    round(side * 0.202, 0.34, -0.215, 0.061, 0.326, 0.085, dark)
    for (let i = 0; i < 2; i++) {
      round(side * (0.054 + i * 0.103), 0.262, 0.143, 0.097, 0.137, 0.09, dark, 0.012)
      round(side * (0.054 + i * 0.103), 0.278, 0.187, 0.085, 0.07, 0.016, trim, 0.007)
    }
  }
  piece(torso, 'harness', 0, 0, 0)
  // Full-face pressure hood with a luminous wrap-around visor
  round(0, 0.017, 0, 0.286, 0.308, 0.314, shell, 0.083)
  round(0, 0.046, 0.099, 0.279, 0.135, 0.149, dark, 0.048)
  round(0, 0.046, 0.162, 0.234, 0.071, 0.047, light, 0.023, null, 'lit')
  round(0, 0.069, 0.181, 0.173, 0.009, 0.016, 0xffefcb, 0.004, null, 'lit')
  f.plane(0, 0.052, 0.194, 0.42, 0.136, light, 'glow')
  round(0, 0.123, 0.066, 0.295, 0.065, 0.228, shell, 0.031)
  round(0, 0.167, -0.008, 0.063, 0.028, 0.223, accent, 0.01)
  round(0, -0.067, 0.112, 0.153, 0.124, 0.098, dark, 0.03)
  for (let i = 0; i < 3; i++) round(0, -0.05 - i * 0.021, 0.163, 0.111, 0.009, 0.008, trim, 0.003)
  for (const s of [-1, 1]) {
    round(s * 0.14, 0.008, -0.01, 0.054, 0.145, 0.102, dark)
    round(s * 0.165, 0.027, -0.01, 0.023, 0.076, 0.07, accent)
    round(s * 0.08, -0.064, 0.119, 0.054, 0.085, 0.065, trim, 0.013, [0, 0, s * -0.39])
  }
  piece(torso, 'hood', 0, 0.763, 0.032)
  for (const s of [-1, 1]) {
    round(0, -0.146, 0, 0.142, 0.318, 0.162, fabric, 0.048)
    round(0, -0.056, 0, 0.179, 0.162, 0.211, accent, 0.048)
    round(s * 0.059, -0.063, 0, 0.099, 0.159, 0.202, shell, 0.038, [0, 0, 0.15 * s])
    round(s * 0.107, -0.054, 0, 0.016, 0.048, 0.142, accent, 0.005)
    round(0, -0.237, 0, 0.154, 0.046, 0.168, dark)
    const upper = piece(torso, 'upper' + s, 0.293 * s, 0.497, 0)
    round(0, -0.129, 0, 0.147, 0.258, 0.159, shell, 0.046)
    round(0, -0.033, 0, 0.133, 0.119, 0.133, dark, 0.044)
    round(0, -0.25, 0, 0.13, 0.086, 0.124, dark, 0.021)
    round(0, -0.317, 0.017, 0.12, 0.142, 0.136, fabric, 0.044)
    // Wrist-mounted fictional emitter
    if (s === 1) {
      round(0.074, -0.157, 0.02, 0.074, 0.242, 0.124, dark, 0.023)
      round(0.102, -0.165, 0.02, 0.042, 0.157, 0.08, accent, 0.011)
      f.tube(0.07, -0.299, 0.014, 0.05, 0.048, 0.052, light, 'lit')
    }
    piece(upper, 'elbow' + s, 0, -0.303, 0)
    // Articulated thigh, lower leg and boot
    round(0, -0.201, 0, 0.18, 0.418, 0.206, fabric, 0.06)
    round(0, -0.196, 0, 0.203, 0.07, 0.216, dark, 0.013)
    round(s * 0.079, -0.17, 0.002, 0.087, 0.207, 0.185, trim, 0.025)
    round(s * 0.12, -0.154, 0, 0.029, 0.11, 0.116, shell)
    round(0, -0.328, 0, 0.189, 0.058, 0.201, dark, 0.01)
    const thigh = piece(root, 'thigh' + s, 0.115 * s, 0, 0)
    round(0, -0.187, -0.011, 0.163, 0.37, 0.182, fabric, 0.049)
    round(0, -0.167, 0.058, 0.137, 0.264, 0.091, shell, 0.034)
    round(0, -0.012, 0.042, 0.18, 0.178, 0.182, dark, 0.058)
    round(0, -0.013, 0.12, 0.14, 0.14, 0.055, trim, 0.022)
    round(0, -0.027, 0.142, 0.104, 0.041, 0.019, accent, 0.004)
    round(0, -0.332, 0, 0.172, 0.069, 0.18, dark)
    const shin = piece(thigh, 'shin' + s, 0, -0.445, 0)
    round(0, -0.032, 0.056, 0.174, 0.157, 0.312, dark, 0.044)
    round(0, -0.094, 0.056, 0.185, 0.051, 0.323, 0x101419, 0.015)
    round(0, -0.047, 0.144, 0.171, 0.077, 0.132, trim, 0.026)
    piece(shin, 'boot' + s, 0, -0.435, 0)
  }
  return root
}
export function poseSoldier(b, t) {
  const rig = b.mesh,
    pace = b.phase,
    blend = b.motion
  if (!b.bones)
    b.bones = Object.fromEntries(
      [
        'spine',
        'hood',
        ...[-1, 1].flatMap((s) => ['upper', 'elbow', 'thigh', 'shin', 'boot'].map((k) => k + s)),
      ].map((k) => [k, rig.getObjectByName(k)])
    )
  const joints = b.bones
  const hip = 0.947 + 0.019 * blend * Math.sin(pace * 2 - 0.66)
  const fight = b.mode === 'combat'
  const side = b.sidestep * blend
  rig.position.set(b.x, hip, b.z)
  rig.rotation.y = b.yaw
  joints.spine.rotation.set(
    (fight ? 0.18 : 0.065) + Math.cos(t * 2 + b.i) * 0.018 - b.flash * 1.48,
    Math.sin(pace) * blend * 0.095,
    side * 0.095
  )
  joints.hood.rotation.y = fight ? 0 : Math.sin(t * 1.35 + b.i) * 0.33
  for (const s of [-1, 1]) {
    const phi = pace + (s === 1 ? 0 : Math.PI)
    const z = 0.28 * Math.cos(phi) * blend * (1 - 0.78 * Math.abs(side)) + s * 0.064,
      lift = 0.133 * Math.max(0, Math.sin(phi)) * blend
    const dy = hip - 0.12 - lift,
      d = Math.min(0.879, Math.hypot(z, dy))
    const a = 0.445,
      c = 0.435
    const knee = Math.PI - Math.acos((a * a + c * c - d * d) / (2 * a * c))
    const thigh = -Math.atan2(z, dy) - Math.acos((a * a + d * d - c * c) / (2 * a * d))
    joints['thigh' + s].rotation.x = thigh
    joints['thigh' + s].rotation.z = side * 0.27 * Math.cos(phi) + s * Math.abs(side) * 0.09
    joints['shin' + s].rotation.x = knee
    joints['boot' + s].rotation.x = -knee - thigh
    joints['upper' + s].rotation.set(
      fight ? -0.94 - (s === 1 ? 0.39 : 0) + b.glint * 0.83 : 0.09 + blend * 0.51 * Math.cos(phi),
      0,
      s * 0.12
    )
    joints['elbow' + s].rotation.set(
      fight ? (s === 1 ? -0.41 : -1.21) : -0.59 - 0.21 * blend,
      s * (fight ? -0.36 : -0.14),
      0
    )
  }
}
export function fieldPack(m) {
  const f = new Forge(m)
  f.shade(0, 0, 1.45, 1.1)
  f.box(0, 0.202, 0, 0.683, 0.39, 0.46, 0x353f46, 'paint', null, 0.085)
  f.box(0, 0.37, 0, 0.565, 0.137, 0.445, 0xb34324, 'paint', null, 0.036)
  for (const s of [-1, 1]) {
    f.box(0.21 * s, 0.234, 0, 0.063, 0.431, 0.476, 0x141e29, 'steel', null, 0.024)
    f.box(0.21 * s, 0.22, 0.236, 0.062, 0.08, 0.033, 0x98a3ac, 'steel')
    f.box(0, 0.258, 0.236 * s, 0.217, 0.035, 0.02, 0xffbb45, 'lit')
  }
  return f.finish(false)
}
