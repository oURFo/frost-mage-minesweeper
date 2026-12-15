export const levels=[
 {name:'入門',size:7,mines:5},
 {name:'簡單',size:9,mines:10},
 {name:'普通',size:11,mines:18},
 {name:'困難',size:13,mines:30},
 {name:'極限',size:15,mines:45}
]
export class Board {
 constructor({size=9,mines=10}={}){this.size=size;this.mines=mines;let mid=(size-1)/2;this.cells=Array.from({length:size*size},(_,i)=>({i,x:i%size-mid,z:Math.floor(i/size)-mid,n:0}));this.safe=this.remaining=size*size-mines;this.flags=0}
 step(a,dx,dz){if(Math.abs(dx)+Math.abs(dz)!==1)return a;return this.cells.find(b=>b.x===a.x+dx&&b.z===a.z+dz)??a}
 near(a){return this.cells.filter(b=>a!==b&&Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))<=1)}
 seed(first){
 const protectedCells=new Set([first,...this.near(first)]);let pool=this.cells.filter(b=>!protectedCells.has(b))
 for(let i=0;i<this.mines;i++){let [a]=pool.splice(Math.floor(Math.random()*pool.length),1);a.mine=true;this.near(a).forEach(b=>b.n++)}
 this.ready=true
 }
 mark(a){if(a.open||this.end)return;a.flag=!a.flag;this.flags+=a.flag?1:-1}
 dig(a){
 if(this.end||a.flag)return []
 if(!this.ready)this.seed(a)
 let todo=[[a,0]],out=[]
 if(a.open){let ns=this.near(a);if(ns.filter(b=>b.flag).length!==a.n)return [];todo=ns.map(b=>[b,0])}
 for(let [b,d] of todo){
 if(b.open||b.flag)continue
 b.open=true;out.push([b,d])
 if(b.mine){this.end='lost';break}
 this.remaining--
 if(!b.n)this.near(b).forEach(c=>todo.push([c,d+1]))
 }
 if(!this.remaining)this.end='won'
 return out
 }
}


