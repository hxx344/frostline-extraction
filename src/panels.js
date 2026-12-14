import { cabins, width, depth, start, dist, destination } from './zone.js'
import { goods, catalog } from './loot-view.js'
import { icon } from './icons.js'
import { fmt, clock } from './hud.js'
import { items, mods } from './economy.js'

const btn = (action, title, type = 'secondary', more = '') =>
  '<button data-act="' + action + '" class="' + type + '" ' + more + '>' + title + '</button>'
const head = (title, canClose = true) =>
  '<div class="panelhead"><h2><span class="slashes"></span>' +
  title +
  '</h2>' +
  (canClose ? btn('close', icon('close'), 'close', 'aria-label="关闭"') : '') +
  '</div>'
const coin = (n) => '<span class="coin">' + icon('credit') + '<b>' + fmt(n) + '</b></span>'
const total = (s, v) => '<div><small>' + s + '</small><b>' + v + '</b></div>'
const keys = [
  ['移动', 'W A S D'],
  ['转向', '鼠标 / 方向键'],
  ['发射脉冲', '左键'],
  ['精准瞄准', '右键'],
  ['搜索物资', '长按 F'],
  ['能量充能', 'R'],
  ['冲刺', 'Shift'],
  ['跳跃 / 蹲下', '空格 / C'],
  ['扫描信号', 'Q'],
  ['医疗包', 'V'],
  ['战区地图', 'M'],
  ['背包', 'Tab'],
  ['操作指南', 'H'],
  ['暂停', 'Esc / P'],
]
export function panel(name, data, game, touch) {
  const { settings: s, stats, log, stash } = data
  switch (name) {
    case 'help':
      return (
        head('操作指南') +
        '<p class="explain">出生点附近有 1 个货运箱，7 座可进入的建筑里各有 1 个物资箱。打开战区地图选择建筑即可导航。紫色菱形标记密封研究箱。带上至少一件物资，抵达<span class="good">绿色 A 或 B 撤离区</span>后，留在圈内 4 秒即可带回背包。倒地或超时会丢失普通背包中的物资，保险舱内的物资仍会入库。</p>' +
        (touch
          ? '<p>左侧摇杆移动，推到底冲刺，滑动右侧转向。长按搜索或脉冲按钮，轻点瞄准切换视野。</p>'
          : '<div class="hotkeys">' +
            keys.map(([a, b]) => '<div class="row">' + a + '<kbd>' + b + '</kbd></div>').join('') +
            '</div>') +
        '<p class="explain">巡逻兵和无人机会呼叫附近的支援。开箱后物资会逐件揭示，双击快速转移，拖动或点选后放入目标格。整理时战区照常运行，受击会中断搜索。扫描可短暂标记物资、巡逻兵和无人机。</p>'
      )
    case 'map':
      return head('战区地图') + mapPanel(game)
    case 'settings':
      return (
        head('设置') +
        [
          ['音效音量', 'volume'],
          ['视角灵敏度', 'sensitivity'],
        ]
          .map(
            ([label, k]) =>
              '<label class="setting">' +
              label +
              '<input type="range" data-setting="' +
              k +
              '" min="' +
              (k === 'volume' ? 0 : 5) +
              '" max="100" value="' +
              s[k] +
              '"><b id="val-' +
              k +
              '">' +
              s[k] +
              '</b></label>'
          )
          .join('') +
        '<label class="setting">画面质量<select data-setting="quality">' +
        ['流畅', '均衡', '精细']
          .map(
            (q, i) =>
              '<option value="' + i + '" ' + (s.quality === i ? 'selected' : '') + '>' + q + '</option>'
          )
          .join('') +
        '</select></label>' +
        '<div class="setting">游戏声音' +
        btn('audio', icon(s.muted ? 'mute' : 'sound') + (s.muted ? '已关闭' : '已开启')) +
        '</div><div class="pair">' +
        btn('close', '完成', 'primary') +
        '</div>'
      )
    case 'catalog':
      return catalog(data)
    case 'vault': {
      const value = stash.reduce((v, n, i) => v + items[i][1] * n, 0)
      return (
        head('战备仓库') +
        '<div class="row">可用信用点' +
        coin(data.credits) +
        '</div><div class="vaultLink"><h3>回收物资</h3>' +
        btn('catalog', icon('crate') + '物资图鉴　' + items.length) +
        '</div>' +
        (value
          ? '<div class="stock">' +
            stash.map((n, i) => (n ? goods(i, n) : '')).join('') +
            '</div><div class="row"><small>全部物资估值</small>' +
            btn('sell', '全部出售　+' + fmt(value), 'primary') +
            '</div>'
          : '<div class="empty">仓库暂无物资<br>携带物资成功撤离后，战利品会自动入库。</div>') +
        '<h3>永久升级</h3>' +
        mods
          .map(([label, svg, detail, cost], id) => {
            const level = data.mods[id],
              price = cost * (level + 1)
            return (
              '<div class="upgrade">' +
              icon(svg) +
              '<div>' +
              label +
              '　<b class="warm">Lv.' +
              level +
              '</b><br><small>' +
              detail +
              '</small></div>' +
              btn(
                'upgrade',
                level === 3 ? '已满级' : coin(price),
                'secondary',
                'data-index="' +
                  id +
                  '" ' +
                  (level === 3 || data.credits < price ? 'disabled' : '') +
                  ' aria-label="升级' +
                  label +
                  '"'
              ) +
              '</div>'
            )
          })
          .join('')
      )
    }
    case 'log':
      return (
        head('行动记录') +
        '<div class="totals">' +
        total('出击次数', stats.runs) +
        total('安全撤离', stats.wins) +
        total('巡逻兵 / 无人机', stats.soldiers + ' / ' + (stats.kills - stats.soldiers)) +
        total('累计带回价值', fmt(stats.value)) +
        '</div><h3>近期行动</h3>' +
        (log.length
          ? log
              .map(
                (r) =>
                  '<div class="log"><span class="' +
                  (r.win ? 'good' : 'bad') +
                  '">' +
                  (r.win ? '撤离成功' : '撤离失败') +
                  '</span><small>' +
                  new Date(r.date).toLocaleString('zh-CN', {
                    hour12: false,
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  }) +
                  '</small><small>' +
                  clock(r.seconds) +
                  '</small>' +
                  coin(r.value) +
                  '</div>'
              )
              .join('')
          : '<div class="empty">尚无行动记录</div>')
      )
    case 'pause':
      return (
        head('行动暂停') +
        '<div class="stack">' +
        btn('resume', '继续行动', 'primary') +
        btn('help', '操作指南') +
        btn('settings', '设置') +
        btn('quit', '放弃行动') +
        '</div>'
      )
    case 'quit':
      return (
        head('放弃本次行动') +
        '<p>放弃后普通背包中的物资会丢失，保险舱里的物资保留。本次记为撤离失败。</p><div class="pair">' +
        btn('pause', '返回') +
        btn('abandon', '放弃行动', 'primary') +
        '</div>'
      )
    case 'result': {
      const { win, reason, kills, soldiers, seconds, value, haul, lost, lostValue } = log[0]
      return (
        '<div class="result ' +
        (win ? 'good' : 'bad') +
        '">' +
        (win ? '撤离成功' : '撤离失败') +
        '</div><p>极昼前哨　/　' +
        reason +
        '</p><br><div class="totals">' +
        total('行动耗时', clock(seconds)) +
        total('巡逻兵 / 无人机', soldiers + ' / ' + (kills - soldiers)) +
        total('带回价值', fmt(value)) +
        '</div>' +
        (!win
          ? '<p class="explain">背包损失 ' + lost + ' 件，价值 ' + fmt(lostValue) + ' 信用点。</p>'
          : '') +
        (haul.length
          ? '<h3>' +
            (win ? '已存入战备仓库' : '保险舱已保留') +
            '</h3><div class="stock">' +
            items
              .map((_, id) => {
                const n = haul.filter((i) => id === i).length
                return n ? goods(id, n) : ''
              })
              .join('') +
            '</div>'
          : '') +
        '<div class="pair">' +
        btn('home', '返回大厅') +
        btn('start', '再来一局', 'primary') +
        '</div>'
      )
    }
    case 'loading':
      return '<h2>正在进入极昼前哨…</h2><p class="explain">正在载入地形、物资和巡逻队</p>'
    case 'error':
      return (
        head('无法进入战区', false) +
        '<p>3D 渲染未能启动。请使用支持 WebGL 2 的浏览器并开启硬件加速。</p><div class="pair">' +
        btn('home', '返回大厅') +
        btn('start', '重试', 'primary') +
        '</div>'
      )
  }
}

export function mapPanel(game) {
  const origin = game?.p ?? start
  return `<div class="mapBody">
   <div class="plot"><canvas id="area" aria-label="极昼前哨战区平面图"></canvas>
    <div class="legend"><span>▲ 你的位置</span><span class="warm">◆ 物资箱</span><span style="color:#edb5ff">◆ 研究箱</span><span class="good">◉ 撤离区</span></div>
   </div>
   <div class="places">
    <div class="mapTitle">建筑导航 <b>${width} × ${depth} m</b></div>
    <div class="destinations">
    ${cabins
      .map(
        (
          v
        ) => `<button data-dest="${v.code}" aria-pressed="false" style="--accent:#${v.light.toString(16).padStart(6, '0')}">
       <strong>${v.code}</strong><span>${v.title}<small>${v.w} × ${v.d} m　·　${v.rooms.length} 个厅室</small></span>
       <b>${Math.ceil(dist(origin, destination(v, origin, game?.boxes)))} m</b>
      </button>`
      )
      .join('')}
    </div>
    <div class="navHelp" id="navHelp"></div>
   </div></div>`
}
