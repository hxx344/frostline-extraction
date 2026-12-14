import { build, transform } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'

const options = {
  entryPoints: ['src/main.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  target: ['es2020'],
  loader: { '.png': 'dataurl' },
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
}
const read = (name) => readFile(name, 'utf8')
const { version } = JSON.parse(await read('package.json'))
const template = (await read('src/page.html')).replace('/*VERSION*/', version)
const css = (await read('src/style.css')) + '\n' + (await read('src/inventory.css'))
const fontPath = 'node_modules/@fontsource/'
const asFont = async (path) =>
  'url(data:font/woff2;base64,' + (await readFile(fontPath + path)).toString('base64') + ')'
let faces =
  '@font-face{font-family:Raj;font-weight:100 900;font-display:swap;src:' +
  (await asFont('rajdhani/files/rajdhani-latin-600-normal.woff2')) +
  '}'
const raw = await read(fontPath + 'noto-sans-sc/900.css')
const letters = [...'霜线行动极昼前哨撤离成功失败'].map((c) => c.codePointAt(0))
for (const [, path, range] of raw.matchAll(/src: url\(\.\/(.*?\.woff2)\)[^;]+;\s*unicode-range: ([^;]+);/g)) {
  if (
    range.split(',').some((r) => {
      const [lo, hi = lo] = r
        .trim()
        .slice(2)
        .split('-')
        .map((n) => parseInt(n, 16))
      return letters.some((n) => n >= lo && n <= hi)
    })
  ) {
    faces +=
      '@font-face{font-family:Polar;font-weight:100 900;font-display:swap;unicode-range:' +
      range +
      ';src:' +
      (await asFont('noto-sans-sc/' + path)) +
      '}'
  }
}
const licenses = await Promise.all(
  ['three', '@fontsource/noto-sans-sc', '@fontsource/rajdhani'].map((name) =>
    read('node_modules/' + name + '/LICENSE')
  )
)
function documentFor(styles, script) {
  return template
    .replace('/*STYLE*/', () => styles)
    .replace('/*APP*/', () => script)
    .replace('<!--LICENSE-->', '<!--\n' + licenses.join('\n') + '\n-->')
}
const site = 'dist/site'
await mkdir(site, { recursive: true })
// Preserve original textures, icons and fonts in the fully offline edition.
const standalone = await build(options)
const offline = documentFor(faces + css, standalone.outputFiles[0].text)
await writeFile('dist/Frostline.html', offline)
console.log('Frostline.html • ' + (Buffer.byteLength(offline) / 1048576).toFixed(2) + ' MiB')

// The online edition can start a complete raid from the initial HTTP response.
// Only higher resolution art and the two custom fonts use additional requests.
async function extra(name, ext, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12)
  const file = `${name}-${hash}.${ext}`
  await writeFile(site + '/' + file, bytes)
  return file
}
const assets = { fonts: await extra('fonts', 'css', faces) }
const previews = {}
const widths = { lobby: 540, plating: 192, ice: 192, horizon: 640, loot: 390, 'loot-1': 416, 'loot-2': 416 }
for (const [name, width] of Object.entries(widths)) {
  const image = sharp('art/' + name + '.png')
  const { data, info } = await image.clone().webp({ quality: 90 }).toBuffer({ resolveWithObject: true })
  assets[name] = { url: await extra(name, 'webp', data), w: info.width, h: info.height }
  const small = await image.resize({ width }).webp({ quality: 65, alphaQuality: 75 }).toBuffer()
  previews[name] = 'data:image/webp;base64,' + small.toString('base64')
}
const web = await build({
  ...options,
  define: { __EXTRA_ART__: JSON.stringify(assets) },
  plugins: [
    {
      name: 'inline-previews',
      setup(ctx) {
        ctx.onLoad({ filter: /\.png$/ }, ({ path }) => {
          const name = basename(path, '.png')
          if (!previews[name]) throw Error('Missing preview: ' + name)
          // The poster is already visible while the rest of the response arrives.
          return {
            loader: 'js',
            contents: 'export default ' + JSON.stringify(name === 'lobby' ? '' : previews[name]),
          }
        })
      },
    },
  ],
})
const styles = (await transform(css, { loader: 'css', minify: true, target: ['safari14', 'chrome87'] })).code
const html = documentFor(
  styles + '#poster{background-image:url(' + previews.lobby + ')}',
  web.outputFiles[0].text
)
const transfer = gzipSync(html).length
if (transfer > 512 * 1024) throw new Error('Critical payload exceeds 512 KiB')
await writeFile(site + '/index.html', html)
await writeFile(site + '/.nojekyll', '')
console.log('site/index.html • ' + Math.ceil(transfer / 1024) + ' KiB gzip, no other requests required')
