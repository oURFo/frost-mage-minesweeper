import {Peer} from 'peerjs'
import {prepareRelay} from './relay.js'

const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export function code(){
 return Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alphabet[v%32]).join('')
}
export function connect(host,room,ui){
 const id='frostmines-v6-'+room
 const secret=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
 let conn,peer,partner,closed=false,started=false,offline=0,last=Date.now(),attempt=0
 function close(){
  if(closed)return
  closed=true;clearInterval(timer);peer?.destroy()
 }
 function fail(reason){if(!closed){close();ui.end(reason)}}
 function send(data){if(conn?.open)try{conn.send(data)}catch{lost()}}
 function lost(){
  if(closed||offline||!started)return
  offline=Date.now();const old=conn;conn=null;old?.close();ui.pause()
 }
 function bind(c){
  if(closed||conn||(host&&(!c.metadata?.key||partner&&partner!==c.metadata.key))){
   c.on('open',()=>c.close());return
  }
  conn=c;attempt=Date.now()
  c.on('open',()=>{
   if(c!==conn||closed)return
   last=Date.now()
   if(host){
    partner=c.metadata.key
    const resume=started;started=true;offline=0
    send({t:'hello'});ui.open(resume)
   }
  })
  c.on('data',m=>{
   if(c!==conn||closed||!m||typeof m!=='object')return
   last=Date.now()
   if(m.t==='hello'&&!host){
    if(started&&!offline)return
    const resume=started;started=true;offline=0;ui.open(resume);return
   }
   if(m.t==='bye')return fail('好友已離開房間')
   if(started&&!offline&&m.t!=='ping')ui.data(m)
  })
  function disconnect(){
   if(c!==conn||closed)return
   conn=null
   if(started)lost()
   else if(!host)fail('連線失敗，請檢查配對碼或房間是否已滿。')
  }
  c.on('close',disconnect);c.on('error',disconnect)
 }
 function dial(){
  if(!host&&!conn&&!peer.disconnected&&!peer.destroyed&&peer.open){
   bind(peer.connect(id,{reliable:true,serialization:'json',metadata:{key:secret}}))
  }
 }
 const created=Date.now()
 const timer=setInterval(()=>{
  const now=Date.now()
  if(!started&&now-created>20000&&(!host||!peer?.open))return fail('配對逾時，請檢查網路與配對碼後重試。')
  if(offline&&now-offline>=15000)return fail('連線中斷超過 15 秒，房間已關閉。')
  if(started&&!offline&&now-last>5000)lost()
  if(offline&&!host&&now-attempt>2300){
   const old=conn;conn=null;old?.close();dial()
  }
  if(host&&!started&&conn&&!conn.open&&now-attempt>12000){const old=conn;conn=null;old.close()}
  if(peer?.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
  send({t:'ping'})
 },850)
 prepareRelay().then(config=>{
  if(closed)return
  peer=new Peer(host?id:undefined,{secure:true,debug:0,...(config?{config}:{})})
  peer.on('open',()=>{if(closed)return;if(host&&!started)ui.wait(room);else dial()})
  peer.on('connection',c=>{if(host)bind(c);else c.close()})
  peer.on('error',e=>{
   if(started){if(!conn?.open)lost();return}
   if(host&&e.type==='webrtc')return
   fail(e.type==='peer-unavailable'?'找不到房間，請確認配對碼。':e.type==='unavailable-id'?'配對碼已被使用，請重新開局。':'無法連接配對服務，請檢查網路後重試。')
  })
 }).catch(()=>fail('此瀏覽器無法建立 WebRTC 連線。'))
 return {send,close,leave(){send({t:'bye'});setTimeout(close,150)}}
}
