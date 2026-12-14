import { items, sum, hues, rarity } from './economy.js'
import { transfer, takeAll, rotate, planMove, titleOf } from './inventory.js'
import { art } from './loot-view.js'
import { icon } from './icons.js'
import { clock, fmt } from './hud.js'
import { clamp } from './zone.js'

const control = (act, label, cls = '') => `<button data-cmd="${act}" class="${cls}">${label}</button>`
function slot(item, index, chosen, active) {
  const { x, y, w, h, id, known } = item
  const geom = `grid-area:${y + 1}/${x + 1}/span ${h}/span ${w}`
  if (!known)
    return `<div class="unseen ${active ? 'working' : ''}" style="${geom}">${active ? icon('scan') + '<i></i>' : '?'}</div>`
  const [name, value, tier] = items[id]
  return `<button class="token ${chosen ? 'picked' : ''} ${w > 1 ? 'wide' : ''}" data-pos="${index}" style="${geom};--rarity:${hues[tier]}" aria-label="${name} ${rarity[tier]} ${fmt(value)}" title="${name} · ${rarity[tier]} · ${fmt(value)}">
    ${art(id)}<b>${fmt(value)}</b>${w > 1 ? `<span>${name}</span>` : ''}
    </button>`
}
function board(name, grid, selected) {
  const next = grid.pending
  return `<div class="board" data-grid="${name}" style="--cols:${grid.w};--rows:${grid.h}">
    ${grid.list.map((p, i) => slot(p, i, p === selected, p === next)).join('')}</div>`
}
function details(p, area) {
  if (!p)
    return `<div class="noSelection">${icon('reticle')}<strong>选择一件物资</strong><span>查看估值和占用空间</span></div>`
  const [name, value, rank, , , note] = items[p.id]
  const canUse = p.id === 9 || p.id === 10
  return `<div class="inspected" style="--rarity:${hues[rank]}">
    <div class="showpiece">${art(p.id)}<span>${rarity[rank]}</span></div>
    <div class="description"><strong>${name}</strong><p>${note}</p>
    <div><span>物资估值</span><b>₡ ${fmt(value)}</b></div>
    <div><span>每格价值</span><b>₡ ${fmt(Math.round(value / p.w / p.h))}</b></div>
    <div><span>占用空间</span><b>${p.w} × ${p.h}</b></div></div>
    <div class="choices">
      ${control('fast', icon('arrows') + (area === 'pack' ? '放入左侧' : '移入背包'), 'prior')}
      ${area !== 'safe' ? control('safe', icon('lock') + '存入保险舱') : ''}
      ${canUse ? control('use', icon('plus') + '使用') : ''}
      ${p.w !== p.h ? control('rotate', icon('rotate') + '旋转') : ''}
      ${area !== 'source' ? control('drop', icon('down') + '丢至地面') : ''}
    </div></div>`
}

export class PackView {
  constructor(el, close, message, sound, mobile) {
    this.el = el
    this.close = close
    this.message = message
    this.sound = sound
    this.mobile = mobile
    el.addEventListener('click', (e) => {
      const cmd = e.target.closest('[data-cmd]')?.dataset.cmd
      if (cmd) this.command(cmd)
      else if (e.detail === 0 && e.target.closest('.token')) this.tap(e.target.closest('.token'))
    })
    el.addEventListener('contextmenu', (e) => e.preventDefault())
    el.addEventListener('pointerdown', (e) => this.down(e))
    el.addEventListener('pointermove', (e) => this.motion(e))
    el.addEventListener('pointerup', (e) => this.up(e))
    el.addEventListener('pointercancel', () => this.cancel())
  }
  show(game) {
    this.game = game
    this.source = game.container
    this.grids = { source: this.source.grid, pack: game.pack, safe: game.secure }
    this.el.hidden = false
    this.selected = null
    this.lastTap = null
    this.el.style.setProperty('--packH', game.pack.h)
    this.paint()
  }
  hide() {
    if (this.drag && this.el.hasPointerCapture(this.drag.id)) this.el.releasePointerCapture(this.drag.id)
    this.cancel()
    this.el.hidden = true
    this.el.innerHTML = ''
    this.game = null
    this.grids = null
    this.source = null
    this.selected = null
  }
  region(item) {
    return Object.keys(this.grids).find((k) => this.grids[k].list.includes(item))
  }
  reveal(p) {
    const rank = items[p.id][2]
    this.sound.play('reveal', rank)
    this.paint()
    if (this.drag?.active) return
    const index = this.grids.source.list.indexOf(p)
    const slot = this.el.querySelector('[data-grid="source"] [data-pos="' + index + '"]')
    if (slot) {
      slot.classList.add('revealed')
      if (rank >= 3) slot.classList.add('valuable')
    }
  }
  paint() {
    if (!this.game || this.drag?.active) return
    const {
      game: g,
      grids: { source, pack, safe },
      el,
    } = this
    if (!this.region(this.selected))
      this.selected = source.list.find((p) => p.known) || pack.list[0] || safe.list[0]
    const selected = this.selected,
      region = this.region(selected),
      found = source.ids
    const text = source.pending ? '搜索中' : source.list.length ? '已识别' : '暂无物资'
    const scroll = el.scrollTop
    el.innerHTML = `<div class="packHead">
      <div class="packMark">${icon('pack')}<strong>战地物资</strong></div>
      <div class="liveTimer"><i></i>战区实时运行 <b id="liveTime">${clock(g.time)}</b></div>
      <div class="vitals">${icon('plus')}<b>${g.hp}</b>${icon('shield')}<b>${g.armor}</b></div>
      ${control('close', '返回战区 ' + icon('close'), 'leave')}
    </div>
    <div class="packBody">
      <div class="lane">
        <div class="bar">${icon('crate')}<strong>${titleOf(this.source)}</strong><span class="scanStatus" id="scanStatus">${text}</span></div>
        ${board('source', source, selected)}
        <div class="scanMeter"><i id="sweep"></i></div>
        <div class="haulInfo"><span>可取 ${found.length} 件</span><b>₡ ${fmt(sum(found))}</b></div>
        <button data-cmd="all" class="primary takeAll" ${!found.length ? 'disabled' : ''}>${icon('down')}${source.pending ? '拾取已识别物资' : '全部拾取'}${this.mobile ? '' : '<kbd>Space</kbd>'}</button>
      </div>
      <div class="lane">
        <div class="bar">${icon('pack')}<strong>行动背包</strong><b>${pack.used} / ${g.capacity}</b>${control('sort', icon('sort') + '整理', 'sort')}</div>
        ${board('pack', pack, selected)}
        <div class="haulInfo"><span>携带总值</span><b>₡ ${fmt(sum(g.bag))}</b></div>
        <div class="safePane">${board('safe', safe, selected)}
        <div><strong>${icon('lock')}保险舱</strong><span>行动失败仍能带回</span></div></div>
      </div>
      <div class="lane inspection"><div class="bar">${icon('info')}<strong>物资详情</strong></div>
        ${details(selected, region)}
      </div>
    </div>
    <div class="packTips">${this.mobile ? '点选后触碰目标格，或拖动物资。双击快速转移。' : '拖放或点选空格移动　　双击 / 右键 快速转移　　R 旋转　　Tab 关闭'}<span>受击会中断搜索</span></div>`
    el.scrollTop = scroll
    this.tick()
  }
  tick() {
    if (!this.game) return
    const time = clock(this.game.time)
    const clockEl = this.el.querySelector('#liveTime')
    if (clockEl.textContent !== time) clockEl.textContent = time
    const pending = this.grids.source.pending
    if (pending) {
      const status = this.el.querySelector('#scanStatus')
      const label = '搜索中  ' + pending.left.toFixed(1) + ' s'
      if (status.textContent !== label) status.textContent = label
      this.el.querySelector('#sweep').style.transform = 'scaleX(' + (1 - pending.left / pending.seconds) + ')'
    }
  }
  command(cmd) {
    if (!this.game) return
    if (this.drag && cmd !== 'close' && !(cmd === 'rotate' && this.drag.active)) return
    this.lastTap = null
    if (cmd === 'close') {
      this.close()
      return
    }
    const p = this.selected,
      { pack, safe, source } = this.grids,
      loc = this.region(p),
      origin = this.grids[loc]
    let ok = false,
      notice = ''
    if (cmd === 'sort') {
      ok = pack.sort()
      notice = ok ? '背包已整理' : '当前布局无法再压缩'
    } else if (cmd === 'all') {
      const n = takeAll(source, pack)
      ok = n > 0
      notice = source.ids.length
        ? '空间不足，剩余物资留在原处'
        : ok
          ? '已拾取 ' + n + ' 件物资'
          : '暂无已识别物资'
      this.selected = null
    } else if (origin) {
      if (cmd === 'rotate') {
        if (this.drag?.active) {
          this.drag.rotated = !this.drag.rotated
          this.preview(this.drag)
          return
        }
        ok = rotate(origin, p)
      } else if (cmd === 'use') {
        ok = this.game.use(origin, p)
        notice = ok ? '已使用' + items[p.id][0] : '当前状态已满'
      } else if (cmd === 'drop') {
        ok = this.game.drop(origin, p)
        if (ok) notice = '已放在脚下，可重新拾取'
      } else if (cmd === 'safe' || cmd === 'fast') {
        const dest = cmd === 'safe' ? safe : loc === 'pack' ? source : pack
        ok = transfer(origin, p, dest)
        if (ok && loc === 'source') this.selected = null
      }
    } else return
    if (!ok && !notice) notice = '没有合适的空位，请整理后再试'
    if (notice) this.message(notice)
    if (ok) this.sound.play(cmd === 'sort' ? 'click' : 'loot')
    this.paint()
  }
  handleKey(k) {
    if (['Tab', 'KeyF'].includes(k)) this.command('close')
    else if (k === 'Space') this.command('all')
    else if (k === 'KeyR') this.command('rotate')
    else if (k === 'Delete' && this.region(this.selected) !== 'source') this.command('drop')
  }
  fromNode(node) {
    const id = node.closest('[data-grid]').dataset.grid
    return this.grids[id].list[Number(node.dataset.pos)]
  }
  tap(node, quick = false) {
    const p = this.fromNode(node)
    if (!p?.known) return
    const now = performance.now()
    const double = this.lastTap === p && now - this.tapTime < 370
    this.selected = p
    this.lastTap = p
    this.tapTime = now
    this.sound.play('click')
    if (double || quick) {
      this.lastTap = null
      this.command('fast')
    } else this.paint()
  }
  down(e) {
    const area = e.target.closest('[data-grid]')
    if (!area || this.drag || !this.game) return
    const node = e.target.closest('.token')
    if (!node) {
      if (this.selected && !e.target.closest('.unseen')) {
        const move = this.target(e.clientX, e.clientY, 0, 0)
        if (move) this.place(move, false)
      }
      return
    }
    if (e.button === 2) {
      this.tap(node, true)
      return
    }
    if (e.button !== 0) return
    const p = this.fromNode(node)
    const rect = node.getBoundingClientRect()
    this.drag = {
      id: e.pointerId,
      item: p,
      node,
      x: e.clientX,
      y: e.clientY,
      ux: (e.clientX - rect.left) / rect.width,
      uy: (e.clientY - rect.top) / rect.height,
      rotated: false,
    }
    this.el.setPointerCapture(e.pointerId)
  }
  target(x, y, ax, ay) {
    for (const area of this.el.querySelectorAll('[data-grid]')) {
      const r = area.getBoundingClientRect()
      if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) continue
      const grid = this.grids[area.dataset.grid],
        cell = r.width / grid.w
      const col = Math.floor((x - r.left) / cell) - ax,
        row = Math.floor((y - r.top) / cell) - ay
      return { grid, area, x: col, y: row }
    }
    return null
  }
  motion(e) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
      d.active = true
      this.selected = d.item
      d.ghost = d.node.cloneNode(true)
      d.ghost.classList.add('ghost')
      this.el.append(d.ghost)
      d.node.classList.add('inHand')
    }
    d.x = e.clientX
    d.y = e.clientY
    this.preview(d)
  }
  preview(d) {
    const p = d.item,
      from = this.grids[this.region(p)]
    const w = d.rotated ? p.h : p.w,
      h = d.rotated ? p.w : p.h
    const ax = clamp(Math.floor(d.ux * w), 0, w - 1),
      ay = clamp(Math.floor(d.uy * h), 0, h - 1)
    const cell = this.el.querySelector('[data-grid="pack"]').getBoundingClientRect().width / 5
    Object.assign(d.ghost.style, {
      left: d.x - (ax + 0.5) * cell + 'px',
      top: d.y - (ay + 0.5) * cell + 'px',
      width: w * cell + 'px',
      height: h * cell + 'px',
    })
    d.move = this.target(d.x, d.y, ax, ay)
    this.el.querySelector('.fit')?.remove()
    if (!d.move) return
    const { grid, x, y, area } = d.move
    const valid = planMove(from, p, grid, x, y, d.rotated)
    const mark = document.createElement('div')
    mark.className = 'fit' + (valid ? '' : ' invalid')
    Object.assign(mark.style, {
      width: w * cell + 'px',
      height: h * cell + 'px',
      top: y * cell + 'px',
      left: x * cell + 'px',
    })
    area.append(mark)
  }
  place(move, rotated) {
    const p = this.selected,
      origin = this.grids[this.region(p)]
    if (!transfer(origin, p, move.grid, move.x, move.y, rotated)) this.message('这里放不下，物资已留在原位')
    else this.sound.play('loot')
    this.paint()
  }
  up(e) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.drag = null
    if (!d.active) {
      this.tap(d.node)
      return
    }
    if (d.move) this.place(d.move, d.rotated)
    else this.paint()
  }
  cancel() {
    if (this.drag) {
      this.drag = null
      this.paint()
    }
  }
}
