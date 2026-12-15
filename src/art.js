import * as T from './three.module.min.js'
export const snow=new T.TextureLoader().load('snow.png');snow.colorSpace=T.SRGBColorSpace
export function paint(draw){
 let c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export const glow=paint(c=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'white');g.addColorStop(.36,'#ffffff88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,256,256)})
export function halo(parent,color,size,x,y,z){
 let m=new T.Sprite(new T.SpriteMaterial({map:glow,color,depthWrite:false,blending:T.AdditiveBlending}));parent.add(m);m.scale.setScalar(size);m.position.set(x,y,z);return m
}
// Sweep sculpted cross sections with independent UVs and surface displacement.
function surface(rows,n,fn){
 let p=[],uv=[],ix=[]
 rows.forEach((row,j)=>{for(let i=0;i<=n;i++){
 let u=i/n,v=j/(rows.length-1),k=p.length/3
 let [x,y,z,s=u,t=v]=fn(row,u*Math.PI*2,u,v)
 p.push(x,y,z);uv.push(s,t)
 if(i<n&&j<rows.length-1)ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
 }})
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
export function tile(seed,base=false){
 let rows=base?[[.45,-.31],[.495,-.25],[.495,-.09],[.465,-.045],[.001,-.045]]:[[.462,-.08],[.49,-.024],[.49,.055],[.483,.092],[.461,.119],[.42,.13],[.32,.135],[.22,.14],[.1,.14],[.0001,.14]]
 let g=surface(rows,64,([r,h],a,u,v)=>{
 let x=Math.sin(a),z=Math.cos(a),q=r/Math.pow(x**14+z**14,1/14)
 let noise=Math.sin(a*9+seed)*.005+Math.sin(a*17+seed)*.003
 x*=q;z*=q;return [x,h+(base?0:noise*r*2),z,.5+x*.94,.5+z*.94]})
 let colors=[];for(let i=0;i<g.attributes.position.count;i++){
 let j=Math.floor(i/65);colors.push(...new T.Color((base?[0x163e6d,0x287bb2,0x63bedd,0x30749b,0x305c88]:[0x427ab9,0x5997d6,0x85baf0,0xc0e3ff,0xffffff])[Math.min(j,4)]).toArray())}
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g
}
function cloth(colors,stars){
 return paint(c=>{let g=c.createLinearGradient(0,256,0,0);colors.forEach(([k,col])=>g.addColorStop(k,col));c.fillStyle=g;c.fillRect(0,0,256,256)
 for(let i=0;i<3600;i++){c.fillStyle=Math.random()<.5?'#fff1':'#0001';c.fillRect(Math.random()*256,Math.random()*256,1,3)}
 if(stars){c.fillStyle='#ffe99e';for(let i=0;i<18;i++){let x=(i*71)%256,y=42+i*33%158;c.beginPath();c.moveTo(x,y-7);c.lineTo(x+2,y-1);c.lineTo(x+5,y);c.lineTo(x+1,y+2);c.lineTo(x,y+7);c.lineTo(x-2,y);c.fill()}}})
}
function loft(parent,rows,map,warp=(p)=>p,light=0,n=40){
 let geo=surface(rows,n,([r,h,x=0,z=0,d=1],a,u,v)=>warp([x+r*Math.sin(a),h,z+r*Math.cos(a)*d],a,v))
 let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,emissive:light,side:T.DoubleSide,roughness:.55}));parent.add(mesh);return mesh
}
export function wizard(){
 let root=new T.Group(),body=new T.Group(),hand=new T.Group();root.add(body);body.add(hand)
 const fabric=cloth([[0,'#190e45'],[.1,'#612ab6'],[.13,'#ffbb52'],[.16,'#fff2ac'],[.19,'#32177a'],[.65,'#753cdf'],[1,'#20104c']],true)
 const hat=cloth([[0,'#1e104f'],[.13,'#441792'],[.16,'#ffcc69'],[.2,'#ffde80'],[.24,'#7032cd'],[.39,'#281259'],[.41,'#f69738'],[.52,'#ffdd71'],[.54,'#371279'],[.79,'#793adb'],[1,'#270961']],true)
 let brass=cloth([[0,'#ffb840'],[.18,'#72341e'],[.55,'#e79b42'],[.83,'#fff7a4'],[1,'#cb7536']])
 let black=cloth([[0,'#160929'],[.5,'#100d28'],[1,'#43285d']]),gem=cloth([[0,'#1585ff'],[.6,'#afffff'],[1,'#fff']])
 loft(body,[[.01,.04],[.33,.06],[.36,.12],[.34,.18],[.28,.32],[.24,.46],[.26,.55],[.19,.66],[.01,.68]],fabric,([x,y,z],a,v)=>{let q=1+.09*Math.sin(a*9)*(1-v);return [x*q,y+.024*Math.sin(a*5)*(1-v),z*q-.06*(1-v)]})
 loft(body,[[0,.48],[.23,.54],[.29,.68],[.29,.8],[.22,.93],[0,.99]],black)
 for(let s of [-1,1]){
 loft(body,[[0,.67],[.029,.69],[.031,.75],[0,.78]],gem,p=>p,0xffea7b).position.set(s*.102,0,.284)
 let sleeve=loft(s>0?hand:body,[[0,-.1],[.12,-.09],[.13,0],[.11,.12],[.08,.23],[0,.26]],fabric)
 sleeve.position.set(s*.284,.39,.14);sleeve.rotation.z=s*.49
 }
 loft(body,[[.19,.81],[.43,.77],[.53,.79],[.54,.82],[.46,.85],[.33,.9],[.3,.97],[.265,1.06,-.02],[.21,1.18,-.05],[.15,1.3,-.11],[.096,1.38,-.2],[.05,1.4,-.31],[0,1.345,-.41]],hat,([x,y,z],a,v)=>[x,y+.63*z+.045*Math.sin(a*3)*Math.max(0,1-v*2),z-.04])
 loft(hand,[[0,0],[.035,.05],[.022,.12],[.032,.51],[.025,1.03],[.064,1.08],[.08,1.14],[0,1.18]],brass).position.set(.405,0,.24)
 for(let s of [-1,1])loft(hand,[[.04,1.07],[.033,1.15,s*.102],[.023,1.25,s*.14],[0,1.36,s*.126]],brass).position.set(.405,0,.24)
 loft(hand,[[0,1.13],[.094,1.26],[.075,1.33],[0,1.46]],gem,p=>p,0x13bfff,6).position.set(.405,0,.24)
 halo(hand,0x28edff,.65,.405,1.3,.26)
 const robes=new Map()
 function outfit(scout){
  if(!robes.has(scout)){
   const colors=scout?['#061746','#259ce9','#16357e']:['#490f26','#fa4d48','#8f1027']
   robes.set(scout,cloth([[0,colors[0]],[.1,colors[1]],[.14,'#ffda83'],[.2,colors[2]],[.45,colors[1]],[1,colors[0]]],true))
  }
  root.traverse(o=>{
   const m=o.material
   if(m&&(m.map===fabric||m.map===hat||[...robes.values()].includes(m.map)))m.map=robes.get(scout)
  })
 }
 return {root,body,hand,outfit}
}
export function orb(bomb){
 let group=new T.Group(),map=cloth(bomb?[[0,'#11071d'],[.5,'#401522'],[.6,'#fa4423'],[.65,'#160821'],[1,'#6c2b18']]:[[0,'#ac002d'],[.5,'#ff071b'],[.8,'#ff7861'],[1,'#fff']])
 loft(group,Array.from({length:17},(_,i)=>[.154*Math.sin(i*Math.PI/16),-.154*Math.cos(i*Math.PI/16)]),map,p=>p,bomb?0x290000:0xd00008)
 halo(group,0xff1515,.82,0,0,0);return group
}

export function bomb(){
 let group=new T.Group()
 let iron=cloth([[0,'#06091e'],[.32,'#121632'],[.44,'#3d2443'],[.48,'#ff7237'],[.52,'#fff48c'],[.56,'#e63719'],[.61,'#170f25'],[.85,'#50516b'],[1,'#0b0d20']])
 let gold=cloth([[0,'#723618'],[.25,'#ffa242'],[.5,'#ffde8a'],[.85,'#984420'],[1,'#ffe5a5']])
 loft(group,Array.from({length:25},(_,i)=>[.33*Math.sin(i*Math.PI/24),-.33*Math.cos(i*Math.PI/24)]),iron)
 loft(group,[[.09,.28],[.12,.31],[.12,.4],[.1,.43],[0,.43]],gold)
 loft(group,[[.03,.42],[.03,.49,.02],[.03,.54,.07],[.027,.55,.16],[.02,.53,.22]],gold)
 halo(group,0xffca34,.4,.23,.53,0)
 group.rotation.z=-.38
 return group
}
