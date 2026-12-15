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
  board.mark(mine)
  assert.deepEqual(board.dig(mine),[])
  board.mark(mine)
  if(i%2){board.dig(mine);assert.equal(board.end,'lost')}
  else{for(const c of board.cells)if(!c.mine&&!c.open)board.dig(c);assert.equal(board.end,'won')}
 }
 console.log(level.name,'passed')
}
