import {underfoot,inLight} from './modes.js'
import {Board,levels} from './rules.js'

export const startingHP = mines => Math.ceil(mines * 2 / 3)

// Only the host has both mine layouts. Wire snapshots contain visible cells only.
export class Duel {
 constructor(level,round=1,mode='classic'){
  this.mode=mode
  this.level=level;this.round=round
  const spec=levels[level]
  this.max=startingHP(spec.mines)
  this.players=[0,1].map(()=>{
   const b=new Board(spec),pos=(b.cells.length-1)/2
   b.seed(b.cells[pos])
   return {b,hp:this.max,pos,ready:0,x:0,z:0}
  })
  this.shots=[];this.votes=[false,false];this.result=null;this.seq=0
 }
 get settling(){return this.players.some(p=>p.hp===0)}
 consume(b,c){
  c.mine=false;b.mines--
  for(const n of b.near(c))n.n--
 }
 act(side,type,i,now,point){
  const p=this.players[side],b=p.b,c=b.cells[i]
  if(!Number.isInteger(i)||!c||this.settling)return false
  if(this.mode==='first'){
   if(!point||underfoot(b,point.x,point.z)!==c)return false
   p.x=point.x;p.z=point.z;p.pos=c.i
   if(type==='move')return true
  }
  if(type==='move'){
   if(!b.near(b.cells[p.pos]).includes(c)||Math.abs(c.x-b.cells[p.pos].x)+Math.abs(c.z-b.cells[p.pos].z)!==1)return false
   p.pos=i;p.x=c.x;p.z=c.z;return true
  }
  if(i!==p.pos||c.open||c.reserved)return false
  if(type!=='dig'||p.ready>now)return false
  p.ready=now+3000
  if(c.mine){
   this.consume(b,c);c.open=true
   const choices=this.players[1-side].b.cells.filter(n=>!n.open&&!n.reserved)
   if(choices.length){
    const target=choices[Math.floor(Math.random()*choices.length)]
    target.reserved=true
    this.shots.push({side,from:i,to:target.i,land:now+950,id:++this.seq})
   }
  }else{
   const queue=[c]
   for(const n of queue){
    if(n.open||n.reserved||n.mine)continue
    n.open=true
    if(!n.n)queue.push(...b.near(n))
   }
  }
  return true
 }
 tick(now){
  const hits=[]
  this.shots=this.shots.filter(s=>{
   if(s.land>now)return true
   const side=1-s.side,p=this.players[side],b=p.b,c=b.cells[s.to],damage=c.mine?2:1
   if(c.mine)this.consume(b,c)
   c.open=true;c.reserved=false;p.hp=Math.max(0,p.hp-damage)
   hits.push({side,i:c.i,damage})
   return false
  })
  if(this.settling&&!this.shots.length)this.result=this.players[0].hp?0:this.players[1].hp?1:2
  return hits
 }
 vote(side){
  if(this.result===null)return false
  this.votes[side]=true
  return this.votes.every(Boolean)
 }
 state(now){
  return {mode:this.mode,level:this.level,round:this.round,result:this.result,votes:this.votes.slice(),max:this.max,
   shots:this.shots.map(s=>({...s,left:s.land-now})),
   players:this.players.map(({b,pos,hp,ready,x,z})=>({x,z,pos,hp,mines:b.mines,cool:Math.max(0,ready-now),
    cells:b.cells.map(c=>!c.open?-1:this.mode==='night'&&!inLight(c,b.cells[pos])?0:c.n)}))}
 }
}
