import assert from 'node:assert/strict'
import { randomInt, randomBytes, scryptSync } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtemp, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = await mkdtemp(join(tmpdir(), 'keynote-editor-test-'))
const pin = String(randomInt(10_000_000_000, 99_999_999_999))
const salt = randomBytes(16)
const port = randomInt(20000, 45000)
const host = 'http://127.0.0.1:' + port
const api = host + '/Keynote/api/'
const publicSite = 'https://jeremiahmcdowell-xo.github.io'
const env = { ...process.env, PORT: String(port), KEYNOTE_ORIGIN: host,
  KEYNOTE_PUBLIC_SITE_ORIGIN: publicSite, KEYNOTE_CONTENT_FILE: join(out, 'copy.json'), KEYNOTE_PIN_HASH: salt.toString('hex') + ':' + scryptSync(pin, salt, 64).toString('hex') }
let child
async function start() {
  child = spawn(process.execPath, ['server/editor.mjs'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
  await new Promise((ok, fail) => { child.stdout.once('data', ok); child.once('error', fail); child.once('exit', c => fail(Error('server exited: ' + c))) })
}
async function stop() {
  if (!child || child.exitCode !== null) return
  const end = new Promise(resolve => child.once('exit', resolve))
  child.kill()
  await end
}
function send(path, method, data, options = {}) {
  return fetch(api + path, { method, headers: { Origin: host,
    ...(data && { 'Content-Type': 'application/json' }), ...options }, body: data ? JSON.stringify(data) : undefined })
}
try {
  await start()
  assert.equal((await fetch(host + '/edit')).status, 200)
  assert.match((await fetch(host + '/edit')).headers.get('x-robots-tag'), /noindex/)
  assert.equal((await fetch(api + 'content', { headers: { Origin: publicSite } })).headers.get('access-control-allow-origin'), publicSite)
  assert.equal((await fetch(api + 'session', { headers: { Origin: publicSite } })).headers.get('access-control-allow-origin'), null)
  const { revision } = await fetch(api + 'content').then(r => r.json())
  const edit = { key: 'about.paragraph1', value: 'A sample paragraph.', revision }
  assert.equal((await send('content', 'PATCH', edit)).status, 401)
  assert.equal((await send('session', 'POST', { pin: '0000000000' })).status, 401)
  const login = await send('session', 'POST', { pin })
  assert.equal(login.status, 200)
  assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  const cookie = login.headers.get('set-cookie').split(';')[0]
  assert.equal((await send('content', 'PATCH', edit, { cookie, Origin: 'https://example.com' })).status, 403)
  assert.equal((await send('content', 'PATCH', { ...edit, key: 'unsupported' }, { cookie })).status, 400)
  assert.equal((await send('content', 'PATCH', edit, { cookie })).status, 200)
  assert.equal((await send('content', 'PATCH', edit, { cookie })).status, 409)
  await send('session', 'DELETE', undefined, { cookie })
  assert.equal((await send('content', 'PATCH', edit, { cookie })).status, 401)
  await stop()
  await start()
  const persisted = await fetch(api + 'content').then(r => r.json())
  assert.equal(persisted.copy[edit.key], edit.value)
  for (let i = 0; i < 12; i++) assert.equal((await send('session', 'POST', { pin: '1' })).status, 401)
  assert.equal((await send('session', 'POST', { pin })).status, 429)
  console.log('PASS: editor route, PIN, access, save, stale revision, lock, persistence, rate limit.')
} finally {
  await stop()
  await unlink(join(out, 'copy.json')).catch(e => { if (e.code !== 'ENOENT') throw e })
  await rmdir(out)
}