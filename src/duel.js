import {Board,levels} from './rules.js'

// Only the host has both mine layouts. Wire snapshots contain visible cells only.
export class Duel {
 constructor(level,round=1){
  this.level=level;this.round=round
  const spec=levels[level]
  this.max=Math.ceil(spec.mines/2)
  this.players=[0,1].map(()=>{
   const b=new Board(spec),pos=(b.cells.length-1)/2
   b.seed(b.cells[pos])
   return {b,hp:this.max,pos,ready:0}
  })
  this.shots=[];this.votes=[false,false];this.result=null;this.seq=0
 }
 get settling(){return this.players.some(p=>p.hp===0)}
 consume(b,c){
  c.mine=false;b.mines--
  for(const n of b.near(c))n.n--
 }
 act(side,type,i,now){
  const p=this.players[side],b=p.b,c=b.cells[i]
  if(!Number.isInteger(i)||!c||this.settling)return false
  if(type==='move'){
   if(!b.near(b.cells[p.pos]).includes(c)||Math.abs(c.x-b.cells[p.pos].x)+Math.abs(c.z-b.cells[p.pos].z)!==1)return false
   p.pos=i;return true
  }
  if(i!==p.pos||c.open||c.reserved)return false
  if(type==='mark'){b.mark(c);return true}
  if(type!=='dig'||c.flag||p.ready>now)return false
  p.ready=now+1000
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
    if(n.open||n.flag||n.reserved||n.mine)continue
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
   if(c.flag)b.mark(c)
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
  return {level:this.level,round:this.round,result:this.result,votes:this.votes.slice(),max:this.max,
   shots:this.shots.map(s=>({...s,left:s.land-now})),
   players:this.players.map(({b,pos,hp,ready})=>({pos,hp,mines:b.mines,cool:Math.max(0,ready-now),
    cells:b.cells.map(c=>c.open?c.n:c.flag?-2:-1)}))}
 }
}
