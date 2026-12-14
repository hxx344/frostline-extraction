import { rollSites, clamp, clear, dist, exits, patrols, radius, sight, start, wallDistance } from './zone.js'
import { Grid, makeCache, investigate, transfer } from './inventory.js'
import { guards, tickSoldier } from './patrol.js'
import { groundNavigation } from './navigation.js'

export const duration = 720,
  chargeTime = 1.45,
  extractTime = 4,
  searchTime = 0.7,
  maxCharge = 30
const tau = Math.PI * 2
const vec = (a, b) => ({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z })
function advance(p, dir, s) {
  return { x: p.x + dir.x * s, y: p.y + dir.y * s, z: p.z + dir.z * s }
}
function move(a, dx, dz, r, height = 0, blocked = null) {
  if (dx && clear(a.x + dx, a.z, r, height) && !blocked?.(a.x + dx, a.z)) a.x += dx
  if (dz && clear(a.x, a.z + dz, r, height) && !blocked?.(a.x, a.z + dz)) a.z += dz
}
export class Raid {
  constructor(mods, emit = () => {}, sites = rollSites()) {
    this.emit = emit
    this.time = duration
    this.elapsed = 0
    this.p = { ...start, y: 1.68, yaw: 0, pitch: 0.015, lift: 0, vy: 0 }
    this.kills = 0
    this.hp = 100
    this.armor = this.maxArmor = 40 + 20 * mods[1]
    this.power = 34 + 5 * mods[2]
    this.pack = new Grid(5, 4 + mods[0])
    this.secure = new Grid(2, 1)
    this.capacity = this.pack.w * this.pack.h
    this.soldierKills = 0
    this.browsing = false
    this.container = null
    this.stamina = 100
    this.meds = 3
    this.charge = maxCharge
    this.boxes = sites.map(({ x, z, tier }) => makeCache(x, z, tier))
    this.nav = groundNavigation(sites)
    this.relayUntil = 0
    this.velocity = { x: 0, z: 0 }
    this.bots = patrols.map((route, i) => ({
      kind: 'drone',
      x: route[0][0],
      z: route[0][1],
      y: 1.9,
      route,
      i,
      waypoint: 1,
      yaw: Math.PI,
      hp: i < 3 ? 92 : 116,
      max: i < 3 ? 92 : 116,
      next: 0.84,
      engaged: false,
      seen: 0,
      flash: 0,
    }))
    this.bots.push(...guards())
    this.shots = []
    this.recharge =
      this.lag =
      this.search =
      this.extract =
      this.scan =
      this.ping =
      this.heal =
      this.hurt =
      this.hit =
      this.kick =
      this.walk =
      this.step =
      this.focus =
        0
  }
  get bag() {
    return this.pack.ids.concat(this.secure.ids)
  }
  get unlockTime() {
    return this.nearby?.started ? 0.17 : searchTime
  }
  browse(box = null) {
    if (this.done || this.browsing) return
    if (box && (box !== this.nearby || box.open || dist(this.p, box) >= 2.95 || !sight(this.p, box))) return
    if (!box) {
      box = this.boxes.find((b) => b.kind === 'ground' && dist(b, this.p) < 0.8 && sight(this.p, b))
      if (!box) {
        box = makeCache(this.p.x, this.p.z, 0, 'ground', [])
        box.base = this.p.lift > 0 && this.p.vy === 0 ? this.p.lift : 0
        box.y += box.base
      }
    }
    box.started = true
    this.search = 0
    this.container = box
    this.browsing = true
    this.emit('browse', box)
  }
  closeBag() {
    const b = this.container
    if (b?.kind === 'ground' && !b.open && !this.boxes.includes(b)) this.boxes.push(b)
    this.browsing = false
    this.container = null
    this.search = 0
  }
  drop(grid, piece) {
    if (!this.browsing || ![this.pack, this.secure].includes(grid)) return false
    const { x, z } = this.p
    if (this.container.kind === 'ground') return transfer(grid, piece, this.container.grid)
    let pile = this.boxes.find(
      (b) => b.kind === 'ground' && dist(b, this.p) < 0.8 && sight(this.p, b) && b.grid.find(piece.w, piece.h)
    )
    if (!pile) pile = makeCache(x, z, 0, 'ground', [])
    if (!transfer(grid, piece, pile.grid)) return false
    if (!this.boxes.includes(pile)) this.boxes.push(pile)
    return true
  }
  use(grid, piece) {
    if (
      !this.browsing ||
      ![this.pack, this.secure, this.container?.grid].includes(grid) ||
      !piece?.known ||
      !grid?.list.includes(piece)
    )
      return false
    if (piece.id === 9 && this.hp < 100) this.hp = Math.min(100, this.hp + 40)
    else if (piece.id === 10 && this.armor < this.maxArmor)
      this.armor = Math.min(this.maxArmor, this.armor + 30)
    else return false
    grid.remove(piece)
    this.emit('ready')
    return true
  }
  get dir() {
    const { yaw, pitch } = this.p,
      c = Math.cos(pitch)
    return { x: Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }
  }
  turn(dx, dy) {
    this.p.yaw = (this.p.yaw + dx) % tau
    this.p.pitch = clamp(this.p.pitch - dy, -1.42, 1.42)
  }
  action(code) {
    if (this.done || this.browsing) return
    switch (code) {
      case 'KeyR':
        if (!this.recharge && this.charge < maxCharge && !this.heal) {
          this.recharge = chargeTime
          this.emit('charge')
        }
        break
      case 'KeyQ':
        if (!this.scan) {
          this.scan = 15
          this.ping = 5
          this.emit('scan')
        } else this.emit('text', '信号冷却中  ' + Math.ceil(this.scan) + ' 秒')
        break
      case 'KeyV':
        if (this.heal) return
        if (this.hp === 100 || !this.meds) {
          this.emit('text', this.hp === 100 ? '生命值已满' : '医疗包已用完')
          return
        }
        this.heal = 1.8
        this.recharge = 0
        this.emit('heal')
        break
      case 'Space':
        if (this.p.lift === 0 && this.stamina >= 12) {
          this.p.vy = 6.7
          this.stamina -= 12
        }
        break
    }
  }
  fire() {
    if (this.lag > 0 || this.recharge || this.heal || this.done || this.browsing) return
    if (!this.charge) {
      this.action('KeyR')
      return
    }
    this.charge--
    this.lag = 0.11
    this.kick = 0.105
    const { p, dir } = this
    let distance = wallDistance(p, dir, 90),
      target
    if (dir.y < 0) distance = Math.min(distance, -p.y / dir.y)
    for (const b of this.bots) {
      if (b.hp <= 0) continue
      // The ground unit has an upright silhouette and the hovering unit has a wide one.
      const human = b.kind === 'soldier'
      const d = vec(p, human ? { x: b.x, y: 0.99, z: b.z } : b),
        t = d.x * dir.x + d.y * dir.y + d.z * dir.z
      if (t <= 0 || t >= distance) continue
      const q = advance(p, dir, t)
      const radial = (q.x - b.x) ** 2 + (q.z - b.z) ** 2
      if (
        human
          ? q.y >= 0 && q.y < 1.94 && radial < (q.y > 1.62 ? 0.235 : 0.365) ** 2
          : radial / 0.69 ** 2 + ((q.y - b.y) / 0.51) ** 2 <= 1
      ) {
        distance = t
        target = b
      }
    }
    const end = advance(p, dir, distance)
    this.emit('pulse', end)
    if (target) {
      target.hp -= this.power
      target.seen = 7
      target.flash = 0.12
      this.hit = 0.17
      if (target.hp <= 0) {
        this.hit = 0.32
        this.kills++
        if (target.kind === 'soldier') this.soldierKills++
        this.emit('down', target)
        this.boxes.push(makeCache(target.x, target.z, 1, target.kind))
      } else this.emit('hit', end)
    }
    this.p.pitch = clamp(this.p.pitch + (this.focus > 0.5 ? 0.001 : 0.002), -1.42, 1.42)
    if (!this.charge) this.action('KeyR')
  }
  take(n, from) {
    this.hp = Math.max(0, this.hp - Math.max(n - this.armor, 0))
    this.armor = Math.max(0, this.armor - n)
    this.hurt = 0.55
    this.hurtDir = Math.atan2(from.x - this.p.x, this.p.z - from.z)
    this.emit('hurt')
    if (!this.hp) this.finish(false, '生命信号中断')
    else if (this.browsing) {
      this.closeBag()
      this.emit('interrupt')
    }
  }
  finish(win, reason) {
    if (this.done) return
    this.closeBag()
    this.emit('finish', { win, reason })
    this.done = true
  }
  tick(dt, key) {
    if (this.done) return
    this.elapsed += dt
    this.time = Math.max(0, duration - this.elapsed)
    if (!this.time) {
      this.finish(false, '极地风暴已抵达')
      return
    }
    const { p } = this
    for (const k of ['lag', 'hit', 'hurt', 'kick', 'scan', 'ping']) this[k] = Math.max(0, this[k] - dt)
    if (this.recharge) {
      this.recharge = Math.max(0, this.recharge - dt)
      if (!this.recharge) {
        this.charge = maxCharge
        this.emit('ready')
      }
    }
    if (this.heal) {
      this.heal = Math.max(0, this.heal - dt)
      if (!this.heal) {
        this.hp = Math.min(100, this.hp + 55)
        this.meds--
        this.emit('ready')
      }
    }
    if (this.browsing) key = { KeyC: this.crouch }
    const forward = Number(!!key.KeyW) - Number(!!key.KeyS) + (key.forward || 0)
    const side = Number(!!key.KeyD) - Number(!!key.KeyA) + (key.side || 0)
    this.crouch = key.KeyC || key.ControlLeft
    this.running =
      (key.ShiftLeft || key.ShiftRight) &&
      forward > 0 &&
      !this.crouch &&
      this.stamina > 0 &&
      !this.tired &&
      !key.aim &&
      !key.fire &&
      !this.heal
    this.stamina = clamp(this.stamina + dt * (this.running ? -14 : 10), 0, 100)
    if (!this.stamina) this.tired = true
    if (this.stamina > 18) this.tired = false
    this.focus += ((key.aim && !this.heal && !this.recharge ? 1 : 0) - this.focus) * (1 - Math.exp(-16 * dt))
    this.turn(
      ((key.ArrowRight ? 1 : 0) - (key.ArrowLeft ? 1 : 0)) * dt * 1.85,
      ((key.ArrowDown ? 1 : 0) - (key.ArrowUp ? 1 : 0)) * dt * 1.42
    )
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    const scale =
      (dt * (this.running ? 8.2 : this.crouch ? 2.4 : this.focus > 0.3 || this.heal ? 2.9 : 4.9)) /
      Math.max(1, Math.hypot(forward, side))
    const dx = (side * cos + forward * sin) * scale,
      dz = (side * sin - forward * cos) * scale
    p.vy -= 18 * dt
    p.lift = Math.max(0, p.lift + p.vy * dt)
    const overCrate = (x, z) =>
      this.boxes.some((b) => !b.drop && Math.abs(b.x - x) < 1.06 && Math.abs(b.z - z) < 0.81)
    // Only the low barriers and supply cases are below the jump apex.
    const floor = !clear(p.x, p.z, 0.41, 0) ? 1.04 : overCrate(p.x, p.z) ? 0.8 : 0
    if (p.lift <= floor) {
      p.lift = floor
      p.vy = 0
    }
    const lastX = p.x,
      lastZ = p.z
    move(p, dx, dz, 0.41, p.lift, p.lift < 0.8 ? overCrate : null)
    const ease = 1 - Math.exp(-8 * dt)
    if (dt > 0) {
      this.velocity.x += ((p.x - lastX) / dt - this.velocity.x) * ease
      this.velocity.z += ((p.z - lastZ) / dt - this.velocity.z) * ease
    }
    this.moving = !!(forward || side)
    const distance = Math.hypot(dx, dz)
    if (this.moving && !p.lift) {
      this.walk += distance * 2.2
      this.step += distance
      if (this.step > 1.85) {
        this.step = 0
        this.emit('step')
      }
    }
    p.y +=
      ((this.crouch ? 1.01 : 1.68) + p.lift + (this.moving ? 0.034 * Math.sin(this.walk * 2) : 0) - p.y) *
      (1 - Math.exp(-dt * 22))
    if (key.fire) this.fire()
    this.patrol(dt)
    if (this.done) return
    if (this.browsing) {
      if (
        this.container &&
        this.container.kind !== 'ground' &&
        (dist(p, this.container) >= 2.95 || !sight(p, this.container))
      ) {
        this.closeBag()
        this.emit('interrupt', '已远离物资')
      } else {
        const found = investigate(this.container, dt)
        if (found) this.emit('reveal', found)
      }
    } else {
      let closest = 2.95,
        nearby = null
      for (const b of this.boxes) {
        const d = dist(b, p)
        if (!b.open && d < closest && sight(p, b)) {
          nearby = b
          closest = d
        }
      }
      if (nearby !== this.nearby) this.search = 0
      this.nearby = nearby
      if (key.KeyF && nearby && !this.heal && !key.fire) {
        this.search += dt
        if (this.search >= this.unlockTime) this.browse(nearby)
      } else this.search = 0
    }
    this.exit = exits.find((e) => dist(e, p) < radius)
    if (this.exit && this.bag.length) {
      if (!this.extract) this.emit('evac')
      this.extract += dt
      if (this.extract >= extractTime) this.finish(true, this.exit.title)
    } else {
      if (this.extract) this.emit('text', '已离开撤离区，倒计时中断')
      this.extract = 0
    }
  }
  reportContact(source) {
    // Only one ally investigates the last sighting. No continuous tracking or global alert.
    if (this.elapsed < this.relayUntil) return
    let ally = null,
      nearest = 18
    for (const unit of this.bots) {
      if (
        unit === source ||
        unit.kind !== 'soldier' ||
        unit.hp <= 0 ||
        unit.seen ||
        unit.inquiry ||
        unit.alert
      )
        continue
      const d = dist(source, unit)
      if (d < nearest) {
        ally = unit
        nearest = d
      }
    }
    if (!ally) return
    ally.last = { x: this.p.x, z: this.p.z }
    ally.inquiry = 6
    ally.repath = 0
    this.relayUntil = this.elapsed + 6
    this.emit('support', ally)
  }
  launch(b, damage, speed) {
    // A pulse can anticipate sustained movement but cannot follow a change of direction.
    const lead = b.elite ? 0.76 : b.kind === 'drone' ? 0.56 : 0
    const time = Math.min(0.36, (dist(b, this.p) / speed) * lead)
    const dest = { x: this.p.x + this.velocity.x * time, y: this.p.y, z: this.p.z + this.velocity.z * time }
    const dir = vec(b, time && sight(b, dest) ? dest : this.p)
    const scale = speed / Math.max(0.1, Math.hypot(dir.x, dir.y, dir.z))
    this.shots.push({
      x: b.x,
      y: b.y,
      z: b.z,
      dir: { x: dir.x * scale, y: dir.y * scale, z: dir.z * scale },
      life: 2.3,
      from: b,
      damage,
    })
    this.emit('danger', b)
  }
  patrol(dt) {
    const p = this.p
    for (const b of this.bots) {
      if (b.hp <= 0) continue
      if (b.kind === 'soldier') {
        tickSoldier(this, b, dt)
        continue
      }
      const d = dist(b, p)
      b.y = 1.82 + Math.sin(this.elapsed * 2 + b.i * 4) * 0.24
      b.flash = Math.max(0, b.flash - dt)
      b.seen = Math.max(0, b.seen - dt)
      const visible = d < 28 && sight(b, p)
      const radius = this.crouch ? 10 : b.i === 0 ? 12 : 18
      if (visible && (d < radius || this.kick > 0)) b.seen = 5.5
      const engage = b.seen > 0 && visible
      const [x, z] = b.route[b.waypoint]
      if (engage) {
        if (!b.engaged) this.reportContact(b)
        b.last = { x: p.x, z: p.z }
        b.next -= dt
        if (b.next <= 0) {
          b.next = 1.26 + 0.16 * Math.sin(b.i + this.elapsed)
          this.launch(b, 16, 22)
        }
      } else b.next = b.seen ? Math.max(0.4, b.next - dt) : 0.84
      b.engaged = engage
      const pursue = b.seen > 0 && b.last
      const tx = (pursue ? b.last.x : x) - b.x,
        tz = (pursue ? b.last.z : z) - b.z
      const len = Math.hypot(tx, tz) || 1
      if (!pursue && len < 0.7) b.waypoint = (b.waypoint + 1) % b.route.length
      b.yaw = Math.atan2(tx, tz)
      const stride =
        (dt * (engage ? (d > 9 ? 3.45 : d < 5 ? -2.45 : 0) : pursue ? (len > 1 ? 2.65 : 0) : 1.52)) / len
      const sway = engage ? (Math.sin(this.elapsed * 1.84 + b.i) * dt * 2.25) / len : 0
      const oldX = b.x,
        oldZ = b.z
      move(b, tx * stride - tz * sway, tz * stride + tx * sway, 0.64, 1.2)
      if (!pursue && oldX === b.x && oldZ === b.z) b.waypoint = (b.waypoint + 1) % b.route.length
    }
    this.shots = this.shots.filter((s) => {
      if (this.done) return false
      const next = advance(s, s.dir, dt)
      s.life -= dt
      if (s.life < 0 || !sight(s, next)) return false
      Object.assign(s, next)
      if (dist(s, p) < 0.57 && s.y >= p.lift && s.y <= p.y + 0.26) {
        this.take(s.damage, s.from)
        return false
      }
      return true
    })
  }
}
