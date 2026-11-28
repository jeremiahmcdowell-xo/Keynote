import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
const dist = resolve(process.argv[2] || 'dist')
const output = resolve(process.argv[3] || 'worker-build')
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' }
const assets = {}
for (const name of await readdir(dist, { recursive: true })) {
  const type = mime[extname(name)]
  if (type) assets[name.replaceAll('\\', '/')] = [type, (await readFile(resolve(dist, name))).toString('base64')]
}
await mkdir(output, { recursive: true })
await writeFile(resolve(output, 'worker-assets.mjs'), 'export const assets = ' + JSON.stringify(assets))
await writeFile(resolve(output, 'worker-fields.mjs'), 'export const limits = ' + await readFile('src/content-fields.json', 'utf8'))
await writeFile(resolve(output, 'worker.mjs'), await readFile('server/worker.mjs'))
