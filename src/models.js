import * as T from 'three'
import { Forge } from './forge.js'
import { orange, navy } from './zone.js'
import { iron, dark, silver, cyan, amber, snow } from './outpost.js'

const horizontal = [Math.PI / 2, 0, 0],
  cross = [0, 0, Math.PI / 2]
const black = 0x10171d
export function pulseRig(m) {
  const f = new Forge(m)
  // Hard-shell gauntlet and supporting glove
  f.bar([-0.31, -0.29, 0.15], [-0.066, -0.12, -0.22], 0.072, 0x273339, 'rubber', 16)
  f.bar([-0.27, -0.263, 0.08], [-0.102, -0.139, -0.177], 0.088, 0xadb6b9, 'paint', 10)
  f.bar([-0.15, -0.173, -0.112], [-0.117, -0.154, -0.158], 0.09, orange, 'paint', 12)
  f.bar([-0.13, -0.152, -0.154], [-0.095, -0.136, -0.19], 0.084, black, 'rubber', 12)
  f.box(-0.032, -0.088, -0.24, 0.117, 0.115, 0.175, black, 'rubber', [0, -0.21, 0], 0.033)
  for (let i = 0; i < 4; i++) {
    f.box(-0.066, -0.058, -0.18 - i * 0.036, 0.051, 0.097, 0.035, 0x303739, 'paint', [-0.18, 0, -0.33], 0.013)
    f.box(-0.088, -0.044, -0.18 - i * 0.036, 0.018, 0.054, 0.031, iron, 'rubber', [0, 0, -0.33], 0.008)
  }
  f.box(0.023, -0.169, 0.18, 0.118, 0.152, 0.17, black, 'rubber', null, 0.042)
  f.box(0.094, -0.17, 0.253, 0.134, 0.15, 0.145, 0x3d4242, 'paint', null, 0.023)
  // Segmented ceramic shell around a luminous induction core
  f.box(0, -0.019, -0.04, 0.141, 0.141, 0.76, dark, 'paint', null, 0.022)
  f.box(0, -0.033, 0.172, 0.164, 0.172, 0.377, 0xb6c3ce, 'paint', null, 0.021)
  f.box(0, -0.026, 0.069, 0.17, 0.181, 0.103, iron, 'paint', null, 0.018)
  f.box(0, -0.022, -0.153, 0.149, 0.12, 0.306, 0xb4c1c9, 'paint', null, 0.016)
  f.box(0, 0.044, -0.14, 0.131, 0.042, 0.38, iron, 'steel', null, 0.008)
  for (let i = 0; i < 16; i++)
    f.box(
      0,
      0.069,
      -0.371 + i * 0.025,
      0.109,
      0.014,
      0.013,
      i % 3 === 1 ? silver : dark,
      'steel',
      null,
      0.002
    )
  for (let i = 0; i < 6; i++) {
    const c = [iron, silver, orange, dark, amber, dark][i],
      r = [0.063, 0.061, 0.061, 0.066, 0.057, 0.062][i]
    f.tube(0, -0.008, -0.373 - i * 0.037, r, r, 0.04, c, i === 4 ? 'lit' : 'paint', horizontal, 12)
  }
  for (const s of [-1, 1]) {
    f.box(0.074 * s, 0.003, -0.18, 0.014, 0.041, 0.244, dark, 'rubber', null, 0.006)
    f.box(0.082 * s, 0.003, -0.18, 0.009, 0.015, 0.219, 0xff7727, 'lit', null, 0.003)
    for (let i = 0; i < 7; i++)
      f.box(0.088 * s, 0.002, -0.268 + i * 0.031, 0.008, 0.04, 0.009, dark, 'steel', [0.46, 0, 0])
    f.box(0.08 * s, -0.025, 0.186, 0.013, 0.105, 0.19, iron, 'paint', null, 0.009)
    f.box(0.089 * s, 0.001, 0.195, 0.013, 0.013, 0.105, cyan, 'lit')
    for (let j = 0; j < 3; j++) {
      f.box(0.091 * s, -0.048, 0.162 + j * 0.032, 0.008, 0.043, 0.014, orange, 'paint', [0.43, 0, 0])
      f.tube(0.082 * s, 0.028, -0.239 + j * 0.076, 0.007, 0.007, 0.011, silver, 'steel', cross, 6)
    }
    f.box(0.063 * s, 0.04, 0.233, 0.031, 0.073, 0.258, 0x707c80, 'paint', [0, 0, s * 0.62], 0.008)
    f.box(0.047 * s, 0.068, 0.25, 0.016, 0.012, 0.194, orange, 'paint', null, 0.003)
  }
  f.box(0, 0.064, 0.216, 0.085, 0.035, 0.21, 0x2b333b, 'paint', null, 0.007)
  f.box(0, 0.084, 0.209, 0.063, 0.008, 0.118, black, 'rubber', null, 0.005)
  for (let j = 0; j < 5; j++)
    f.box(0, 0.089, 0.166 + 0.021 * j, 0.036, 0.002, 0.011, j < 4 ? cyan : navy, 'lit')
  f.box(0, 0.081, 0.008, 0.155, 0.048, 0.163, dark, 'paint', null, 0.007)
  f.box(0, 0.108, -0.004, 0.151, 0.028, 0.109, iron, 'paint', null, 0.006)
  for (const s of [-1, 1]) {
    f.box(0.064 * s, 0.154, 0, 0.023, 0.094, 0.071, iron, 'paint', [0, 0, s * 0.12], 0.008)
    f.box(0.065 * s, 0.159, 0.035, 0.011, 0.066, 0.006, black, 'rubber', [0, 0, s * 0.12], 0.002)
    f.box(0.046 * s, 0.201, -0.001, 0.057, 0.021, 0.073, dark, 'paint', [0, 0, s * 0.42], 0.005)
    f.box(0.066 * s, 0.126, 0.039, 0.009, 0.012, 0.008, amber, 'lit')
    f.tube(0.082 * s, 0.112, 0.002, 0.024, 0.024, 0.029, black, 'paint', cross, 16)
    f.tube(0.098 * s, 0.112, 0.002, 0.016, 0.016, 0.006, silver, 'steel', cross, 8)
  }
  f.box(0, 0.21, 0, 0.073, 0.018, 0.073, iron, 'paint', null, 0.005)
  f.box(0, 0.213, 0.037, 0.032, 0.003, 0.002, silver)
  f.box(0, 0.101, 0.069, 0.095, 0.033, 0.018, 0x535e63, 'paint', null, 0.004)
  f.box(0, 0.103, 0.079, 0.051, 0.009, 0.002, cyan, 'lit')
  const model = f.finish(false)
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.105, 0.09),
    new T.MeshBasicMaterial({ color: 0x68e0ff, transparent: true, opacity: 0.12 })
  )
  glass.position.set(0, 0.161, -0.019)
  model.add(glass)
  return model
}

export function sentinel(m) {
  const f = new Forge(m)
  f.box(0, 0, 0, 0.77, 0.45, 0.69, dark, 'paint', null, 0.11)
  f.box(0, 0.08, -0.05, 0.74, 0.37, 0.72, 0xcbd6d9, 'paint', null, 0.095)
  f.box(0, 0.256, -0.08, 0.28, 0.053, 0.48, orange, 'paint', null, 0.02)
  f.box(0, -0.051, 0.305, 0.72, 0.242, 0.13, dark, 'rubber', null, 0.046)
  f.box(0, -0.02, 0.372, 0.52, 0.057, 0.014, 0xff280d, 'lit')
  f.tube(0, -0.019, 0.396, 0.12, 0.11, 0.084, iron, 'steel', horizontal, 14)
  f.tube(0, -0.019, 0.449, 0.086, 0.086, 0.035, 0xff4521, 'lit', horizontal, 14)
  f.tube(0, -0.019, 0.469, 0.043, 0.043, 0.009, 0xffc982, 'lit', horizontal, 14)
  f.plane(0, -0.015, 0.481, 1.5, 0.58, 0xff3817, 'glow')
  for (const s of [-1, 1]) {
    f.box(0.39 * s, -0.026, 0, 0.26, 0.27, 0.4, iron, 'paint', [0, 0, 0.25 * s], 0.022)
    f.box(0.565 * s, 0.022, 0, 0.32, 0.31, 0.76, orange, 'paint', [0, 0, 0.21 * s], 0.049)
    for (let j = 0; j < 5; j++)
      f.box(0.56 * s, 0.183, -0.25 + 0.112 * j, 0.25, 0.037, 0.04, iron, 'rubber', [0, 0, 0.21 * s])
    f.box(0.588 * s, 0.034, 0.39, 0.25, 0.082, 0.04, black)
    f.box(0.59 * s, 0.038, 0.414, 0.158, 0.039, 0.01, amber, 'lit')
    f.tube(0.56 * s, -0.178, 0, 0.129, 0.169, 0.15, dark, 'steel')
    f.tube(0.56 * s, -0.261, 0, 0.118, 0.121, 0.025, cyan, 'lit')
    f.plane(0.56 * s, -0.28, 0.096, 0.4, 0.6, cyan, 'glow')
    f.box(0.73 * s, 0.147, 0, 0.035, 0.37, 0.36, dark, 'paint', [0, 0, -0.19 * s], 0.009)
    f.bar([0.26 * s, 0.15, -0.2], [0.33 * s, 0.51, -0.26], 0.014, iron)
  }
  f.box(0, -0.275, 0.065, 0.33, 0.135, 0.4, iron, 'paint', null, 0.034)
  return f.finish(false)
}

export function lootModel(m, tier, opened = false) {
  const f = new Forge(m),
    color = opened ? iron : [orange, 0xe89421, 0x8046e6][tier]
  f.shade(-0.14, 0.12, 3.1, 2.4)
  f.box(0, 0.36, 0, 1.37, 0.66, 0.85, 0x263441, 'paint', null, 0.078)
  f.box(0, 0.32, 0, 1.41, 0.4, 0.87, color, 'paint', null, 0.038)
  f.box(0, 0.087, 0, 1.42, 0.156, 0.9, iron, 'rubber', null, 0.028)
  for (const s of [-1, 1]) {
    f.box(s * 0.476, 0.38, 0, 0.139, 0.696, 0.923, dark, 'paint', null, 0.016)
    f.box(s * 0.476, 0.48, 0, 0.099, 0.15, 0.94, silver, 'paint')
    f.box(0, 0.332, 0.448 * s, 0.39, 0.15, 0.036, iron)
    if (!opened) {
      f.box(0, 0.344, 0.47 * s, 0.246, 0.062, 0.012, cyan, 'lit')
      f.plane(0, 0.344, 0.49 * s, 1.05, 0.52, cyan, 'glow', [0, s === 1 ? 0 : Math.PI, 0])
      if (s === 1) f.plane(0.29, 0.345, 0.454, 0.193, 0.171, snow, 'letters', null, '07')
      f.box(s * 0.695, 0.334, 0, 0.056, 0.178, 0.53, iron, 'paint')
    }
  }
  if (opened) f.box(0, 1.02, -0.58, 1.46, 0.842, 0.16, iron, 'paint', [-0.35, 0, 0], 0.038)
  else {
    f.box(0, 0.716, 0, 1.453, 0.165, 0.926, color, 'paint', null, 0.03)
    f.box(0, 0.802, 0, 0.59, 0.025, 0.463, iron, 'steel', null, 0.012)
    f.box(0, 0.82, 0, 0.26, 0.014, 0.06, snow, 'lit')
    f.box(0, 0.82, 0, 0.06, 0.014, 0.26, snow, 'lit')
    for (const s of [-1, 1]) f.box(s * 0.48, 0.61, 0, 0.149, 0.422, 0.964, iron, 'paint', null, 0.019)
  }
  return f.finish(false)
}
