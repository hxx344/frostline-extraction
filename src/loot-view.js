import first from '../art/loot.png'
import second from '../art/loot-1.png'
import third from '../art/loot-2.png'
import { items, rarity, hues } from './economy.js'
import { fmt } from './hud.js'
import { icon } from './icons.js'
import { onDetail } from './online-art.js'

export function installArt() {
  // Large embedded textures can exceed the browser's custom property size.
  const styles = document.createElement('style')
  document.head.append(styles)
  for (const [i, source] of [first, second, third].entries()) {
    const index = styles.sheet.insertRule('.sheet' + i + '{background-image:url("' + source + '")}', i)
    const rule = styles.sheet.cssRules[index]
    onDetail(i ? 'loot-' + i : 'loot', (img) => {
      rule.style.backgroundImage = 'url("' + img.src + '")'
    })
  }
}
// Actual sprite gutters differ slightly between rows. Keep the UV bounds
// independent of the item's backpack orientation and the screen resolution.
const uv = [
  [
    [0, 0, 362, 352],
    [362, 0, 724, 352],
    [724, 0, 1086, 352],
    [1086, 0, 1448, 352],
    [0, 364, 362, 714],
    [362, 364, 724, 714],
    [724, 352, 1086, 714],
    [1086, 364, 1448, 714],
    [0, 717, 362, 1079],
    [362, 717, 724, 1079],
    [724, 717, 1086, 1079],
    [1086, 714, 1448, 1079],
  ],
  [
    [0, 0, 326, 318],
    [326, 0, 646, 318],
    [646, 0, 963, 318],
    [971, 0, 1295, 324],
    [1295, 0, 1619, 324],
    [0, 319, 334, 638],
    [335, 319, 643, 638],
    [646, 319, 968, 638],
    [969, 325, 1294, 638],
    [1295, 325, 1619, 638],
    [0, 639, 324, 965],
    [324, 639, 647, 965],
    [647, 639, 971, 965],
    [971, 639, 1295, 965],
    [1295, 639, 1619, 965],
  ],
  [
    [0, 0, 322, 314],
    [332, 0, 642, 312],
    [657, 0, 946, 308],
    [944, 0, 1268, 308],
    [1280, 0, 1598, 311],
    [0, 315, 325, 627],
    [326, 317, 648, 624],
    [649, 314, 968, 622],
    [972, 310, 1262, 622],
    [1263, 319, 1619, 618],
    [0, 628, 318, 946],
    [319, 625, 646, 948],
    [647, 623, 960, 946],
    [964, 624, 1257, 946],
    [1258, 620, 1619, 949],
  ],
]
export function art(id) {
  const sheet = id < 12 ? 0 : id < 27 ? 1 : 2,
    index = id - [0, 12, 27][sheet]
  const [x, y, right, bottom] = uv[sheet][index]
  const w = right - x,
    h = bottom - y,
    tw = sheet ? 1619 : 1448,
    th = sheet ? 971 : 1086
  return `<span class="lootIcon sheet${sheet}" aria-hidden="true" style="background-size:${(tw * 100) / w}% ${(th * 100) / h}%;background-position:${(x * 100) / (tw - w)}% ${(y * 100) / (th - h)}%"></span>`
}
export function goods(id, n) {
  const [name, value, tier] = items[id]
  return `<div style="--rarity:${hues[tier]}">${art(id)}<span>${name} ×${n}<br><small style="color:var(--rarity)">${rarity[tier]}</small>　<b>${fmt(value)}</b></span></div>`
}
export function catalog(data) {
  return `<div class="panelhead"><h2><span class="slashes"></span>物资图鉴</h2><button data-act="vault" class="close" aria-label="返回仓库">返回仓库 ${icon('close')}</button></div>
    <div class="filters"><button data-grade="-1" class="chosen">全部 ${items.length}</button>${rarity.map((name, i) => `<button data-grade="${i}" style="--rarity:${hues[i]}"><i></i>${name}</button>`).join('')}</div>
    <section class="indexCards">${items
      .map(
        (
          [name, value, tier, w, h, note],
          id
        ) => `<article data-rank="${tier}" style="--rarity:${hues[tier]}" title="${note}">
    <div><strong>${name}</strong><b>${w}×${h}</b></div>${art(id)}
    <div><span>${rarity[tier]}</span><b>₡ ${fmt(value)}</b></div>${data.stash[id] ? `<em>×${data.stash[id]}</em>` : ''}
    </article>`
      )
      .join('')}</section>`
}
