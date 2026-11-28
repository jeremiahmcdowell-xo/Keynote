import { DurableObject } from 'cloudflare:workers'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { promisify } from 'node:util'
import { assets } from './worker-assets.mjs'
import { limits } from './worker-fields.mjs'

const base = '/Keynote'
const cookie = '__Host-keynote-edit'
const deviceCookie = '__Host-keynote-device'
const deviceTtl = 90 * 24 * 60 * 60
const approvePath = base + '/approve'
const ttl = 1800
const kdf = promisify(scrypt)
const owner = 'og.liveworld@gmail.com'
const publicOrigin = 'https://jeremiahmcdowell-xo.github.io'
const json = (value, status = 200, headers = {}) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } })
const revision = (copy) => createHash('sha256').update(JSON.stringify(copy)).digest('hex')
const readToken = (req, name = cookie) => (req.headers.get('cookie') || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(name + '='))?.slice(name.length + 1)
const tokenHash = id => /^[0-9a-f]{64}$/.test(id || '') ? createHash('sha256').update(id).digest('hex') : null
const sessionKey = id => 'session:' + tokenHash(id)
function setCookie(value, age) { return cookie + '=' + value + '; Path=/; Max-Age=' + age + '; HttpOnly; Secure; SameSite=Strict' }

async function readBody(req) {
  if (req.headers.get('content-type') !== 'application/json' || !req.body) throw 415
  const reader = req.body.getReader()
  const decoder = new TextDecoder()
  let body = '', size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if ((size += value.length) > 16384) { await reader.cancel(); throw 413 }
    body += decoder.decode(value, { stream: true })
  }
  let result
  try { result = JSON.parse(body + decoder.decode()) } catch { throw 400 }
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw 400
  return result
}

export class KeynoteState extends DurableObject {
  async fetch(req) {
    const storage = this.ctx.storage
    const url = new URL(req.url)
    const route = url.pathname.slice((base + '/api/').length)
    const m = req.method
    const origin = req.headers.get('origin')
    const now = Date.now()
    const snapshot = async (store = storage) => {
      const copy = (await store.get('copy')) || {}
      return { copy, revision: revision(copy) }
    }
    if (route === 'public-copy' && m === 'GET') return json({ copy: (await snapshot()).copy }, 200, { 'Access-Control-Allow-Origin': publicOrigin, 'Cache-Control': 'public, max-age=60' })
    if (url.pathname === approvePath && m === 'POST' && origin === url.origin) {
      const token = randomBytes(32).toString('hex')
      await storage.put('approvedDevice', { hash: tokenHash(token), expiry: now + deviceTtl * 1000 })
      return new Response(null, { status: 303, headers: { Location: base + '/edit', 'Cache-Control': 'no-store', 'Set-Cookie': deviceCookie + '=' + token + '; Path=/; Max-Age=' + deviceTtl + '; HttpOnly; Secure; SameSite=Strict' } })
    }
    const device = tokenHash(readToken(req, deviceCookie))
    const approved = entry => device && entry?.hash === device && entry.expiry > Date.now()
    if (!approved(await storage.get('approvedDevice'))) return json({ error: 'Approve this browser to use your PIN.', approvalRequired: true }, 403)
    if (route === 'content' && m === 'GET') return json(await snapshot())
    if (m !== 'GET' && origin !== url.origin) return json({ error: 'Open the editor on its own site.' }, 403)
    const id = readToken(req)
    const key = /^[0-9a-f]{64}$/.test(id || '') ? sessionKey(id) : null
    const validSession = row => row?.device === device && row.expiry > Date.now()
    const unlocked = key && validSession(await storage.get(key))
    if (route === 'session' && m === 'GET') return json({ unlocked: Boolean(unlocked), configured: Boolean((await storage.get('pinHash')) || this.env.KEYNOTE_PIN_HASH) })
    if (route === 'session' && m === 'DELETE') {
      if (key) await storage.delete(key)
      return json({ unlocked: false }, 200, { 'Set-Cookie': setCookie('', 0) })
    }
    if (route === 'session' && m === 'POST') {
      const config = (await storage.get('pinHash')) || this.env.KEYNOTE_PIN_HASH || ''
      const { pin, setup } = await readBody(req)
      if (setup === true) {
        if (config) return json({ error: 'The PIN is already set. Reload to unlock.' }, 409)
        if (typeof pin !== 'string' || !/^[0-9]{4}$/.test(pin)) return json({ error: 'Choose exactly four digits.' }, 400)
        const salt = randomBytes(16)
        const digest = (await kdf(pin, salt, 64)).toString('hex')
        const initialized = await storage.transaction(async tx => {
          if (!approved(await tx.get('approvedDevice')) || await tx.get('pinHash')) return false
          await tx.put('pinHash', salt.toString('hex') + ':' + digest)
          return true
        })
        return initialized ? json({ configured: true }) : json({ error: 'The PIN is already set. Reload to unlock.' }, 409)
      }
      if (!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(config)) return json({ error: 'The owner has not configured the editor PIN yet.' }, 503)
      const allowed = await storage.transaction(async tx => {
        const attempts = ((await tx.get('attempts')) || []).filter(t => t > now - 900000)
        if (attempts.length >= 12) return false
        await tx.put('attempts', [...attempts, now])
        return true
      })
      if (!allowed) return json({ error: 'Too many attempts. Try again later.' }, 429, { 'Retry-After': '900' })
      const [salt, hash] = config.split(':')
      if (typeof pin !== 'string' || !/^[0-9]{4}$/.test(pin) || !timingSafeEqual(await kdf(pin, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'))) return json({ error: 'That PIN did not unlock the editor.' }, 401)
      const newId = randomBytes(32).toString('hex')
      await storage.transaction(async tx => {
        if (!approved(await tx.get('approvedDevice'))) return
        for (const [name, row] of await tx.list({ prefix: 'session:' })) if (!validSession(row) || name === key) await tx.delete(name)
        await tx.put(sessionKey(newId), { expiry: now + ttl * 1000, device })
      })
      return json({ unlocked: true }, 200, { 'Set-Cookie': setCookie(newId, ttl) })
    }
    if (route === 'content' && m === 'PATCH') {
      if (!unlocked) return json({ error: 'Unlock the editor to save.' }, 401)
      const { key: field, value, revision: expected } = await readBody(req)
      if (typeof field !== 'string' || !Object.hasOwn(limits, field) || typeof value !== 'string' || !value.trim() || value.length > limits[field]) return json({ error: 'Enter valid text within the field limit.' }, 400)
      return storage.transaction(async tx => {
        if (!approved(await tx.get('approvedDevice')) || !validSession(await tx.get(key))) return json({ error: 'Unlock the editor to save.' }, 401)
        const state = await snapshot(tx)
        if (expected !== state.revision) return json({ error: 'The page changed elsewhere. Reload before saving again.' }, 409)
        const copy = { ...state.copy, [field]: value.trim() }
        await tx.put('copy', copy)
        return json({ copy, revision: revision(copy) })
      })
    }
    return json({ error: 'Not found.' }, 404)
  }
}

export default {
  async fetch(request, env, ctx) {
    try {
      const u = new URL(request.url)
      const p = u.pathname
      const state = () => env.STATE.get(env.STATE.idFromName('keynote-owner-v1'))
      if (p === approvePath) {
        const identity = await ctx?.access?.getIdentity()
        if (identity?.email?.toLowerCase() !== owner) return json({ error: 'Owner verification required to approve a browser.' }, 403)
        if (request.method === 'POST' && request.headers.get('Origin') === u.origin) return state().fetch(new Request(u, { method: 'POST', headers: { Origin: u.origin } }))
        if (request.method !== 'GET') return json({ error: 'Open approval on this site.' }, 403)
        return new Response("<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Approve browser · Keynote</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#11101c;color:#f4f0ff;font:16px system-ui}main{max-width:28rem;margin:16px;padding:24px;border:1px solid #493f67;border-radius:16px;background:#1b1828}h1{font-size:23px}p{line-height:1.6;color:#d3cde1}button{min-height:44px;padding:0 18px;border:0;border-radius:8px;background:#6b56da;color:#fff;font:600 15px system-ui;cursor:pointer}button:focus-visible{outline:2px solid #c5b8ff;outline-offset:3px}</style><main><h1>Approve this browser</h1><p>Approve only a browser you control. It can use your four-digit PIN for 90 days. Approving a new browser replaces the previous one.</p><form method=\"post\"><button>Approve this browser</button></form></main></html>", { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } })
      }
      if (p === base + '/api/public-copy') return request.method === 'GET' ? state().fetch(new Request(u)) : json({ error: 'Not found.' }, 404)
      if ([base + '/api/session', base + '/api/content'].includes(p)) return await state().fetch(request)
      if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Not found.' }, 404)
      if (p === '/' || p === base || p === '/edit' || p === '/edit/') return Response.redirect(new URL('/Keynote/edit', u), 302)
      const page = [base + '/', base + '/edit', base + '/edit/'].includes(p)
      const name = page ? 'index.html' : p.slice((base + '/').length)
      if (!p.startsWith(base + '/') || !Object.hasOwn(assets, name)) return json({ error: 'Not found.' }, 404)
      const [type, data] = assets[name]
      const headers = {
        'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow',
        'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cache-Control': name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      }
      return new Response(request.method === 'HEAD' ? null : Buffer.from(data, 'base64'), { headers })
    } catch (e) {
      const errors = { 400: 'Invalid JSON.', 413: 'Request too large.', 415: 'Expected JSON.' }
      return typeof e === 'number' && Object.hasOwn(errors, e) ? json({ error: errors[e] }, e) : json({ error: 'The server could not complete that action.' }, 500)
    }
  },
}
