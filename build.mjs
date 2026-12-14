import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  target: ['es2022'],
  loader: { '.png': 'dataurl', '.woff2': 'dataurl' },
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
})
const read = (name) => readFile(name, 'utf8')
const fontPath = 'node_modules/@fontsource/'
const asFont = async (path) =>
  'url(data:font/woff2;base64,' + (await readFile(fontPath + path)).toString('base64') + ')'
let css =
  '@font-face{font-family:Raj;font-weight:100 900;src:' +
  (await asFont('rajdhani/files/rajdhani-latin-600-normal.woff2')) +
  '}'
const raw = await read(fontPath + 'noto-sans-sc/900.css')
const letters = [...'霜线行动极昼前哨撤离成功失败'].map((c) => c.codePointAt(0))
for (const [, path, range] of raw.matchAll(/src: url\(\.\/(.*?\.woff2)\)[^;]+;\s*unicode-range: ([^;]+);/g)) {
  if (
    !range.split(',').some((r) => {
      const [lo, hi = lo] = r
        .trim()
        .slice(2)
        .split('-')
        .map((n) => parseInt(n, 16))
      return letters.some((n) => n >= lo && n <= hi)
    })
  )
    continue
  css +=
    '@font-face{font-family:Polar;font-weight:100 900;unicode-range:' +
    range +
    ';src:' +
    (await asFont('noto-sans-sc/' + path)) +
    '}'
}
css += (await read('src/style.css')) + '\n' + (await read('src/inventory.css'))
const licenses = await Promise.all(
  ['three', '@fontsource/noto-sans-sc', '@fontsource/rajdhani'].map((name) =>
    read('node_modules/' + name + '/LICENSE')
  )
)
const html = (await read('src/page.html'))
  .replace('/*STYLE*/', () => css)
  .replace('/*APP*/', () => outputFiles[0].text)
  .replace('<!--LICENSE-->', '<!--\n' + licenses.join('\n') + '\n-->')
await mkdir('dist', { recursive: true })
await writeFile('dist/Frostline.html', html)
console.log('Frostline.html • ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
