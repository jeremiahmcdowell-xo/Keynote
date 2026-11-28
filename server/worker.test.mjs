import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {randomInt} from 'node:crypto'
registerHooks({resolve(specifier,context,next){return specifier==='cloudflare:workers'
 ? {url:'data:text/javascript,export class DurableObject {constructor(ctx,env){this.ctx=ctx;this.env=env}}',shortCircuit:true}
 : next(specifier,context)}})
const {default:worker,KeynoteState}=await import(process.env.KEYNOTE_TEST_WORKER || '../worker-build/worker.mjs')
const map=new Map()
const storage={get:key=>map.get(key),put:(key,value)=>map.set(key,value),delete:key=>map.delete(key),
 list:({prefix})=>new Map([...map].filter(([key])=>key.startsWith(prefix))),transaction:run=>run(storage)}
const origin='https://keynote-editor.example.test', web='https://jeremiahmcdowell-xo.github.io', api='/Keynote/api/', approve='/Keynote/approve'
const state=new KeynoteState({storage},{})
const env={STATE:{idFromName:()=> 'test',get:()=>state}}
const owner={access:{getIdentity:async()=>({email:'og.liveworld@gmail.com'})}}
const other={access:{getIdentity:async()=>({email:'not-owner@example.com'})}}
const send=(path,method='GET',data,headers={},ctx={})=>worker.fetch(new Request(origin+path,{
 method,headers:{Origin:origin,...(data&&{'Content-Type':'application/json'}),...headers},body:data&&JSON.stringify(data)
}),env,ctx)
const cookie=r=>r.headers.get('set-cookie').split(';')[0]
const pin=String(randomInt(1000,9999))
assert.equal((await send('/edit')).status,302)
assert.match(await (await send('/Keynote/edit')).text(),/<div id="root"><\/div>/)
assert.equal((await send(approve)).status,403)
assert.equal((await send(approve,'POST',undefined,{},other)).status,403)
assert.equal((await send(approve,'POST',undefined,{Origin:web},owner)).status,403)
assert.equal((await send(api+'session','POST',{pin,setup:true})).status,403)
assert.equal((await send(api+'session','POST',{pin,setup:true},{},owner)).status,403)
assert.equal((await send(api+'session','POST',{pin,setup:true},{cookie:'__Host-keynote-device='+'a'.repeat(64)})).status,403)
assert.match(await (await send(approve,'GET',undefined,{},owner)).text(),/Approve this browser/)
const enrollment=await send(approve,'POST',undefined,{},owner)
assert.equal(enrollment.status,303)
assert.match(enrollment.headers.get('set-cookie'),/^__Host-keynote-device=[0-9a-f]{64}; Path=\/; Max-Age=7776000; HttpOnly; Secure; SameSite=Strict/)
const deviceCookie=cookie(enrollment)
const device={cookie:deviceCookie}
assert.equal((await send(api+'session','POST',{pin,setup:true},device)).status,200)
assert.equal((await send(api+'session','POST',{pin,setup:true},device)).status,409)
assert.equal((await send(api+'session','POST',{pin:'0000'},device)).status,401)
const login=await send(api+'session','POST',{pin},device)
assert.equal(login.status,200)
assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/)
const credentials={cookie:deviceCookie+'; '+cookie(login)}
const {revision}=await (await send(api+'content','GET',undefined,device)).json()
const edit={key:'about.paragraph1',value:'Sample public copy',revision}
assert.equal((await send(api+'content','PATCH',edit,device)).status,401)
assert.equal((await send(api+'content','PATCH',edit,{ ...credentials,Origin:web })).status,403)
assert.equal((await send(api+'content','PATCH',{...edit,key:'unknown'},credentials)).status,400)
assert.equal((await send(api+'content','PATCH',edit,credentials)).status,200)
assert.equal((await send(api+'content','PATCH',edit,credentials)).status,409)
assert.equal((await send(api+'public-copy','PATCH',edit,credentials)).status,404)
const read=await send(api+'public-copy','GET',undefined,{Origin:web})
assert.equal(read.headers.get('access-control-allow-origin'),web)
assert.deepEqual(await read.json(),{copy:{[edit.key]:edit.value}})
assert.equal((await send(api+'session','DELETE',undefined,credentials)).status,200)
assert.equal((await send(api+'content','PATCH',edit,credentials)).status,401)
for(let i=0;i<10;i++) assert.equal((await send(api+'session','POST',{pin:'1'},device)).status,401)
assert.equal((await send(api+'session','POST',{pin},device)).status,429)
const device2=cookie(await send(approve,'POST',undefined,{},owner))
assert.notEqual(device2,deviceCookie)
assert.equal((await send(api+'session','GET',undefined,device)).status,403)
assert.equal((await send(api+'session','GET',undefined,{cookie:device2})).status,200)
map.get('approvedDevice').expiry=Date.now()-1000
assert.equal((await send(api+'session','GET',undefined,{cookie:device2})).status,403)
console.log('PASS: approval gates, signed-out PIN, browser replacement and expiration, public read only, PIN failure limits, and save authorization.')

