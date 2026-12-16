// Public deployment URL only. Private invitations never use this service.
export const endpoint='https://script.google.com/macros/s/AKfycbz1i9Jk1vmZudBMWiLh0oqVloMsBeIwWXSVrtIoU1v_5Kcd0roUPE6WIUiDsOxDOh28/exec'
export const filters={any:'不限',duel:'雙人',coop:'合作'}
export const fallback=filter=>({mode:filter==='coop'?'partners':'classic',level:2})
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
export function validRoom(r,filter){
 return r&&typeof r.id==='string'&&/^[a-f0-9]{32}$/.test(r.id)&&
  ['partners','classic','night','first'].includes(r.mode)&&Number.isInteger(r.level)&&r.level>=0&&r.level<5&&
  (filter==='any'||(filter==='coop')===(r.mode==='partners'))
}
export async function post(data){
 if(!endpoint)throw Error('尚未啟用公開配局')
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8500)
 try{
  const response=await fetch(endpoint,{method:'POST',body:JSON.stringify({v:6,...data}),credentials:'omit',
   referrerPolicy:'no-referrer',keepalive:data.op==='close',signal:ctl.signal})
  if(!response.ok)throw Error('HTTP '+response.status)
  const result=await response.json()
  if(result.ok!==true)throw Error('配局服務忙碌')
  return result.room
 }finally{clearTimeout(timer)}
}
export function search(filter,ui,call=post){
 const start=Date.now()
 let stopped=false,timer,success=false
 const stop=()=>{stopped=true;clearTimeout(timer);clearInterval(counter);clearTimeout(deadline)}
 const counter=setInterval(()=>ui.time(Math.floor((Date.now()-start)/1000)),500)
 const deadline=setTimeout(()=>{
  stop()
  if(success)ui.offer(filter)
  else ui.error()
 },10000)
 async function poll(){
  const at=Date.now()
  try{
   const r=await call({op:'find',filter})
   if(stopped)return
   if(r&&!validRoom(r,filter))throw Error('房間資料錯誤')
   success=true
   if(r&&(!ui.accept||ui.accept(r))){stop();ui.join(r);return}
  }catch{if(stopped)return}
  const delay=Math.max(300,3000-(Date.now()-at))
  if(Date.now()-start+delay<8000)timer=setTimeout(poll,delay)
 }
 poll()
 return stop
}
export function announce(info,ui,call=post){
 const {id,owner}=info
 let stopped=false,timer,failures=0
 const close=()=>call({op:'close',id,owner}).catch(()=>{})
 const stop=()=>{if(stopped)return;stopped=true;clearTimeout(timer);close()}
 async function heartbeat(){
  const at=Date.now()
  try{
   const r=await call({op:'host',...info})
   if(stopped){close();return}
   if(r){
    if(!info.merge||!validRoom(r,'any')||r.mode!==info.mode||r.level!==info.level)throw Error('房間資料錯誤')
    stop();ui.join(r);return
   }
   failures=0;ui.ready()
  }catch{
   if(stopped)return
   if(++failures>=2){stop();ui.error();return}
   ui.retry()
  }
  timer=setTimeout(heartbeat,failures?1500:Math.max(500,10000-(Date.now()-at)))
 }
 heartbeat()
 return stop
}
