import { armorRig, fieldPack, poseSoldier } from './soldier.js'
import * as T from 'three'
import { materials, skyline, Forge } from './forge.js'
import { outpost } from './outpost.js'
import { lootModel, pulseRig, sentinel } from './models.js'
import { exits, cabins, stacks, venueAt } from './zone.js'
import { chargeTime } from './raid.js'
import { Optics } from './optics.js'

function atmosphere(m) {
  const group = new T.Group()
  const vapor = new T.SpriteMaterial({
    map: m.glow.map,
    transparent: true,
    depthWrite: false,
    color: 0xd2eaff,
    opacity: 0.17,
  })
  const ribbons = []
  for (const [x, y, z] of [
    [-10, 10.8, 29],
    [13, 11.8, 25],
    [-6.3, 4.1, 32],
    [7.5, 8.4, 5],
    [-23, 9, -14],
    ...cabins.map((b) => [b.x - b.w * 0.41, b.h + 4.2, b.z + b.d * 0.4]),
    [30, 7, 37],
    [-35, 12, -13],
  ]) {
    const flag = new T.Mesh(
      new T.PlaneGeometry(2.9, 0.46, 18, 2),
      new T.MeshStandardMaterial({
        color: 0xff4815,
        metalness: 0.1,
        roughness: 0.77,
        side: T.DoubleSide,
        map: m.map,
      })
    )
    flag.position.set(x + 1.415, y, z)
    ribbons.push(flag)
    group.add(flag)
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.034, 0.052, 4.1, 6),
      new T.MeshBasicMaterial({ color: 0x344657 })
    )
    pole.position.set(x, y - 1.74, z)
    group.add(pole)
  }
  const plumes = []
  for (const [x, y, z, s] of [
    ...stacks.map(([x, z, h]) => [x, h + 1, z, 1]),
    [-12, 10, 30, 0.4],
    [23, 12, 28, 0.35],
    [-13, 8.8, -15, 0.35],
    [-4.9, 0.3, 29, 0.25],
    [10, 0.2, 19, 0.26],
  ]) {
    for (let j = 0; j < 8; j++) {
      const sprite = new T.Sprite(vapor)
      group.add(sprite)
      plumes.push({ x, y, z, s, phase: j / 8, sprite })
    }
  }
  return {
    group,
    update(t) {
      for (const { x, y, z, s, phase, sprite } of plumes) {
        const a = (phase + t * 0.13) % 1
        sprite.position.set(x + a * a * s * 18, y + a * 15 * s, z + Math.sin(a * 5) * s)
        sprite.scale.set((6 + a * 20) * s, (6 + a * 12) * s, 1)
      }
      for (const flag of ribbons) {
        const p = flag.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) + 1.45
          p.setZ(i, (Math.sin(x * 4 - t * 6) + 0.31 * Math.sin(x * 8 - t * 11)) * x * 0.11)
          p.setY(i, 0.23 - Math.floor(i / 19) * 0.23 + x * 0.07 * (Math.cos(x * 2 - t * 3) - 0.7))
        }
        p.needsUpdate = true
      }
    },
  }
}
const light = (x, y, z, w, color = 0xfff0d2) => {
  const source = new T.DirectionalLight(color, w)
  source.position.set(x, y, z)
  return source
}
function flurry() {
  const data = new Float32Array(1900 * 3)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 42
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(data, 3))
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      scale: { value: 400 },
      roofs: { value: cabins.map((b) => new T.Vector4(b.x, b.z, b.w / 2, b.d / 2)) },
    },
    vertexShader: `
    uniform float clock; uniform float scale; uniform vec4 roofs[${cabins.length}];
    varying float a;
    void main(){
      vec3 v=position+vec3(1.65*clock+sin(position.z+clock), -clock*(1.2+.45*sin(position.x)),clock*.58);
      v=mod(v-cameraPosition+21.,42.)-21.;
      vec4 p=viewMatrix*vec4(v+cameraPosition,1.);
      a=(1.-smoothstep(10.,21.,length(v)))*smoothstep(.1,1.15,-p.z);
      for(int i=0;i<${cabins.length};i++){
        vec4 b=roofs[i];
        if(all(lessThan(abs((v+cameraPosition).xz-b.xy),b.zw))) a=0.;
      }
      gl_PointSize=clamp((.023+.023*abs(sin(position.y)))*scale/max(.06,-p.z),1.,9.);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
      varying float a;
      void main(){gl_FragColor=vec4(.93,.98,1.,.84*a*(1.-smoothstep(.09,.51,length(gl_PointCoord-.5))));}
    `,
    transparent: true,
    depthWrite: false,
  })
  const obj = new T.Points(g, mat)
  obj.frustumCulled = false
  return obj
}
function plume(m, e) {
  const group = new T.Group()
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.22, 1.3, 68, 16, 1, true),
    new T.MeshBasicMaterial({
      color: 0x3affc4,
      transparent: true,
      opacity: 0.15,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  )
  beam.position.y = 34
  group.add(beam)
  const material = new T.SpriteMaterial({
    map: m.glow.map,
    color: 0x36ffb1,
    depthWrite: false,
    transparent: true,
    opacity: 0.57,
    blending: T.AdditiveBlending,
  })
  for (let i = 0; i < 10; i++) {
    const piece = new T.Sprite(material)
    piece.scale.set(3.5, 4.5, 1)
    group.add(piece)
  }
  group.position.set(e.x, 0, e.z)
  return group
}
export async function createScene(canvas, quality) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const m = await materials()
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = true
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.048, 370)
  const optics = new Optics()
  const reflection = m.sky.clone()
  reflection.mapping = T.EquirectangularReflectionMapping
  scene.environment = reflection
  scene.environmentIntensity = 0.48
  const sun = light(46, 110, -74, 3.12)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -84, right: 84, top: 84, bottom: -84, near: 1, far: 290 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.027
  sun.shadow.bias = -0.00019
  const sky = skyline(m.sky),
    snow = flurry(),
    fog = new T.FogExp2(0xabc7e0, 0.009)
  scene.fog = fog
  const district = outpost(m)
  const halls = district.children.filter((o) => o.userData.venue)
  const orbit = halls.find((o) => o.userData.hologram).userData.hologram
  const fill = new T.PointLight(0x8aeaff, 0, 27, 1.55)
  scene.add(sky, district, fill, sun, sun.target, new T.HemisphereLight(0xd4eaff, 0x97b7dc, 1.43), snow)
  const vapor = exits.map((e) => plume(m, e))
  const weather = atmosphere(m)
  scene.add(...vapor, weather.group)
  const handScene = new T.Scene(),
    handCam = new T.PerspectiveCamera(57, 1, 0.023, 7)
  handScene.environment = reflection
  handScene.environmentIntensity = 0.88
  const rig = pulseRig(m)
  const flash = new T.PointLight(0x65ddff, 0, 1.35)
  flash.position.set(-0.17, 0.2, -0.35)
  rig.add(flash)
  handScene.add(
    rig,
    new T.HemisphereLight(0xe2f1ff, 0x607595, 1.42),
    light(2, 3, 1, 1.85),
    light(-1, 1, -3, 3.2, 0xa7e3ff)
  )
  const robot = sentinel(m)
  const infantry = [armorRig(m), armorRig(m, true)]
  const bagModel = fieldPack(m)
  const shadeMaker = new Forge(m)
  shadeMaker.shade(0, 0, 2.72, 1.8)
  const shadow = shadeMaker.finish(false)
  const boxes = [0, 1, 2].map((t) => lootModel(m, t))
  boxes.push(lootModel(m, 0, true))
  const bolt = new T.Mesh(new T.IcosahedronGeometry(0.107, 1), new T.MeshBasicMaterial({ color: 0xffab47 }))
  const hot = new T.Sprite(
    new T.SpriteMaterial({
      color: 0xff2700,
      map: m.glow.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  hot.scale.set(1.43, 1.43, 1.43)
  bolt.add(hot)
  const debris = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffb94e }))
  const tracer = new T.Mesh(new T.BoxGeometry(0.012, 0.012, 1), new T.MeshBasicMaterial({ color: 0x85ffff }))
  const actors = new T.Group()
  scene.add(actors)
  let effects = [],
    shots = [],
    previous,
    prevTime = 0
  const coords = new T.Vector3()
  function project(x, y, z) {
    coords.set(x, y, z).project(camera)
    return coords.z < 1 && coords.z > 0 ? [(coords.x + 1) * 0.5, (1 - coords.y) * 0.5] : null
  }
  function resize(q = quality) {
    quality = q
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.78, 1.22, 1.85][q], Math.sqrt([1e6, 2.45e6, 5.7e6][q] / (w * h)))
    )
    renderer.setSize(w, h, false)
    camera.aspect = handCam.aspect = w / h
    handCam.fov = 57 + Math.max(0, 1 - w / h) * 63
    handCam.updateProjectionMatrix()
    snow.material.uniforms.scale.value = canvas.height
    snow.geometry.setDrawRange(0, [510, 1250, 1900][q])
    const size = [1024, 2048, 3072][q]
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    renderer.shadowMap.needsUpdate = true
  }
  function effect(kind, point) {
    if (!point) return
    if (kind === 'pulse') {
      const line = tracer.clone()
      const end = new T.Vector3(point.x, point.y, point.z)
      const start = new T.Vector3(0.08, -0.098, -0.92).applyQuaternion(camera.quaternion).add(camera.position)
      line.position.copy(start).lerp(end, 0.5)
      line.lookAt(end)
      line.scale.z = start.distanceTo(end)
      actors.add(line)
      effects.push({ obj: line, life: 0.048 })
    }
    if (kind === 'pulse' || kind === 'down' || kind === 'hit') {
      const big = kind === 'down'
      for (let i = 0; i < (big ? 42 : 5); i++) {
        const piece = debris.clone()
        piece.position.set(point.x, point.y, point.z)
        const r = big ? 0.067 : 0.023
        piece.scale.set(r, r, r * 2.4)
        actors.add(piece)
        const v = big ? 7 : 2.5
        effects.push({
          obj: piece,
          life: Math.random() * (big ? 0.55 : 0.14) + 0.07,
          velocity: new T.Vector3((Math.random() - 0.5) * v, Math.random() * v, (Math.random() - 0.5) * v),
        })
      }
      if (big) {
        const burst = hot.clone()
        burst.position.set(point.x, point.y, point.z)
        burst.scale.setScalar(5)
        actors.add(burst)
        effects.push({ obj: burst, life: 0.2 })
      }
    }
  }
  function draw(game) {
    const { p, focus, elapsed: t } = game
    // Keep shadow texels local to the player as the larger map scrolls.
    const sx = Math.round(p.x / 24) * 24,
      sz = Math.round(p.z / 24) * 24
    if (sx !== sun.target.position.x || sz !== sun.target.position.z || game !== previous) {
      sun.target.position.set(sx, 0, sz)
      sun.position.set(sx + 46, 110, sz - 74)
      renderer.shadowMap.needsUpdate = true
    }
    for (const wing of halls) {
      const v = wing.userData.venue
      wing.visible = Math.hypot(v.x - p.x, v.z - p.z) < 213
    }
    orbit.rotation.set(0.24, t * 0.21, 0.13)
    const interior = venueAt(p)
    if (interior) {
      fill.color.setHex(interior.light)
      fill.position.set(p.x, 5.5, p.z)
      fill.intensity = 23
    } else fill.intensity = 0
    if (game !== previous) {
      actors.clear()
      effects = []
      shots = []
      previous = game
      prevTime = t
    }
    const dt = t - prevTime
    prevTime = t
    for (const b of game.boxes) {
      if (!b.mesh || b.started !== b.shown) {
        if (b.mesh) actors.remove(b.mesh)
        b.shown = b.started
        b.mesh = (
          b.kind === 'soldier' || b.kind === 'ground' ? bagModel : boxes[b.started ? 3 : b.tier]
        ).clone()
        b.mesh.traverse((part) => {
          if (part.material?.isMeshStandardMaterial) part.castShadow = !b.drop
        })
        b.mesh.position.set(b.x, b.base || 0, b.z)
        if (b.kind === 'drone') b.mesh.scale.setScalar(0.6)
        actors.add(b.mesh)
      }
      b.mesh.visible = !(b.open && b.drop)
    }
    for (const b of game.bots) {
      if (!b.mesh) {
        b.mesh = (b.kind === 'soldier' ? infantry[+b.elite] : robot).clone()
        b.shadow = shadow.clone()
        actors.add(b.mesh, b.shadow)
      }
      b.mesh.visible = b.shadow.visible = b.hp > 0
      if (b.hp <= 0) continue
      if (b.kind === 'soldier') {
        poseSoldier(b, t)
        b.shadow.scale.set(0.56, 1, 0.66)
        b.shadow.position.set(b.x, 0.052, b.z)
        continue
      }
      b.mesh.position.set(b.x, b.y, b.z)
      b.mesh.rotation.set(
        0.051 * Math.sin(t * 3 + b.i),
        b.yaw,
        b.flash * 1.95 + 0.074 * Math.sin(t * 2 + b.i),
        'YXZ'
      )
      b.shadow.position.set(b.x, 0.051, b.z)
    }
    while (shots.length < game.shots.length) {
      const obj = bolt.clone()
      actors.add(obj)
      shots.push(obj)
    }
    shots.forEach((s, i) => {
      const pt = game.shots[i]
      s.visible = !!pt
      if (pt) s.position.set(pt.x, pt.y, pt.z)
    })
    effects = effects.filter((o) => {
      o.life -= dt
      if (o.life <= 0) {
        actors.remove(o.obj)
        return false
      }
      if (o.velocity) {
        o.obj.position.addScaledVector(o.velocity, dt)
        o.obj.rotation.set(o.life * 23, o.life * 15, 0)
        o.velocity.y -= 12 * dt
      }
      return true
    })
    for (const g of vapor)
      for (let i = 1; i < g.children.length; i++) {
        const v = (t * 0.18 + i * 0.1) % 1,
          a = v * 3 + i * 2.5
        g.children[i].position.set(Math.sin(a) * v * 2 + v * 2, v * 12, Math.cos(a) * v * 2)
      }
    const shake = game.hurt * 0.018 * Math.sin(t * 38)
    camera.position.set(p.x, p.y, p.z)
    camera.rotation.set(p.pitch + game.kick * 0.033, -p.yaw, shake, 'YXZ')
    camera.fov = (camera.aspect < 1 ? 76 : 65) - focus * 24 + (game.running ? 4 : 0)
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    weather.update(t)
    snow.material.uniforms.clock.value = t
    const wobble = game.moving ? (game.running ? 0.016 : 0.007) : 0.0016
    const sway = game.moving ? game.walk : t * 1.44
    const load = game.heal
      ? Math.sin((Math.PI * game.heal) / 1.8)
      : Math.sin((Math.PI * game.recharge) / chargeTime)
    const hip = 1 - focus
    const run = game.running ? 0.062 : 0
    rig.position.set(
      (Math.min(0.222, camera.aspect * 0.177) + Math.sin(sway) * wobble) * hip,
      -0.162 - (0.093 + run + Math.cos(sway * 2) * wobble) * hip - game.kick * 0.019 - load * 0.15,
      -0.58 + game.kick * 0.27 + 0.094 * focus
    )
    rig.rotation.set(
      0.052 * hip + game.kick * 0.47 + load * 0.53,
      0.161 * hip + run * 5 + load * 0.46,
      -0.011 * hip + load * 0.77,
      'YXZ'
    )
    flash.intensity = game.kick > 0.046 ? 0.56 : 0
    if (quality > 0) optics.render(renderer, scene, camera, t)
    else {
      renderer.clear()
      renderer.render(scene, camera)
    }
    renderer.shadowMap.autoUpdate = false
    renderer.clearDepth()
    renderer.render(handScene, handCam)
  }
  resize()
  return { resize, effect, draw, project }
}
