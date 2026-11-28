import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { randomBytes, randomInt, scryptSync } from 'node:crypto'
registerHooks({ resolve(specifier, context, next) { return specifier === 'cloudflare:workers'
  ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx,env){ this.ctx=ctx; this.env=env } }', shortCircuit: true }
  : next(specifier, context) } })
const { default: worker, KeynoteState } = await import('../worker-build/worker.mjs')
const items = new Map()
const store = {
  get: key => items.get(key), put: (key,value) => items.set(key,value), delete: key => items.delete(key),
  list: ({prefix}) => new Map([...items].filter(([key])=>key.startsWith(prefix))),
  transaction: task => task(store),
}
const pin = String(randomInt(1000, 9999))
const owner = {access:{getIdentity:async()=>({email:'og.liveworld@gmail.com'})}}
const state = new KeynoteState({storage:store}, {})
const env = { STATE: { idFromName: () => 'test', get: () => state } }
const origin = 'https://editor.example.test'
const site = 'https://jeremiahmcdowell-xo.github.io'
async function send(path, method='GET', data, headers={}) {
  return worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,...(data&&{'Content-Type':'application/json'}),...headers},body:data&&JSON.stringify(data)}),env,owner)
}
const api = '/Keynote/api/'
assert.equal((await send('/edit')).status,302)
const shell=await send('/Keynote/edit')
assert.equal(shell.status,200)
assert.equal(shell.headers.get('x-robots-tag'),'noindex, nofollow')
assert.match(await shell.text(), /<div id="root"><\/div>/)
const get=await send(api+'content','GET',undefined,{Origin:site})
assert.equal(get.headers.get('access-control-allow-origin'),site)
const {revision}=await get.json()
const edit={ key:'about.paragraph1', value:'Test only', revision }
assert.equal((await send(api+'content','PATCH',edit)).status,401)
assert.equal((await worker.fetch(new Request(origin+api+'session'),env,{})).status,403)
assert.equal((await send(api+'session','POST',{pin,setup:true})).status,200)
assert.equal((await send(api+'session','POST',{pin,setup:true})).status,409)
assert.equal((await send(api+'session','POST',{pin:'0000'})).status,401)
const login=await send(api+'session','POST',{pin})
assert.equal(login.status,200)
assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/)
const cookie=login.headers.get('set-cookie').split(';')[0]
assert.equal((await send(api+'content','PATCH',edit,{cookie,Origin:site})).status,403)
assert.equal((await send(api+'content','PATCH',{...edit,key:'bad'},{cookie})).status,400)
assert.equal((await send(api+'content','PATCH',edit,{cookie})).status,200)
assert.equal((await send(api+'content','PATCH',edit,{cookie})).status,409)
assert.equal((await (await send(api+'content')).json()).copy[edit.key],edit.value)
await send(api+'session','DELETE',undefined,{cookie})
assert.equal((await send(api+'content','PATCH',edit,{cookie})).status,401)
for(let i=0;i<10;i++) assert.equal((await send(api+'session','POST',{pin:'1'})).status,401)
assert.equal((await send(api+'session','POST',{pin})).status,429)
console.log('PASS: Worker routes, shell, read origin, PIN, session, save, version check, lock and rate limit.')
