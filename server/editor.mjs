import http from 'node:http'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { readFile, writeFile, rename, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { promisify } from 'node:util'

const fields = JSON.parse(await readFile(new URL('../src/content-fields.json', import.meta.url)))
const derive = promisify(scrypt)
const base = '/Keynote'
const port = Number(process.env.PORT || 4175)
const origin = new URL(process.env.KEYNOTE_ORIGIN || 'http://127.0.0.1:' + port)
const secure = origin.protocol === 'https:'
if (!secure && !['127.0.0.1', 'localhost'].includes(origin.hostname)) throw Error('Configure an HTTPS public origin.')
const hex = (size) => new RegExp('^[a-f0-9]{' + size + '}$')
const [salt, digest, extra] = (process.env.KEYNOTE_PIN_HASH || '').split(':')
if (!hex(32).test(salt) || !hex(128).test(digest) || extra !== undefined) throw Error('Configure KEYNOTE_PIN_HASH before starting.')
const file = resolve(process.env.KEYNOTE_CONTENT_FILE || '.keynote-content.json')
const dist = resolve(process.env.KEYNOTE_DIST || 'dist')
let copy = {}
try { copy = JSON.parse(await readFile(file, 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e }
const lifetime = 30 * 60 * 1000
const sessions = new Map()
const attempts = []
let writing = false
const cookie = secure ? '__Host-keynote-edit' : 'keynote-edit-local'
const rev = () => createHash('sha256').update(JSON.stringify(copy)).digest('hex')
const cookieValue = (id, seconds) => cookie + '=' + id + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (secure ? '; Secure' : '')
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.ico': 'image/x-icon', '.woff2': 'font/woff2' }

async function body(req) {
  if (req.headers['content-type'] !== 'application/json') throw Object.assign(Error('Expected JSON.'), { status: 415 })
  const chunks = []
  let length = 0
  for await (const data of req) {
    length += data.length
    if (length > 16384) throw Object.assign(Error('Request too large.'), { status: 413 })
    chunks.push(data)
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString())
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error()
    return parsed
  } catch { throw Object.assign(Error('Invalid JSON.'), { status: 400 }) }
}

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  const json = (status, value) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)) }
  try {
    const path = new URL(req.url, origin).pathname
    const method = req.method
    if (path.startsWith(base + '/api/')) {
      if (!['GET', 'HEAD'].includes(method) && req.headers.origin !== origin.origin) return json(403, { error: 'Open the editor on its own site.' })
      const now = Date.now()
      for (const [id, expiry] of sessions) if (expiry <= now) sessions.delete(id)
      const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(cookie + '='))?.slice(cookie.length + 1)
      const unlocked = sessions.has(token)
      const target = path.slice((base + '/api/').length)
      if (target === 'content' && method === 'GET') {
        const publicOrigin = process.env.KEYNOTE_PUBLIC_SITE_ORIGIN
        if (publicOrigin && req.headers.origin === publicOrigin) {
          res.setHeader('Access-Control-Allow-Origin', publicOrigin)
          res.setHeader('Vary', 'Origin')
        }
        return json(200, { copy, revision: rev() })
      }
      if (target === 'session' && method === 'GET') return json(200, { unlocked })
      if (target === 'session' && method === 'DELETE') {
        sessions.delete(token)
        res.setHeader('Set-Cookie', cookieValue('', 0))
        return json(200, { unlocked: false })
      }
      if (target === 'session' && method === 'POST') {
        while (attempts.length && attempts[0] <= now - 15 * 60 * 1000) attempts.shift()
        if (attempts.length >= 12) {
          res.setHeader('Retry-After', Math.max(1, Math.ceil((attempts[0] + 900000 - now) / 1000)))
          return json(429, { error: 'Too many attempts. Try again in a few minutes.' })
        }
        attempts.push(now)
        const { pin } = await body(req)
        if (typeof pin !== 'string' || !/^[0-9]{10,32}$/.test(pin) || !timingSafeEqual(await derive(pin, Buffer.from(salt, 'hex'), 64), Buffer.from(digest, 'hex'))) return json(401, { error: 'That PIN did not unlock the editor.' })
        sessions.delete(token)
        const id = randomBytes(32).toString('hex')
        sessions.set(id, now + lifetime)
        res.setHeader('Set-Cookie', cookieValue(id, lifetime / 1000))
        return json(200, { unlocked: true })
      }
      if (target === 'content' && method === 'PATCH') {
        if (!unlocked) return json(401, { error: 'Unlock the editor to save.' })
        const { key, value, revision } = await body(req)
        if (typeof key !== 'string' || !Object.hasOwn(fields, key) || typeof value !== 'string' || !value.trim() || value.length > fields[key]) return json(400, { error: 'Enter valid text within the field limit.' })
        if (writing || revision !== rev()) return json(409, { error: 'The page changed elsewhere. Reload before saving again.' })
        writing = true
        try {
          const next = { ...copy, [key]: value.trim() }
          await writeFile(file + '.tmp', JSON.stringify(next, null, 2) + '\n', { mode: 0o600 })
          await rename(file + '.tmp', file)
          copy = next
          return json(200, { copy, revision: rev() })
        } finally { writing = false }
      }
      return json(404, { error: 'Not found.' })
    }
    if (!['GET', 'HEAD'].includes(method)) return json(405, { error: 'Method not allowed.' })
    if (path === '/' || path === '/edit' || path === '/edit/' || path === base) {
      res.writeHead(302, { Location: path.startsWith('/edit') ? base + '/edit' : base + '/' }); return res.end()
    }
    if (!path.startsWith(base + '/')) return json(404, { error: 'Not found.' })
    const edit = [base + '/edit', base + '/edit/'].includes(path)
    const asset = path === base + '/' || edit ? 'index.html' : decodeURIComponent(path.slice(base.length + 1))
    const resolved = resolve(dist, asset)
    if (!resolved.startsWith(dist + sep) || !types[extname(resolved)]) return json(404, { error: 'Not found.' })
    const info = await stat(resolved).catch(() => null)
    if (!info?.isFile()) return json(404, { error: 'Not found.' })
    if (edit) res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    res.writeHead(200, { 'Content-Type': types[extname(resolved)], 'Cache-Control': asset.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' })
    res.end(method === 'HEAD' ? undefined : await readFile(resolved))
  } catch (e) {
    if (!res.headersSent) json(e.status || 500, { error: e.status ? e.message : 'The server could not complete that action.' })
    else res.end()
  }
}).listen(port, process.env.KEYNOTE_BIND || '127.0.0.1', () => console.log('Keynote editor listening on port ' + port))
