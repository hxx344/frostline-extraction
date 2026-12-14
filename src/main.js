import { PackView } from './pack-ui.js'
import { installArt } from './loot-view.js'
import poster from '../art/lobby.png'
import { loadDetails, onDetail } from './online-art.js'
import { insertIcons, icon } from './icons.js'
import { initial, restore, sell, settle, upgrade } from './economy.js'
import { Raid } from './raid.js'
import { clamp, rollSites, cabins, bounds, width, depth, venueAt } from './zone.js'
import { bindLook } from './look.js'
import { createScene } from './scene.js'
import { drawHUD, fmt, areaMap } from './hud.js'
import { panel } from './panels.js'
import { Sound } from './audio.js'

const $ = (id) => document.getElementById(id)
const world = $('world'),
  hud = $('hud'),
  lobby = $('lobby'),
  veil = $('veil'),
  dialog = $('dialog'),
  touch = $('touch')
const key = 'frostline.raid.v1'
const mobile = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 980)
let data = initial()
try {
  data = restore(localStorage.getItem(key))
} catch {}
const sound = new Sound(data.settings)
let state = 'home',
  page = '',
  previous = '',
  scene,
  raid,
  controls = {},
  info = {},
  last = 0,
  timer,
  nextSites = rollSites(),
  nextTarget = null
const mouse = mobile
  ? null
  : bindLook(
      world,
      () => state === 'play',
      look,
      () => show('pause')
    )
installArt()
const inventory = new PackView($('inventory'), close, message, sound, mobile)
insertIcons(document)
if (poster) $('poster').style.backgroundImage = 'url("' + poster + '")'
onDetail('lobby', (img) => {
  $('poster').style.backgroundImage = 'url("' + img.src + '")'
})
function message(s) {
  const n = $('notice')
  clearTimeout(timer)
  n.textContent = s
  n.classList.add('on')
  timer = setTimeout(() => n.classList.remove('on'), 2450)
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    message('浏览器存储不可用，本次进度仅保留在当前页面')
  }
  refresh()
}
function refresh() {
  $('balance').textContent = fmt(data.credits)
  $('audio').innerHTML = icon(data.settings.muted ? 'mute' : 'sound')
  $('fullscreen').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'full')
  sound.sync()
}
function resetInput() {
  controls = {}
  touches.clear()
  $('stick').firstElementChild.style.transform = ''
}
function release() {
  resetInput()
  mouse?.release()
}
function show(name) {
  if (name && state === 'inventory') {
    raid.closeBag()
    inventory.hide()
    state = 'play'
    hud.hidden = false
  }
  if (name && state === 'play') {
    state = 'paused'
    sound.ambience(false)
    release()
  }
  if (page === 'pause' && (name === 'settings' || name === 'help')) previous = 'pause'
  else if (!['settings', 'help'].includes(name)) previous = ''
  page = name
  veil.hidden = !name
  lobby.inert = !!name
  touch.hidden = !(mobile && state === 'play')
  if (!name) {
    dialog.innerHTML = ''
    return
  }
  dialog.classList.toggle('book', name === 'catalog')
  dialog.classList.toggle('chart', name === 'map')
  dialog.classList.toggle('narrow', ['settings', 'pause', 'loading', 'error', 'quit'].includes(name))
  dialog.innerHTML = panel(name, data, raid, mobile)
  dialog.scrollTop = 0
  if (name === 'map') plot()
}
function plot() {
  const current = state === 'paused' ? raid : null
  const target = current ? current.waypoint : nextTarget
  areaMap($('area'), current, nextSites, target)
  for (const b of dialog.querySelectorAll('[data-dest]'))
    b.setAttribute('aria-pressed', String(b.dataset.dest === target?.code))
  $('navHelp').textContent = target
    ? '已标记 ' + target.title + '，再次选择取消'
    : '选择建筑标记入口，入内后指引物资位置。'
}
function mark(site) {
  if (!site) return
  if (state === 'paused') raid.waypoint = raid.waypoint === site ? null : site
  else nextTarget = nextTarget === site ? null : site
  sound.play('click')
  plot()
}
function close(lock = true) {
  if (state === 'inventory') {
    raid.closeBag()
    inventory.hide()
    hud.hidden = false
    resume()
    return
  }
  if (page === 'catalog') {
    show('vault')
    return
  }
  if (page === 'loading') return
  if (page === 'result' || page === 'error') {
    home()
    return
  }
  if (previous === 'pause' || page === 'quit') {
    show('pause')
    return
  }
  if (state === 'paused') {
    resume(lock)
    return
  }
  show('')
}
function resume(lock = true) {
  state = 'play'
  show('')
  last = performance.now()
  if (lock) mouse?.start()
  else if (!mobile) hint('点击战区锁定视角，按 Esc 释放鼠标', 3)
  sound.ambience(true)
}
function home() {
  state = 'home'
  release()
  sound.ambience(false)
  lobby.hidden = false
  world.hidden = hud.hidden = true
  raid = null
  show('')
  refresh()
}
function event(kind, value) {
  if (kind === 'browse') {
    state = 'inventory'
    release()
    hud.hidden = true
    touch.hidden = true
    inventory.show(raid)
    sound.play('browse')
    return
  }
  if (kind === 'reveal') {
    inventory.reveal(value)
    return
  }
  if (kind === 'interrupt') {
    close()
    hint(value || '受到攻击，已退出整备', 2.3, '#ff9b65')
    return
  }
  if (kind === 'finish') {
    inventory.hide()
    hud.hidden = false
    settle(data, raid, value.win, value.reason)
    state = 'result'
    release()
    save()
    sound.ambience(false)
    sound.play(value.win ? 'win' : 'loss')
    show('result')
    return
  }
  if (kind === 'text') {
    hint(value)
    return
  }
  if (kind === 'down')
    hint(value.kind === 'soldier' ? '巡逻兵已击退   ·   可搜索背囊' : '巡逻机已击毁   ·   可搜索残骸', 1.8)
  if (kind === 'support') {
    if (state === 'inventory') message('警报已传出，附近巡逻兵正在赶来')
    else hint('巡逻兵收到警报，正在赶来', 1.6, '#ffae6b')
    return
  }
  if (kind === 'alert' && state === 'inventory') message('巡逻兵正在接近，注意周围')
  if (kind === 'scan') hint('扫描完成   ·   信号持续 5 秒', 1.6, '#95f7ff')
  sound.play(kind)
  if (['pulse', 'hit', 'down'].includes(kind)) scene.effect(kind, value)
}
function hint(msg, time = 2.45, color) {
  info = { msg, until: raid.elapsed + time, color, mobile }
}
async function start() {
  if (state === 'loading') return
  state = 'loading'
  show('loading')
  resetInput()
  sound.play('enter')
  world.hidden = false
  mouse?.start()
  try {
    if (!scene) {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      scene = await createScene(world, data.settings.quality)
    }
    raid = new Raid(data.mods, event, nextSites)
    raid.waypoint = nextTarget
    nextTarget = null
    nextSites = rollSites()
    info = { mobile }
    render()
    lobby.hidden = true
    hud.hidden = false
    state = 'play'
    show('')
    sound.ambience(true)
    if (document.hidden || !document.hasFocus()) show('pause')
    last = performance.now()
  } catch (err) {
    console.error(err)
    state = 'error'
    release()
    world.hidden = hud.hidden = true
    show('error')
  }
}
function render() {
  scene.draw(raid)
  if (state === 'inventory') inventory.tick()
  else drawHUD(hud, raid, scene, info)
}
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    message('当前窗口不支持全屏')
  }
}
function action(name, i) {
  sound.start()
  if (name !== 'start') sound.play('click')
  switch (name) {
    case 'start':
      start()
      break
    case 'audio':
      data.settings.muted = !data.settings.muted
      save()
      if (page === 'settings') show(page)
      break
    case 'full':
      toggleFullscreen()
      break
    case 'close':
      close()
      break
    case 'resume':
      resume()
      break
    case 'home':
      home()
      break
    case 'abandon':
      raid.finish(false, '主动放弃行动')
      break
    case 'sell': {
      const n = sell(data)
      save()
      show('vault')
      message('已出售物资   +' + fmt(n) + ' 信用点')
      break
    }
    case 'upgrade':
      if (upgrade(data, i)) {
        save()
        show('vault')
        message('装备升级完成')
        sound.play('ready')
      }
      break
    case 'bag':
      raid.browse()
      break
    default:
      show(name)
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]')
  if (b && !b.disabled) {
    b.blur()
    action(b.dataset.act, Number(b.dataset.index))
  } else if (e.target === veil && !['result', 'quit', 'pause'].includes(page)) close()
})
dialog.addEventListener('click', (e) => {
  if (page === 'map') {
    const link = e.target.closest('[data-dest]')
    if (link) mark(cabins.find((v) => v.code === link.dataset.dest))
    else if (e.target.id === 'area') {
      const r = e.target.getBoundingClientRect()
      mark(
        venueAt({
          x: bounds.west + ((e.clientX - r.left) * width) / r.width,
          z: bounds.north + ((e.clientY - r.top) * depth) / r.height,
        })
      )
    }
    return
  }
  const filter = e.target.closest('[data-grade]')
  if (!filter) return
  for (const node of dialog.querySelectorAll('[data-grade]')) node.classList.toggle('chosen', node === filter)
  for (const card of dialog.querySelectorAll('[data-rank]'))
    card.hidden = filter.dataset.grade !== '-1' && filter.dataset.grade !== card.dataset.rank
})
dialog.addEventListener('input', (e) => {
  const k = e.target.dataset.setting
  if (!k) return
  const v = Number(e.target.value)
  data.settings[k] = v
  if (k === 'quality') {
    scene?.resize(v)
    if (raid) render()
  } else $('val-' + k).textContent = v
  if (k === 'volume' && v > 0) data.settings.muted = false
  save()
})
dialog.addEventListener('change', (e) => {
  if (e.target.dataset.setting === 'volume') {
    show('settings')
    sound.play('ready')
  }
})
document.addEventListener('fullscreenchange', refresh)
document.addEventListener('keydown', (e) => {
  const k = e.code
  if (state === 'inventory') {
    if (['Tab', 'Space', 'Escape', 'KeyR', 'Delete', 'KeyF'].includes(k)) e.preventDefault()
    if (e.repeat) return
    if (k === 'Escape') close()
    else inventory.handleKey(k)
    return
  }
  if (e.repeat) return
  if ((k === 'Tab' && raid) || ((k === 'Space' || k.startsWith('Arrow')) && state === 'play'))
    e.preventDefault()
  if (state === 'loading') return
  if (page) {
    if (
      k === 'Escape' ||
      (k === 'KeyM' && page === 'map') ||
      (k === 'KeyH' && page === 'help') ||
      (k === 'KeyP' && page === 'pause')
    ) {
      e.preventDefault()
      close(k !== 'Escape')
    }
    return
  }
  if (e.altKey || e.metaKey || (e.ctrlKey && state !== 'play')) return
  if (k === 'KeyH' || k === 'KeyM') {
    show(k === 'KeyH' ? 'help' : 'map')
    return
  }
  if (state === 'home' && k === 'Enter' && !e.target.closest('button')) {
    action('start')
    return
  }
  if (state !== 'play') return
  if (k === 'Escape' || k === 'KeyP') {
    show('pause')
    return
  }
  if (k === 'Tab') {
    raid.browse()
    return
  }
  mouse?.request()
  controls[k] = true
  raid.action(k)
})
document.addEventListener('keyup', (e) => {
  controls[e.code] = false
})
function look(dx, dy) {
  const sens = (0.00052 + data.settings.sensitivity * 0.000033) * (1 - raid.focus * 0.55)
  raid.turn(dx * sens, dy * sens)
}
world.addEventListener('mousedown', (e) => {
  if (state !== 'play' || mobile) return
  sound.start()
  if (!document.pointerLockElement) mouse?.start()
  if (e.button === 0) {
    controls.fire = true
    raid.fire()
  }
  if (e.button === 2) controls.aim = true
})
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) controls.fire = false
  if (e.button === 2) controls.aim = false
})
document.addEventListener('contextmenu', (e) => {
  if (state === 'play') e.preventDefault()
})
function blur() {
  resetInput()
  if (state === 'play' || state === 'inventory') show('pause')
}
window.addEventListener('blur', blur)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
})

const stick = $('stick'),
  touches = new Map()
function moveFinger(e) {
  const f = touches.get(e.pointerId)
  if (!f || state !== 'play') return
  if (f.mode === 'stick') {
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2
    const scale = Math.max(37, Math.hypot(x, y))
    controls.forward = -y / scale
    controls.side = x / scale
    controls.ShiftLeft = controls.forward > 0.85
    stick.firstElementChild.style.transform =
      'translate(' + (x / scale) * 30 + 'px,' + (y / scale) * 30 + 'px)'
  } else if (f.mode === 'look' || f.mode === 'fire') look((e.clientX - f.x) * 2.2, (e.clientY - f.y) * 2.2)
  f.x = e.clientX
  f.y = e.clientY
}
touch.addEventListener('pointerdown', (e) => {
  // Let menu buttons finish the tap before swapping the overlay under the finger.
  if (e.target.closest('[data-act]')) return
  e.preventDefault()
  const mode = e.target.closest('button')?.dataset.touch || (e.target.closest('#stick') ? 'stick' : 'look')
  if (mode === 'aim') {
    controls.aim = !controls.aim
    return
  }
  touches.set(e.pointerId, { mode, x: e.clientX, y: e.clientY })
  touch.setPointerCapture(e.pointerId)
  if (mode !== 'look' && mode !== 'stick') {
    controls[mode] = true
    raid.action(mode)
    if (mode === 'fire') raid.fire()
  }
  moveFinger(e)
})
touch.addEventListener('pointermove', moveFinger)
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
  touch.addEventListener(name, (e) => {
    const f = touches.get(e.pointerId)
    if (!f) return
    if (f.mode === 'stick') {
      controls.forward = controls.side = 0
      controls.ShiftLeft = false
      stick.firstElementChild.style.transform = ''
    } else controls[f.mode] = false
    touches.delete(e.pointerId)
  })

const snow = $('flakes'),
  flakes = Array.from({ length: 152 }, () => [Math.random(), Math.random(), Math.random()])
function resize() {
  const scale = Math.min(1.7, devicePixelRatio)
  hud.width = innerWidth * scale
  hud.height = innerHeight * scale
  snow.width = innerWidth
  snow.height = innerHeight
  scene?.resize()
  if (raid && state !== 'play') render()
}
window.addEventListener('resize', resize)
let dust = 0
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
function wind(t) {
  if (!motion || t - dust < 33) return
  dust = t
  const c = snow.getContext('2d'),
    w = snow.width,
    h = snow.height
  c.clearRect(0, 0, w, h)
  for (const [u, v, r] of flakes) {
    const x = (u * w + t * 0.000045 * w * (0.19 + r) + 26 * Math.sin(t * 0.0004 + v * 9)) % w
    const y = (v * h + t * 0.000049 * h * (0.17 + r)) % h
    c.strokeStyle = 'rgba(228,245,255,' + (0.12 + 0.51 * r) + ')'
    c.lineWidth = 0.55 + 1.51 * r
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 3 * r, y + 1.5 * r)
    c.stroke()
  }
}
function loop(now) {
  requestAnimationFrame(loop)
  if (!lobby.hidden) wind(now)
  if (state !== 'play' && state !== 'inventory') return
  let dt = clamp((now - last) / 1000, 0, 0.25)
  last = now
  while (dt > 0 && (state === 'play' || state === 'inventory')) {
    const step = Math.min(0.016, dt)
    raid.tick(step, controls)
    dt -= step
  }
  if (state === 'play' || state === 'inventory') render()
}
refresh()
resize()
requestAnimationFrame(loop)
$('boot').remove()
lobby.removeAttribute('data-loading')
lobby.removeAttribute('aria-busy')
window.addEventListener('load', () => requestAnimationFrame(loadDetails), { once: true })
