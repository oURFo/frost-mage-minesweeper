import {Board,levels} from './rules.js'

export const supply=level=>[8,15,23,33,48][level]
export const axes={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}
export function blastCells(board,center){
 return [center,...Object.values(axes).map(([dx,dz])=>board.step(center,dx,dz)).filter(c=>c!==center)]
}
export const FLIGHT_MS=850,FALL_MS=350,RESPAWN_MS=2000
export function knockback(board,cell,center,source){
 // A direct hit carries the player along the incoming trajectory.
 const dx=cell.x-center.x||0,dz=cell.z-center.z||0
 const vx=cell===center?center.x-source.x:dx,vz=cell===center?center.z-source.z:dz
 const scale=5/Math.hypot(vx,vz)
 const x=cell.x+vx*scale,z=cell.z+vz*scale
 const dest=board.cells.find(c=>c.x===Math.round(x)&&c.z===Math.round(z))
 return {x,z,to:dest?.i??null}
}
export function power(ms){
 const fraction=1-Math.abs((ms%1800)/900-1)
 return {fraction,range:Math.min(3,1+Math.floor(fraction*3))}
}
export function aim(board,cell,key,range){
 if(!Object.hasOwn(axes,key)||![1,2,3].includes(range))return null
 const [dx,dz]=axes[key]
 return board.cells.find(c=>c.x===cell.x+dx*range&&c.z===cell.z+dz*range)??null
}
export class Partners{
 constructor(level,round=1,scout=Math.floor(Math.random()*2)){
  this.level=level;this.round=round;this.scout=scout
  this.ammo=supply(level);this.mark=null;this.shot=null
  this.result=null;this.votes=[false,false]
  const b=this.b=new Board(levels[level]),mid=(b.cells.length-1)/2
  b.seed(b.cells[mid]);this.reveal(b.cells[mid])
  this.spawn=[mid-1,mid+1]
  this.players=this.spawn.map(pos=>({pos}))
 }
 get settling(){return this.result!==null}
 reveal(cell){
  const queue=[cell]
  for(const c of queue){
   if(c.open||c.mine)continue
   c.open=true
   if(!c.n)queue.push(...this.b.near(c))
  }
 }
 act(who,kind,i,now,point){
  const p=this.players[who],c=this.b.cells[i]
  if(this.settling||!p||p.air||!Number.isInteger(i)||!c)return false
  if(kind==='move'){
   const from=this.b.cells[p.pos]
   if(Math.abs(from.x-c.x)+Math.abs(from.z-c.z)!==1)return false
   p.pos=i;return true
  }
  if(p.pos!==i)return false
  if(kind==='mark'&&who===this.scout){
   this.mark=this.mark===i?null:i;return true
  }
  if(kind!=='throw'||who===this.scout||this.shot||!this.ammo)return false
  const dest=aim(this.b,c,point?.key,point?.range)
  if(!dest)return false
  this.ammo--
  this.shot={from:i,to:dest.i,land:now+750}
  return true
 }
 tick(now){
  this.moved=false
  for(const [id,p] of this.players.entries()){
   if(!p.air||now<p.air.until)continue
   p.pos=p.air.to??this.spawn[id]
   delete p.air
   this.moved=true
  }
  if(!this.shot||this.shot.land>now)return []
  const source=this.b.cells[this.shot.from]
  const closed=this.players.map(p=>!this.b.cells[p.pos].open)
  const center=this.b.cells[this.shot.to],area=blastCells(this.b,center)
  this.shot=null
  const mines=area.filter(c=>c.mine)
  // Resolve the entire cross before any flood fill sees the updated clues.
  for(const c of mines){
   c.mine=false;this.b.mines--
   for(const n of this.b.near(c))n.n--
  }
  for(const c of area){
   if(c.open&&!c.n){
    for(const n of this.b.near(c))this.reveal(n)
   }else this.reveal(c)
   if(this.mark===c.i)this.mark=null
  }
  for(const [id,p] of this.players.entries()){
   const cell=this.b.cells[p.pos]
   if(p.air||!(area.includes(cell)||(closed[id]&&cell.open)))continue
   const path=knockback(this.b,cell,center,source)
   const duration=FLIGHT_MS+(path.to===null?FALL_MS+RESPAWN_MS:0)
   p.air={...path,start:now,until:now+duration}
  }
  if(!this.b.mines)this.result=1
  else if(!this.ammo)this.result=0
  return [{i:center.i,cleared:mines.length}]
 }
 vote(who){
  if(!this.settling)return false
  this.votes[who]=true
  return this.votes.every(Boolean)
 }
 state(now,viewer){
  return {mode:'partners',level:this.level,round:this.round,scout:this.scout,ammo:this.ammo,
   mines:this.b.mines,mark:this.mark,players:this.players.map(({pos,air})=>({
    pos,air:air?{x:air.x,z:air.z,to:air.to,elapsed:now-air.start}:null
   })),
   shot:this.shot&&{from:this.shot.from,to:this.shot.to,left:this.shot.land-now},
   cells:this.b.cells.map(c=>!c.open?-1:viewer===this.scout?c.n:0),
   result:this.result,votes:this.votes.slice()}
 }
}
export function validPartners(m,spec){
 const idx=i=>Number.isInteger(i)&&i>=0&&i<spec.size**2
 return [0,1].includes(m.scout)&&[null,0,1].includes(m.result)&&
  Number.isInteger(m.ammo)&&m.ammo>=0&&m.ammo<=supply(m.level)&&
  Number.isInteger(m.mines)&&m.mines>=0&&m.mines<=spec.mines&&
  (m.mark===null||idx(m.mark))&&Array.isArray(m.players)&&m.players.length===2&&m.players.every(p=>idx(p?.pos)&&
   (!p.air||(Number.isFinite(p.air.x)&&Number.isFinite(p.air.z)&&Number.isFinite(p.air.elapsed)&&
    (p.air.to===null||idx(p.air.to)))))&&
  Array.isArray(m.votes)&&m.votes.length===2&&Array.isArray(m.cells)&&m.cells.length===spec.size**2&&
  m.cells.every(n=>Number.isInteger(n)&&n>=-1&&n<=8)&&
  (!m.shot||idx(m.shot.from)&&idx(m.shot.to)&&Number.isFinite(m.shot.left))&&
  (!m.hits||Array.isArray(m.hits)&&m.hits.length<=1&&m.hits.every(h=>idx(h?.i)&&Number.isInteger(h.cleared)&&h.cleared>=0&&h.cleared<=5))&&
  Number.isFinite(m.wait)&&Number.isFinite(m.limit)
}
