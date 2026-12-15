export const modes=[
 {id:'classic',label:'經典模式',help:'俯視雙方棋盤，逐格漂浮，挖出地雷攻擊對手。'},
 {id:'first',label:'第一人稱模式',help:'自由移動，拖曳轉頭，按下探索時挖掘腳下的格子。'},
 {id:'night',label:'黑夜模式',help:'提燈探索暗夜，只看得到法師周圍 2.5 格內的數字。'}
]
export const inLight=(cell,player)=>Math.hypot(cell.x-player.x,cell.z-player.z)<=2.5
export function underfoot(board,x,z){
 const mid=(board.size-1)/2
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))>=board.size/2)return null
 return board.cells[Math.floor(z+mid+.5)*board.size+Math.floor(x+mid+.5)]
}
export class FreeFlight{
 constructor(board,x=0,z=0){
  this.board=board;this.x=x;this.z=z;this.yaw=0;this.pitch=1.05
  this.keys=new Map();this.stick=[0,0];this.cell=underfoot(board,x,z)
 }
 press(source,key){this.keys.set(source,key)}
 release(source){this.keys.delete(source);if(source==='stick')this.stick=[0,0]}
 stop(){this.keys.clear();this.stick=[0,0]}
 look(dx,dy){
  this.yaw+=dx*.005
  this.pitch=Math.max(.22,Math.min(1.55,this.pitch+dy*.005))
 }
 sample(t,dt){
  const held=new Set(this.keys.values())
  this.yaw+=(held.has('arrowright')-held.has('arrowleft'))*dt*2.1
  let u=held.has('d')-held.has('a')+this.stick[0],v=held.has('s')-held.has('w')+this.stick[1]
  const n=Math.max(1,Math.hypot(u,v)),c=Math.cos(this.yaw),s=Math.sin(this.yaw)
  const dx=(u*c-v*s)/n,dz=(u*s+v*c)/n,bound=this.board.size/2-.04
  const clamp=q=>Math.max(-bound,Math.min(bound,q))
  this.x=clamp(this.x+dx*dt*3.35);this.z=clamp(this.z+dz*dt*3.35)
  this.cell=underfoot(this.board,this.x,this.z)
  return {x:this.x,z:this.z,dx,dz}
 }
}
