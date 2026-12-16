import {filters,token,search,announce,fallback,endpoint} from './matching.js'
import {prepareRelay} from './relay.js'

export function lobby({box,room,cancel,configure,describe}){
 const $=s=>document.querySelector(s)
 let stop=null
 const failed=new Map()
 function clear(){
  const done=stop
  stop=null
  done?.()
 }
 function error(){
  cancel()
  box('公開配局暫時無法使用',endpoint?'無法連上配局服務，請稍後重試。仍可使用私人配對碼。':'配局服務尚未部署。你仍可使用私人配對碼。',[['返回',cancel]])
 }
 function menu(){
  prepareRelay()
  failed.clear()
  let filter='any'
  box('隨機配局','選擇想加入的公開房間<div id="matchTypes" role="group" aria-label="配局類型"></div>難度由房主決定。P2P 連線可能讓對方得知你的 IP。<br>10 秒內找不到房間，會先詢問是否開房。',[['取消',cancel],['開始配對',()=>find(filter)]])
  const group=$('#matchTypes')
  for(const [key,label] of Object.entries(filters)){
   const button=document.createElement('button')
   button.textContent=label
   button.setAttribute('aria-pressed',key===filter)
   button.onclick=()=>{
    filter=key
    for(const b of group.children)b.setAttribute('aria-pressed',b===button)
   }
   group.append(button)
  }
 }
 function join(r,filter){
  cancel()
  room(false,r.id,{filter:filter||'any',expected:r})
 }
 function retry({filter,expected}){
  failed.set(expected.id,Date.now()+60000)
  cancel()
  find(filter,true)
 }
 function connecting(info,sync){
  clear()
  box('找到公開房間','<span id="phase">正在連線…</span><br><strong id="remaining"></strong>',[['取消',cancel]])
  const until=Date.now()+15000
  function tick(){
   const left=Math.ceil((until-Date.now())/1000)
   if(left<=0)return retry(info)
   $('#remaining').textContent=left+' 秒後未開局將重新配對'
   if(left<15&&left%2===1)sync()
  }
  const timer=setInterval(tick,1000)
  stop=()=>clearInterval(timer)
  tick()
  return ()=>{$('#phase').textContent='已連線，正在同步棋盤…'}
 }
 function find(filter,retry=false){
  if(!endpoint)return error()
  clear()
  box('正在搜尋 · '+filters[filter],(retry?'對方無法連線，正在重新配對':'正在尋找公開房間…')+'<strong id="matchTime">0 秒</strong>',[['取消配對',cancel]])
  stop=search(filter,{
   time(value){$('#matchTime').textContent=value+' 秒'},
   offer,error,accept:r=>!(failed.get(r.id)>Date.now()),join:r=>join(r,filter)
  })
 }
 function offer(filter){
  clear()
  const spec=fallback(filter)
  box('尚未找到房間','要建立公開房間，等待其他玩家加入嗎？<br><strong>'+describe(spec.mode,spec.level)+'</strong>',
   [['取消',cancel],['繼續搜尋',()=>find(filter)],['同意開房',()=>{
    configure(spec)
    host(spec.mode,spec.level,filter)
   }]])
 }
 function host(mode,level,filter){
  if(!endpoint)return error()
  const id=token()
  room(true,id,{info:{id,owner:token(),mode,level,merge:!!filter},filter})
 }
 function wait({info,filter}){
  if(stop)return
  box('公開配局',describe(info.mode,info.level)+'<br><span id="listing">正在登錄公開房間…</span>',[['取消公開並離開',cancel]])
  stop=announce(info,{
   ready(){ $('#listing').textContent='等待其他玩家加入…' },
   retry(){ $('#listing').textContent='正在重新連線…' },
   error,join:r=>join(r,filter)
  })
 }
 $('#randomMatch').onclick=menu
 window.addEventListener('pagehide',clear)
 return {clear,host,wait,connecting,retry}
}
