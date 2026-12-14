const extras = typeof __EXTRA_ART__ === 'undefined' ? null : __EXTRA_ART__
const waiting = new Map()
const ready = new Map()

// None of these optional high-resolution downloads may delay a control or frame.
export function onDetail(name, apply) {
  if (!extras?.[name]) return
  if (ready.has(name)) {
    apply(ready.get(name))
    ready.delete(name)
  } else waiting.set(name, apply)
}
export function loadDetails() {
  if (!extras) return
  for (const name of ['lobby', 'horizon', 'plating', 'ice', 'loot', 'loot-1', 'loot-2']) {
    const img = new Image()
    img.decoding = 'async'
    img.fetchPriority = name === 'lobby' ? 'auto' : 'low'
    img.onload = () => {
      const apply = waiting.get(name)
      if (apply) {
        waiting.delete(name)
        apply(img)
      } else ready.set(name, img)
    }
    img.src = extras[name].url
  }
  // A pending stylesheet can block font layout in WebKit. Install it only
  // after it is available in full, so a stalled connection keeps system fonts.
  fetch(extras.fonts, { priority: 'low' })
    .then((r) => (r.ok ? r.text() : null))
    .then((css) => {
      if (!css) return
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
    })
    .catch(() => {})
}

// Allocate a fixed-size surface only for a preview. Three.js texture clones
// share its source, so the ice and sky can sharpen without replacing materials.
export function detailSurface(name, preview, changed) {
  if (!extras) return preview
  if (ready.has(name)) {
    const full = ready.get(name)
    ready.delete(name)
    return full
  }
  const canvas = document.createElement('canvas')
  const meta = extras[name]
  canvas.width = meta.w
  canvas.height = meta.h
  const c = canvas.getContext('2d')
  if (!c) return preview
  const paint = (img) => c.drawImage(img, 0, 0, canvas.width, canvas.height)
  paint(preview)
  onDetail(name, (img) => {
    paint(img)
    changed()
  })
  return canvas
}
