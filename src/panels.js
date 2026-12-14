import { icon } from './icons.js'
import { fmt, clock } from './hud.js'
import { items, mods, sum } from './economy.js'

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
function goods(id, n, discard = false) {
  const [name, value, tier, svg] = items[id]
  const col = ['#90c4d6', '#63e5cf', '#d698ff', '#ffb647'][tier]
  const tag = discard ? 'button' : 'div'
  return (
    '<' +
    tag +
    ' style="--rarity:' +
    col +
    '" ' +
    (discard ? 'data-act="discard" data-index="' + n + '" title="丢弃' + name + '"' : '') +
    '>' +
    icon(svg) +
    '<span>' +
    name +
    (discard ? '' : ' ×' + n) +
    '<br><b>' +
    fmt(value) +
    '</b></span>' +
    (discard ? icon('drop', 'remove') : '') +
    '</' +
    tag +
    '>'
  )
}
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
        '<p class="explain">搜索带有<span class="warm">黄色或紫色菱形</span>的物资箱，收集至少一件物资。抵达<span class="good">绿色 A 或 B 撤离区</span>后，留在圈内 4 秒即可带回背包。失去生命或超过 12 分钟将丢失本局物资。</p>' +
        (touch
          ? '<p>左侧摇杆移动，推到底冲刺，滑动右侧转向。长按搜索或脉冲按钮，轻点瞄准切换视野。</p>'
          : '<div class="hotkeys">' +
            keys.map(([a, b]) => '<div class="row">' + a + '<kbd>' + b + '</kbd></div>').join('') +
            '</div>') +
        '<p class="explain">扫描可在 5 秒内显示附近的物资与巡逻机。撤离后在战备仓库出售物资，为下一局升级装备。</p>'
      )
    case 'map':
      return (
        head('战区地图') +
        '<canvas id="area"></canvas><div class="legend"><span>▲ 你的位置</span><span class="warm">◆ 物资箱</span><span style="color:#edb5ff">◆ 稀有物资</span><span class="good">◉ 撤离区</span></div>'
      )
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
    case 'vault': {
      const value = stash.reduce((v, n, i) => v + items[i][1] * n, 0)
      return (
        head('战备仓库') +
        '<div class="row">可用信用点' +
        coin(data.credits) +
        '</div><h3>回收物资</h3>' +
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
        total('击毁巡逻机', stats.kills) +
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
    case 'bag':
      return (
        head('行动背包') +
        '<div class="row"><span>已用空间　<b>' +
        game.bag.length +
        ' / ' +
        game.capacity +
        '</b></span>' +
        coin(sum(game.bag)) +
        '</div>' +
        (game.bag.length
          ? '<div class="stock">' +
            game.bag.map((id, i) => goods(id, i, true)).join('') +
            '</div><p>选择物资可将其丢弃，丢弃后无法找回。</p>'
          : '<div class="empty">背包为空，靠近物资箱并长按搜索。</div>') +
        '<div class="pair">' +
        btn('close', '返回战区', 'primary') +
        '</div>'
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
        '<p>放弃后会失去背包内的所有物资，并记为一次撤离失败。</p><div class="pair">' +
        btn('pause', '返回') +
        btn('abandon', '放弃行动', 'primary') +
        '</div>'
      )
    case 'result': {
      const { win, reason, kills, seconds, value, haul } = log[0]
      return (
        '<div class="result ' +
        (win ? 'good' : 'bad') +
        '">' +
        (win ? '撤离成功' : '撤离失败') +
        '</div><p>极昼前哨　/　' +
        reason +
        '</p><br><div class="totals">' +
        total('行动耗时', clock(seconds)) +
        total('击毁巡逻机', kills) +
        total('带回价值', fmt(value)) +
        '</div>' +
        (win
          ? '<h3>已存入战备仓库</h3><div class="stock">' +
            items
              .map((_, id) => {
                const n = haul.filter((i) => id === i).length
                return n ? goods(id, n) : ''
              })
              .join('') +
            '</div>'
          : '<p class="explain">本局损失物资 ' +
            haul.length +
            ' 件，价值 ' +
            fmt(sum(haul)) +
            ' 信用点。</p>') +
        '<div class="pair">' +
        btn('home', '返回大厅') +
        btn('start', '再来一局', 'primary') +
        '</div>'
      )
    }
    case 'loading':
      return '<h2>正在进入极昼前哨…</h2><p class="explain">正在载入地形、材质和巡逻机</p>'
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
