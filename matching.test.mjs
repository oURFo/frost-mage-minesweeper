import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {mock} from 'node:test'
import {lobby} from './src/lobby.js'
import {relayConfig,meteredServers} from './src/relay.js'
const relayUrl='turns:global.relay.metered.ca:443?transport=tcp'
const config=await relayConfig(async (...args)=>{
 assert.deepEqual(args,[])
 return [{urls:[relayUrl,'turn:metered.ca.example.org:80'],username:'demo',credential:'test',apiKey:'ignore'}]
})
assert.deepEqual(config.iceServers.slice(1),[{urls:[relayUrl],username:'demo',credential:'test'}])
assert.equal(config.iceTransportPolicy,'all')
assert.equal(await relayConfig(async()=>[{urls:relayUrl}]),undefined)
assert.equal(await relayConfig(async()=>{throw Error('offline')}),undefined)
import {search,announce,filters,validRoom,token,fallback} from './src/matching.js'
const run=runInNewContext(readFileSync('apps-script/Code.gs','utf8')+'\nmatchRoom')
const rooms=[]
const dispatch=(req,now=0)=>run(rooms,{...req,v:6},now)
const create=(mode,level=2)=>({op:'host',id:token(),owner:token(),mode,level})
const a=create('night',4),b=create('partners',0)
assert.ok(dispatch(a).ok&&dispatch(b).ok)
assert.equal(dispatch({op:'find',filter:'coop'}).room.id,b.id)
assert.equal(dispatch({op:'find',filter:'coop'}).room,undefined)
assert.equal(dispatch({op:'find',filter:'duel'}).room.id,a.id)
assert.equal(dispatch({op:'find',filter:'any'}).room,undefined)
assert.equal(dispatch({...a,op:'close',owner:token()}).error,'invalid')
assert.equal(dispatch({...a,op:'close'}).ok,true)
assert.equal(dispatch({op:'find',filter:'any'},25001).room.id,b.id)
assert.equal(dispatch({op:'find',filter:'any'},30001).room,undefined)
const c={...create('classic'),merge:true}
dispatch(c)
assert.equal(dispatch({...create('classic'),merge:true}).room.id,c.id)
assert.equal(rooms.length,1)
assert.equal(dispatch({op:'find',filter:'bad'}).error,'invalid')
assert.ok(!validRoom(b,'duel')&&!validRoom(a,'coop'))
assert.deepEqual(Object.keys(filters),['any','duel','coop'])
mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:100})
let socket,closedSockets=0
class MockSocket{
 constructor(){socket=this}
 close(){closedSockets++}
}
const welcome=meteredServers(MockSocket)
socket.onmessage({data:JSON.stringify({type:'welcome',metadata:{iceServers:[relayUrl]}})})
assert.deepEqual(await welcome,[relayUrl])
const stalled=meteredServers(MockSocket)
mock.timers.tick(4500)
assert.equal(await stalled,undefined)
assert.equal(closedSockets,2)
for(const filter of Object.keys(filters)){
 let offer,joined
 const ui={offer:f=>offer=f,join:r=>joined=r,time(){},error:assert.fail}
 const empty=async()=>undefined
 const stop=search(filter,ui,empty)
 await Promise.resolve()
 mock.timers.tick(9999)
 assert.equal(offer,undefined)
 mock.timers.tick(1)
 assert.equal(offer,filter)
 assert.deepEqual(fallback(filter),{level:2,mode:filter==='coop'?'partners':'classic'})
 stop()
 offer=undefined
 search(filter,ui,empty)()
 mock.timers.tick(11000)
 assert.equal(offer,undefined)
 const target=filter==='coop'?b:a
 search(filter,ui,async()=>target)
 await Promise.resolve()
 assert.equal(joined,target)
}
const requests=[]
const stop=announce(c,{ready(){},error:assert.fail,retry:assert.fail},async q=>{requests.push(q.op)})
await Promise.resolve()
mock.timers.tick(10000)
await Promise.resolve()
stop()
mock.timers.tick(30000)
assert.deepEqual(requests,['host','host','close'])
const nodes={},finds=[],joins=[]
globalThis.document={querySelector:id=>nodes[id]??={}}
globalThis.window={addEventListener(){}}
globalThis.fetch=async(_,opts)=>{
 finds.push(JSON.parse(opts.body).filter)
 return {ok:true,json:async()=>({ok:true,room:a})}
}
let cancelled=0,syncs=0
const testLobby=lobby({box(){},room:(_,id)=>joins.push(id),cancel(){cancelled++;testLobby.clear()}})
const info={filter:'duel',expected:a}
for(const hello of [false,true]){
 const opened=testLobby.connecting(info,()=>syncs++)
 if(hello)opened()
 for(let i=0;i<14;i++)mock.timers.tick(1000)
 assert.equal(finds.length,Number(hello))
 mock.timers.tick(1000)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(finds.at(-1),'duel')
 assert.deepEqual(joins,[])
 testLobby.clear()
}
assert.equal(cancelled,2)
assert.equal(syncs,14)
const before=syncs
testLobby.connecting(info,()=>syncs++)()
testLobby.clear()
mock.timers.tick(15000)
assert.equal(syncs,before)
assert.equal(cancelled,2)
mock.timers.reset()
console.log('GAS filters, room reservation, expiry, concurrent fallback, consent, cancellation and heartbeat passed')
