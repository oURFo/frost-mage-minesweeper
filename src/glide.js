const directions={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}

// Keep the original arrival time across frames so long glides never pause at a seam.
export class Glide {
 constructor(board,start){
  this.board=board
  this.cell=start
  this.held=new Map()
  this.duration=195
 }
 press(source,key,now){
  if(!Object.hasOwn(directions,key)||this.held.get(source)===key)return
  this.held.delete(source)
  this.held.set(source,key)
  if(this.trip)this.buffer=key
  else this.launch(key,now)
 }
 release(source){this.held.delete(source)}
 stop(){this.held.clear();this.buffer=null}
 launch(key,time){
  if(!key)return
  const from=this.cell,to=this.board.step(from,...directions[key])
  if(from===to)return
  this.cell=to
  this.trip={from,start:time,end:time+this.duration}
 }
 sample(now){
  if(this.trip&&now>=this.trip.end){
   const next=this.buffer||[...this.held.values()].at(-1)
   const at=Math.max(this.trip.end,now-60)
   this.trip=null
   this.buffer=null
   this.launch(next,at)
  }
  const to=this.cell,from=this.trip?.from||to
  const t=this.trip?Math.max(0,(now-this.trip.start)/this.duration):1
  const dx=to.x-from.x,dz=to.z-from.z
  return {x:from.x+t*dx,z:from.z+t*dz,dx,dz}
 }
}
