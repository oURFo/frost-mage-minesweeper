// Browser publishable key. No room code, player identity or game state is sent.
const url='wss://rms.metered.ca/v1?key=pk_live_3a8a2f77a54822243421dd7c75d51e3367cf4a4e'
let pending,validUntil=0
export function prepareRelay(){
 if(!pending||Date.now()>=validUntil){
  validUntil=Infinity
  pending=relayConfig().then(config=>config||relayConfig()).then(config=>{
   validUntil=Date.now()+(config?60000:0)
   return config
  })
 }
 return pending
}
export function meteredServers(Socket=WebSocket){
 return new Promise(resolve=>{
  const socket=new Socket(url)
  const timer=setTimeout(()=>finish(),4500)
  function finish(servers){
   clearTimeout(timer)
   socket.onmessage=socket.onerror=socket.onclose=null
   resolve(servers)
   socket.close()
  }
  socket.onerror=socket.onclose=()=>finish()
  socket.onmessage=event=>{
   let message
   try{message=JSON.parse(event.data)}catch{return finish()}
   finish(message?.type==='welcome'?message.metadata?.iceServers:undefined)
  }
 })
}
export async function relayConfig(call=meteredServers){
 try{
  const servers=await call()
  if(!Array.isArray(servers))return
  const iceServers=[{urls:'stun:stun.l.google.com:19302'}]
  for(const server of servers.slice(0,16)){
   const {urls,username,credential}=server||{}
   if(!server||typeof username!=='string'||!username||typeof credential!=='string'||!credential)continue
   const safe=[].concat(urls).filter(u=>typeof u==='string'&&/^turns?:(?:[a-z0-9-]+\.)+metered\.(?:ca|live):\d{1,5}(?:\?transport=(?:tcp|udp))?$/i.test(u))
   if(safe.length)iceServers.push({urls:safe,username,credential})
  }
  if(iceServers.length>1)return {iceServers,iceTransportPolicy:'all'}
 }catch{
  // Preserve PeerJS defaults if the credential service is unavailable.
 }
}
