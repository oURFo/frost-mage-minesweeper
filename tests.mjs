import assert from 'node:assert/strict'
import {Board,levels} from './src/rules.js'
import {Glide} from './src/glide.js'

for(const level of levels){
 const b=new Board(level),center=b.cells[(b.cells.length-1)/2]
 const g=new Glide(b,center),d=g.duration
 g.press('w','w',0)
 for(let t=0;t<d*3;t+=16){
  const p=g.sample(t)
  assert.ok(Math.abs(p.z+t/d)<1e-8,'no pause between cells')
 }
 g.release('w')
 assert.equal(g.sample(d*3+50).z,-3)
 assert.equal(g.sample(d*5).z,-3)
 g.press('stick','d',d*6)
 g.sample(d*7)
 g.press('stick','s',d*7+10)
 g.sample(d*8)
 g.release('stick')
 assert.equal(g.sample(d*9).z,-2)
 assert.equal(g.cell.x,2)
 g.press('a','a',d*10)
 g.release('a')
 assert.equal(g.sample(d*12).x,1)
 g.press('w','w',d*13)
 for(let i=14;i<30;i++)g.sample(d*i)
 assert.equal(g.cell.z,-(level.size-1)/2)
 g.stop()
 for(let i=0;i<100;i++){
  const board=new Board(level),first=board.cells[i%board.cells.length]
  board.dig(first)
  assert.equal(first.n,0)
  assert.equal(board.cells.filter(c=>c.mine).length,level.mines)
  const mine=board.cells.find(c=>c.mine)
  // A first-click flood can reveal every safe square.
  if(board.cells.every(c=>c.mine||c.open)){
   assert.equal(board.end,'won')
   assert.deepEqual(board.dig(mine),[])
   assert.equal(board.end,'won')
   continue
  }
  board.mark(mine)
  assert.deepEqual(board.dig(mine),[])
  board.mark(mine)
  if(i%2){board.dig(mine);assert.equal(board.end,'lost')}
  else{for(const c of board.cells)if(!c.mine&&!c.open)board.dig(c);assert.equal(board.end,'won')}
 }
 console.log(level.name,'passed')
}

import {Duel} from './src/duel.js'

for(const [level,spec] of levels.entries()){
 for(const hitMine of [false,true]){
  const d=new Duel(level),[a,b]=d.players
  const expectedHP=[4,7,12,20,30][level]
  assert.equal(d.max,expectedHP)
  assert.equal(a.hp,expectedHP)
  assert.equal(b.hp,expectedHP)
  assert.equal(d.state(0).max,expectedHP)
  assert.ok(d.state(0).players.every(p=>p.cells.every(c=>c===-1)))
  const source=a.b.cells.find(c=>c.mine)
  const neighbor=a.b.near(source)[0],old=neighbor.n
  a.pos=source.i
  const target=b.b.cells.find(c=>!!c.mine===hitMine)
  for(const c of b.b.cells)c.open=c!==target
  assert.equal(d.act(0,'mark',a.pos,0),false)
  assert.equal(d.state(0).players[0].cells[a.pos],-1)
  assert.ok(d.act(0,'dig',a.pos,10))
  assert.equal(neighbor.n,old-1)
  assert.equal(d.shots[0].to,target.i)
  assert.equal(d.tick(959).length,0)
  assert.equal(d.tick(960)[0].damage,hitMine?2:1)
  assert.equal(b.hp,d.max-(hitMine?2:1))
  assert.ok(target.open&&!target.flag&&!target.mine)
  assert.equal(d.shots.length,0)
  assert.equal(b.b.mines,spec.mines-Number(hitMine))
  for(const p of [a,b])for(const c of p.b.cells)
   assert.equal(c.n,p.b.near(c).filter(x=>x.mine).length)
 }
 const d=new Duel(level),[a,b]=d.players
 a.pos=a.b.cells.find(c=>c.mine).i
 assert.ok(d.act(0,'dig',a.pos,0))
 a.pos=a.b.cells.find(c=>c.mine).i
 assert.equal(d.state(0).players[0].cool,2500)
 assert.equal(d.state(0).players[1].cool,0)
 d.tick(950)
 assert.equal(b.b.cells.filter(c=>c.open).length,1)
 assert.equal(d.act(0,'dig',a.pos,1000),false)
 assert.equal(d.act(0,'dig',a.pos,2499),false)
 assert.equal(d.state(2499).players[0].cool,1)
 assert.ok(d.act(0,'dig',a.pos,2500))
 const tie=new Duel(level)
 for(const [i,p] of tie.players.entries()){
  p.hp=1;p.pos=p.b.cells.find(c=>c.mine&&!c.reserved).i
  assert.ok(tie.act(i,'dig',p.pos,i*120))
 }
 tie.tick(950)
 assert.equal(tie.result,null)
 assert.equal(tie.act(0,'move',1,960),false)
 tie.tick(1070)
 assert.equal(tie.result,2)
 assert.equal(tie.vote(1),false)
 assert.equal(tie.vote(1),false)
 assert.equal(tie.vote(0),true)
 assert.ok(new Duel(level,2).players.every(p=>p.hp===tie.max))
}
console.log('Duel: hidden mines, targeting, cooldown, damage, dynamic clues, tie and rematch passed')

import {FreeFlight,underfoot,inLight,modes} from './src/modes.js'
assert.deepEqual(modes.map(m=>m.id),['classic','first','night'])
assert.ok(inLight({x:1.5,z:2},{x:0,z:0}))
assert.ok(!inLight({x:1.51,z:2},{x:0,z:0}))
for(const level of levels.keys()){
 const d=new Duel(level,2,'first'),b=d.players[1].b,g=new FreeFlight(b)
 assert.equal(d.state(0).mode,'first')
 const start=g.cell
 g.press('d','d')
 g.sample(100,.1)
 assert.ok(g.x>0&&g.x<.5&&g.cell===start)
 g.sample(200,.1)
 assert.equal(g.cell.i,start.i+1)
 assert.equal(d.act(1,'dig',start.i,200,g),false)
 assert.ok(d.act(1,'dig',g.cell.i,200,g))
 assert.ok(g.cell.open)
 g.stop();g.look(Math.PI*100,0);g.press('w','w')
 g.sample(300,.1)
 assert.ok(g.x>.99&&Math.abs(g.z)<1e-8)
 g.sample(10000,10)
 assert.equal(g.cell.x,(b.size-1)/2)
 assert.equal(underfoot(b,b.size/2,0),null)
 const night=new Duel(level,1,'night')
 for(const [side,p] of night.players.entries()){
  const a=p.b.cells[p.pos+2+p.b.size],f=p.b.cells[p.pos+2+2*p.b.size]
  a.open=f.open=true;a.n=3;f.n=4
  const clues=()=>night.state(0).players[side].cells
  assert.equal(clues()[a.i],3);assert.equal(clues()[f.i],0)
  assert.ok(night.act(side,'move',p.pos+1,0))
  assert.equal(clues()[f.i],4)
  assert.ok(night.act(side,'move',p.pos-1,250))
  assert.equal(clues()[f.i],0)
 }
}
console.log('Free movement, underfoot digging and night visibility passed')

import {Partners,supply,power,aim,validPartners} from './src/partners.js'
assert.deepEqual(levels.map((_,i)=>supply(i)),[10,20,32,45,68])
assert.deepEqual([0,350,710,900,1350,1770].map(t=>power(t).range),[1,2,3,3,2,1])
for(const level of levels.keys())for(const scout of [0,1]){
 const m=new Partners(level,1,scout),b=m.b,red=1-scout
 const blue=m.players[scout],player=m.players[red]
 const snapshot=viewer=>({...m.state(0,viewer),wait:0,limit:0})
 assert.ok(validPartners(snapshot(scout),levels[level]))
 assert.ok(snapshot(scout).cells.some(n=>n>0))
 assert.ok(snapshot(red).cells.every(n=>n===0||n===-1))
 assert.ok(!m.act(scout,'dig',blue.pos,0))
 assert.ok(!m.act(scout,'throw',blue.pos,0,{key:'s',range:1}))
 assert.ok(!m.act(red,'mark',player.pos,0))
 assert.ok(m.act(scout,'mark',blue.pos,0))
 const old=blue.pos
 assert.ok(m.act(scout,'move',old+b.size,0))
 assert.ok(m.act(scout,'mark',blue.pos,0))
 assert.equal(m.mark,blue.pos)
 assert.ok(m.act(scout,'mark',blue.pos,0))
 assert.equal(m.mark,null)
 assert.equal(aim(b,b.cells[0],'w',1),null)
 assert.ok(!m.act(red,'throw',player.pos,0,{key:'d',range:4}))
 assert.equal(m.ammo,supply(level))
 m.ammo=b.mines
 let t=0
 for(const cell of b.cells.filter(c=>c.mine)){
  const key=cell.i%b.size?'d':'a'
  player.pos=cell.i+(key==='d'?-1:1)
  const shot=()=>m.act(red,'throw',player.pos,t,{key,range:1})
  assert.ok(shot());assert.ok(!shot())
  assert.equal(m.tick(t+749).length,0)
  assert.equal(m.result,null)
  assert.equal(m.tick(t+750)[0].mine,true)
  assert.ok(cell.open&&!cell.mine)
  for(const c of b.near(cell))assert.equal(c.n,b.near(c).filter(n=>n.mine).length)
  t+=800
 }
 assert.equal(m.ammo,0);assert.equal(m.result,1)
 assert.equal(m.vote(0),false);assert.equal(m.vote(1),true)
 const fail=new Partners(level,2,1-scout)
 fail.ammo=1
 assert.ok(fail.act(scout,'throw',fail.players[scout].pos,0,{key:scout?'a':'d',range:1}))
 assert.equal(fail.result,null);fail.tick(750);assert.equal(fail.result,0)
}
{
 const m=new Partners(0,1,0),b=m.b
 for(const c of b.cells){c.open=false;c.mine=false;c.n=0}
 b.cells[0].mine=true;b.mines=1
 for(const c of b.near(b.cells[0]))c.n++
 assert.ok(m.act(1,'throw',m.players[1].pos,0,{key:'a',range:1}))
 m.tick(750);assert.equal(b.cells.filter(c=>c.open).length,48)
 assert.equal(m.result,null)
}
console.log('Partners: roles, reticle, supply, charge, chain, clues, final throw and votes passed')
