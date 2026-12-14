import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import surface from '../art/plating.png'
import snow from '../art/ice.png'
import mountain from '../art/horizon.png'
import { buildings, cabins, width, depth } from './zone.js'
import { detailSurface } from './online-art.js'

function drawn(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const signs = [
  ...buildings.map((b) => [b.code, b.code, '极 地   /   FROSTLINE']),
  ...cabins.map((b) => [b.code, b.code, b.title + '    /    SECTOR']),
  ...cabins.flatMap((b) =>
    b.rooms.slice(1).map((r, i) => [b.code + '-' + i, '0' + (i + 1), r.title + '    /    ' + b.code])
  ),
  ['A1', 'A1', '撤 离    /    EXIT'],
  ['B2', 'B2', '撤 离    /    EXIT'],
]
const codes = signs.map((s) => s[0])
const side = Math.ceil(Math.sqrt(codes.length))
const atlas = () =>
  drawn(side * 384, side * 384, (c) => {
    for (const [i, [id, code, name]] of signs.entries()) {
      c.save()
      c.scale(0.75, 0.75)
      c.translate((i % side) * 512, Math.floor(i / side) * 512)
      c.fillStyle = '#eef7fa'
      c.fillRect(24, 40, 58, 14)
      c.fillRect(99, 40, 290, 3)
      c.font = 'bold 30px sans-serif'
      c.fillText(id.includes('-') ? 'DECK    /    ' + id : 'NORTH    /    SECTOR', 22, 98)
      c.font = '900 346px Arial'
      c.fillText(code, 8, 387, 466)
      c.font = 'bold 41px "Microsoft YaHei",sans-serif'
      c.fillText(name, 26, 458, 455)
      for (let j = 0; j < 3; j++) c.fillRect(414 + j * 24, 36, 12, 19)
      c.restore()
    }
  })
function screen() {
  return drawn(1024, 512, (c, w, h) => {
    c.fillStyle = '#061b29'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#164458'
    c.lineWidth = 1
    for (let x = 0; x < w; x += 32) c.strokeRect(x, 0, 32, h)
    for (let y = 0; y < h; y += 32) c.strokeRect(0, y, w, 32)
    c.font = '700 28px Arial'
    c.fillStyle = '#88edff'
    c.fillText('FROSTLINE    /    STATION   TELEMETRY', 27, 46)
    c.fillStyle = '#ff9f42'
    c.fillText('07    LIVE', 850, 46)
    c.translate(257, 279)
    for (let i = 0; i < 8; i++) {
      c.strokeStyle = i === 6 ? '#66efff' : i === 4 ? '#ff8737' : '#277891'
      c.lineWidth = i === 6 ? 7 : 3
      c.beginPath()
      c.arc(0, 0, 46 + i * 21, i * 0.52, i * 0.52 + 4.08 + i * 0.17)
      c.stroke()
    }
    c.fillStyle = '#abf5ff'
    c.font = 'bold 36px Arial'
    c.fillText('93', -20, 12)
    c.font = 'bold 22px monospace'
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i === 3 ? '#ff9646' : '#74dfef'
      c.fillText(['FLOW', 'TEMP', 'POWER', 'SYNC', 'PHASE', 'LOAD'][i], 250, i * 55 - 160)
      for (let j = 0; j < 27; j++) c.fillRect(352 + j * 13, i * 55 - 177, 9, j < 12 + i * 2 ? 18 : 4)
    }
    c.strokeStyle = '#7ef1ff'
    c.lineWidth = 3
    c.beginPath()
    for (let i = 0; i < 451; i += 3)
      c.lineTo(250 + i, 160 + Math.cos(i * 0.02) * 13 + Math.sin(i * 0.06) * 8 + (i % 59) * 0.18)
    c.stroke()
  })
}
function soft(blend = false, alpha = 1) {
  return new T.MeshBasicMaterial({
    map: drawn(128, 128, (c) => {
      const a = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [stop, v] of [
        [0, 1],
        [0.25, 0.63],
        [0.6, 0.21],
        [1, 0],
      ])
        a.addColorStop(stop, 'rgba(255,255,255,' + v + ')')
      c.fillStyle = a
      c.fillRect(0, 0, 128, 128)
    }),
    vertexColors: true,
    transparent: true,
    opacity: alpha,
    depthWrite: false,
    blending: blend ? T.AdditiveBlending : T.NormalBlending,
  })
}
export async function materials() {
  const loader = new T.TextureLoader()
  async function texture(name, src) {
    const tex = await loader.loadAsync(src)
    tex.image = detailSurface(name, tex.image, () => {
      tex.needsUpdate = true
    })
    return tex
  }
  const [map, ice, sky] = await Promise.all([
    texture('plating', surface),
    texture('ice', snow),
    texture('horizon', mountain),
  ])
  for (const t of [ice, map, sky]) {
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
  }
  ice.wrapS = ice.wrapT = T.MirroredRepeatWrapping
  ice.repeat.set((width + 12) / 8.6, (depth + 12) / 8.6)
  const drift = ice.clone()
  drift.repeat.set(1, 1)
  const metal = (opts = {}) =>
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.15, ...opts })
  const mat = {
    sky,
    ice,
    map,
    drift: metal({
      map: drift,
      bumpMap: drift,
      bumpScale: 0.024,
      emissive: 0x7e95a8,
      emissiveIntensity: 0.45,
      roughness: 1,
      metalness: 0,
    }),
    paint: metal({ map, bumpMap: map, bumpScale: 0.042 }),
    steel: metal({ metalness: 0.35, roughness: 0.47, map, bumpMap: map, bumpScale: 0.013 }),
    rubber: metal({ metalness: 0.04, roughness: 0.9 }),
    ground: metal({
      map: ice,
      bumpMap: ice,
      bumpScale: 0.08,
      roughness: 0.46,
      roughnessMap: ice,
      metalness: 0.08,
    }),
    lit: new T.MeshBasicMaterial({ vertexColors: true }),
    display: new T.MeshBasicMaterial({ vertexColors: true, map: screen() }),
    letters: new T.MeshBasicMaterial({ vertexColors: true, alphaTest: 0.33, map: atlas() }),
    glow: soft(true, 0.64),
    occlusion: soft(false, 0.79),
    bands: metal({
      map: drawn(512, 96, (c) => {
        c.fillStyle = '#f29722'
        c.fillRect(0, 0, 512, 96)
        c.fillStyle = '#18212f'
        for (let i = -128; i <= 512; i += 128) {
          c.beginPath()
          c.moveTo(i, 96)
          c.lineTo(i + 68, 0)
          c.lineTo(i + 130, 0)
          c.lineTo(i + 62, 96)
          c.fill()
        }
      }),
    }),
  }
  return mat
}
const boxShape = new T.BoxGeometry()
const planeShape = new T.PlaneGeometry()
const unitY = new T.Vector3(0, 1, 0)
// Batch the hundreds of structural, panel and trim pieces by shader.
export class Forge {
  constructor(m) {
    this.m = m
    this.batch = {}
  }
  add(g, mat, tint, x, y, z, rotation, scale, label = -1) {
    const set = (this.batch[mat] ??= { p: [], n: [], uv: [], c: [], idx: [] })
    const color = new T.Color(tint)
    const rot = rotation?.isQuaternion
      ? rotation
      : new T.Quaternion().setFromEuler(new T.Euler(...(rotation || [0, 0, 0])))
    const tr = new T.Matrix4().compose(new T.Vector3(x, y, z), rot, new T.Vector3(...(scale || [1, 1, 1])))
    const normal = new T.Matrix3().getNormalMatrix(tr)
    const offset = set.p.length / 3,
      v = new T.Vector3()
    const a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(tr)
      set.p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
      set.n.push(v.x, v.y, v.z)
      set.c.push(color.r, color.g, color.b)
      const u = a.uv.getX(i),
        w = a.uv.getY(i)
      if (label === -1) set.uv.push(u, w)
      else set.uv.push((u + (label % side)) / side, (w + side - 1 - Math.floor(label / side)) / side)
    }
    if (g.index) for (const i of g.index.array) set.idx.push(i + offset)
    else for (let i = 0; i < a.position.count; i++) set.idx.push(offset + i)
  }
  box(x, y, z, w, h, d, c, mat = 'steel', rot, r = 0) {
    if (r) this.add(new RoundedBoxGeometry(w, h, d, 1, r), mat, c, x, y, z, rot)
    else this.add(boxShape, mat, c, x, y, z, rot, [w, h, d])
  }
  tube(x, y, z, top, bottom, h, c, mat = 'steel', rot, n = 12) {
    this.add(new T.CylinderGeometry(top, bottom, h, n), mat, c, x, y, z, rot)
  }
  bar(a, b, r, c, mat = 'steel', n = 8) {
    const v = new T.Vector3(...a),
      w = new T.Vector3(...b),
      len = v.distanceTo(w)
    if (len < 0.0001) return
    const q = new T.Quaternion().setFromUnitVectors(unitY, w.clone().sub(v).normalize())
    v.lerp(w, 0.5)
    this.tube(v.x, v.y, v.z, r, r, len, c, mat, q, n)
  }
  plane(x, y, z, w, h, c, mat, rot, code) {
    this.add(planeShape, mat, c, x, y, z, rot, [w, h, 1], codes.indexOf(code))
  }
  shade(x, z, w, d, y = 0.013) {
    this.plane(x, y, z, w, d, 0x071321, 'occlusion', [-Math.PI / 2, 0, 0])
  }
  finish(shadow = true) {
    const group = new T.Group()
    for (const [k, { p, n, uv, c, idx }] of Object.entries(this.batch)) {
      const geom = new T.BufferGeometry()
      for (const [key, array, size] of [
        ['position', p, 3],
        ['normal', n, 3],
        ['uv', uv, 2],
        ['color', c, 3],
      ])
        geom.setAttribute(key, new T.Float32BufferAttribute(array, size))
      geom.setIndex(idx)
      const mesh = new T.Mesh(geom, this.m[k])
      mesh.castShadow = shadow && this.m[k].isMeshStandardMaterial && k !== 'ground'
      mesh.receiveShadow = shadow
      group.add(mesh)
    }
    this.batch = {}
    return group
  }
}
export function skyline(map) {
  const sky = new T.Mesh(
    new T.SphereGeometry(250, 52, 30),
    new T.ShaderMaterial({
      uniforms: { pan: { value: map } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D pan;varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float a=atan(d.x,-d.z);
      float h=asin(d.y);
      float u=.5+a/2.68;
      if(u>1.)u=1.-abs(mod(u-1.+.32,.64)-.32);
      if(u<0.)u=abs(mod(-u+.32,.64)-.32);
      float v=.118+h*1.215;
      float back=smoothstep(1.14,2.1,abs(a));
      v+=back*(.03*sin(a*12.)+.05*cos(a*7.));
      vec3 pixel=texture2D(pan,clamp(vec2(u,v),0.,1.)).rgb;
      float rear=smoothstep(2.71,3.14,abs(a));
      pixel=mix(pixel,texture2D(pan,vec2(.186+.41*sin(a),clamp(.14+h*1.34,0.,1.))).rgb,rear);
      pixel=mix(pixel,vec3(.07,.22,.48),smoothstep(.78,1.03,v));
      pixel=mix(pixel,vec3(.55,.72,.86),.37*(1.-smoothstep(.0,.34,h)));
      pixel=mix(pixel,vec3(.54,.698,.81),back*.31*(1.-smoothstep(.44,.83,h)));
      gl_FragColor=vec4(pixel,1.);
      #include <colorspace_fragment>
    }`,
    })
  )
  sky.renderOrder = -5
  return sky
}
