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

import {Partners,supply,power,aim,validPartners,blastCells} from './src/partners.js'
assert.deepEqual(levels.map((_,i)=>supply(i)),[8,15,23,33,48])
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
 const startingAmmo=m.ammo
 let t=0
 for(const cell of b.cells.filter(c=>c.mine)){
  if(!cell.mine)continue
  const key=cell.i%b.size?'d':'a'
  player.pos=cell.i+(key==='d'?-1:1)
  const shot=()=>m.act(red,'throw',player.pos,t,{key,range:1})
  assert.ok(shot());assert.ok(!shot())
  assert.equal(m.tick(t+749).length,0)
  assert.equal(m.result,null)
  assert.ok(m.tick(t+750)[0].cleared>=1)
  assert.ok(cell.open&&!cell.mine)
  for(const c of b.near(cell))assert.equal(c.n,b.near(c).filter(n=>n.mine).length)
  t+=4000;m.tick(t)
 }
 assert.equal(m.ammo,startingAmmo-t/4000);assert.equal(m.result,1)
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

for(const center of [0,3,24]){
 const m=new Partners(0,1,0),b=m.b,c=b.cells[center]
 const area=blastCells(b,c)
 assert.deepEqual(area.map(n=>n.i).sort((a,b)=>a-b),center===0?[0,1,7]:center===3?[2,3,4,10]:[17,23,24,25,31])
 for(const n of b.cells){n.open=false;n.mine=area.includes(n);n.n=0}
 for(const n of b.cells)n.n=b.near(n).filter(x=>x.mine).length
 b.mines=area.length;m.ammo=1;m.mark=area[1].i
 m.players[1].pos=center+1
 assert.ok(m.act(1,'throw',center+1,0,{key:'a',range:1}))
 assert.equal(m.ammo,0);assert.equal(m.result,null)
 const hits=m.tick(750)
 assert.equal(hits[0].cleared,area.length)
 assert.equal(m.result,1);assert.equal(m.mark,null)
 assert.ok(b.cells.every(n=>!n.mine&&n.n===0&&n.open))
 assert.ok(validPartners({...m.state(750,1),hits,wait:0,limit:0},levels[0]))
}
{
 const m=new Partners(0,1,0),b=m.b
 for(const n of b.cells){n.mine=[16,17,18,30,32].includes(n.i);n.open=n.i===24}
 for(const n of b.cells)n.n=b.near(n).filter(x=>x.mine).length
 m.mark=16
 assert.ok(m.act(1,'throw',25,0,{key:'a',range:1}))
 assert.equal(m.tick(750)[0].cleared,1)
 assert.equal(m.mark,16);assert.equal(b.cells[24].n,4)
 assert.ok(blastCells(b,b.cells[24]).every(n=>n.open))
 assert.ok([16,18,30,32].every(i=>!b.cells[i].open&&b.cells[i].mine))
}
console.log('Cross blast: corners, edges, multi-clear, mark, diagonals and last shot passed')

import {knockback,FLIGHT_MS,FALL_MS,RESPAWN_MS} from './src/partners.js'
{
 const m=new Partners(0,1,0),b=m.b
 for(const c of b.cells){c.open=false;c.mine=c.i===0;c.n=0}
 b.mines=1
 for(const c of b.near(b.cells[0]))c.n++
 m.players[0].pos=40 // outside the cross, revealed by flood fill
 assert.ok(m.act(1,'throw',25,0,{key:'a',range:1}))
 m.tick(750)
 const [blue,red]=m.players
 assert.ok(b.cells[40].open)
 assert.ok(blue.air&&red.air)
 assert.ok(Math.abs(Math.hypot(blue.air.x-2,blue.air.z-2)-5)<1e-8)
 assert.equal(blue.air.to,null);assert.equal(red.air.to,null)
 assert.equal(red.air.x,6)
 const gone=750+FLIGHT_MS+FALL_MS
 assert.equal(RESPAWN_MS,2000)
 m.tick(gone+1999)
 assert.ok(!m.act(0,'mark',40,gone+1999))
 assert.ok(!m.act(1,'move',24,gone+1999))
 assert.ok(!m.act(1,'throw',25,gone+1999,{key:'a',range:1}))
 assert.equal(m.state(gone+1999,0).players[0].air.elapsed,gone+1999-750)
 m.tick(gone+2000)
 assert.ok(m.moved)
 assert.deepEqual(m.players,[{pos:23},{pos:25}])
 assert.ok(m.act(0,'mark',23,gone+2000))
 assert.equal(m.ammo,supply(0)-1)
}
{
 const m=new Partners(4,1,0),b=m.b,mid=112
 m.players[0].pos=mid
 assert.ok(m.act(1,'throw',mid+1,0,{key:'a',range:1}))
 m.tick(750)
 assert.equal(m.players[0].air.to,mid-5)
 assert.equal(m.players[1].air.to,mid+6)
 m.tick(750+FLIGHT_MS-1)
 assert.ok(m.players.every(p=>p.air))
 m.tick(750+FLIGHT_MS)
 assert.deepEqual(m.players,[{pos:mid-5},{pos:mid+6}])
 assert.ok(m.act(1,'move',mid+5,2000))
 const path=knockback(b,b.cells[mid-15],b.cells[mid],b.cells[mid+1])
 assert.equal(path.to,mid-90)
}
{
 const m=new Partners(2,1,0),b=m.b
 m.players[0].pos=0;b.cells[0].open=true
 assert.ok(m.act(1,'throw',61,0,{key:'a',range:1}))
 m.tick(750)
 assert.ok(!m.players[0].air)
 assert.ok(m.act(0,'mark',0,800))
 assert.ok(m.players[1].air)
}
console.log('Chain knockback, direct hits, landing, input lock and two-second respawn passed')
