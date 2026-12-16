import {modes,FreeFlight,inLight} from './modes.js'
import {Glide} from './glide.js'
import * as T from './three.module.min.js'
import {snow,paint,glow,halo,tile,wizard,orb,bomb} from './art.js'
import {Board,levels} from './rules.js'
const $=s=>document.querySelector(s), scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.1,100),renderer=new T.WebGLRenderer({alpha:true,antialias:true}),canvas=renderer.domElement
document.body.append(canvas)
const skyLight=new T.HemisphereLight(0xfffaff,0x95baff,1.78);scene.add(skyLight)
let sun=new T.DirectionalLight(0xfff6e5,1.86);sun.position.set(-5,9,4);scene.add(sun)
import {FLIGHT_MS,FALL_MS,RESPAWN_MS,Partners,validPartners,blastCells,aim,axes,power,supply} from './partners.js'
let coop=false,charging=null,facing='w',impactAt=-Infinity,impactCell,shotEnd,teamArt
let first=false,night=false,duo=false,game,cells=[],selected=1
const mage=wizard(),fx=[],rand=Math.random,board=new T.Group()
scene.add(board)
const touch=matchMedia('(max-width:780px),(pointer:coarse)')
touch.onchange=()=>{resize();if(game)hud()}
function select(i){
 selected=i
 $('#stock').textContent=supply(i)+' 顆手雷'
 for(let [k,b] of Array.from($('#levels').children).entries())b.setAttribute('aria-pressed',i===k)
}
levels.forEach(({name,size,mines},i)=>{
 let b=document.createElement('button');b.className='level'
 let peaks=''
 for(let j=0;j<=i;j++){
 let x=75+(j-i/2)*23,y=10+Math.abs(j-i/2)*8+Math.sin(j*5)*4
 peaks+='<g transform="translate('+x+' '+y+')"><path fill="#548bc6" d="M-46 51L0 0 46 51Z"/><path fill="#204b87" d="M0 0L46 51H-13L5 22Z"/><path fill="#e3faff" d="M-21 23L0 0L22 24L6 16L0 23L-7 15Z"/></g>'
 }
 b.innerHTML='<svg viewBox="0 0 150 60" preserveAspectRatio="xMidYMax meet"><path fill="#baf7ff" d="M24 6l2 4 4 2-4 1-2 5-2-5-4-1 4-2zM98 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>'+peaks+'</svg><em>'+['I','II','III','IV','V'][i]+'</em><b>'+name+'</b><span>'+size+' × '+size+'</span><span>'+mines+' 顆雷</span>'
 b.onclick=()=>{select(i);sound(420+i*85,.25)}
 $('#levels').append(b)
})
select(selected)
scene.add(mage.root)
const base=tile(1,true),caps=Array.from({length:6},(_,i)=>tile(i)),mat=new T.MeshStandardMaterial({map:snow,vertexColors:true,roughness:.74}),ice=mat.clone()
function mesh(geo,m,parent=scene){let o=new T.Mesh(geo,m);parent.add(o);return o}
function begin(){
 modal.close()
 for(let b of cells){b.cap.material.dispose();if(b.ball)disposeModel(b.ball)}
 board.clear()
 game=new Board(levels[selected]);cells=game.cells;current=cells[Math.floor(cells.length/2)]
 glide=new Glide(game,current);height=.145;mage.root.rotation.set(0,-.23,0)
 started=stopped=casting=undefined;busy=false;shake=0;mage.root.visible=true
 document.body.classList.remove('menu');$('#menu').hidden=true;$('#time').textContent='00:00'
 for(let a of cells){
 let floor=mesh(base,ice,board);floor.position.set(a.x,0,a.z)
 a.cap=mesh(caps[a.i%6],mat.clone(),board);a.cap.position.copy(floor.position);a.cap.rotation.y=Math.floor(rand()*4)*Math.PI/2
 a.cap.material.color.setScalar(.89+rand()*.1)
}
 resize();hud();sound(440,.55,.08,880)
}

function disposeModel(o){
 o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose()}m.material?.dispose()})
 o.removeFromParent()
}
function decal(texture,size,color=0xffffff){
 let o=mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:texture,color,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;return o
}
let rune=paint(c=>{c.translate(128,128);c.strokeStyle='#fff';c.shadowColor='#00eeff';c.shadowBlur=8
 for(let r of [83,104,112]){c.lineWidth=r==104?5:2;c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
 for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.beginPath();c.moveTo(0,79);c.lineTo(5,94);c.lineTo(0,107);c.lineTo(-5,94);c.closePath();c.stroke();c.rotate(Math.PI/12);c.fillStyle='#fff';c.fillRect(-2,92,4,4);c.rotate(-Math.PI/12)}})
let shadow=decal(glow,1.28,0x0b0849),circle=decal(rune,1.19),focus=new T.PointLight(0x4aefff,1,1.65)
scene.add(focus)
import {FontLoader} from './FontLoader.js'
import {TextGeometry} from './TextGeometry.js'
import fontData from './font.js'
const font=new FontLoader().parse(fontData),digits={}
function number(a){
 const n=a.n,color=[0,0x72ecff,0x7dffb1,0xff9277,0xdbacff,0xffc45a,0x4affee,0xff93d2,0xffffff][n]
 if(!digits[n]){
 let geo=new TextGeometry(String(n),{font,size:.41,depth:.05,curveSegments:6,bevelEnabled:true,bevelThickness:.016,bevelSize:.012,bevelSegments:2});geo.center()
 let face=new T.MeshBasicMaterial({map:snow,color,transparent:true,opacity:.92,depthTest:false,depthWrite:false})
 let edge=face.clone();edge.color.setHex(0x15365c);digits[n]=[geo,[face,edge]]
 }
 let o=mesh(...digits[n],board);o.quaternion.copy(cam.quaternion);o.rotation.x+=.12;o.renderOrder=5;a.num=o
}
let current,glide,height,casting,busy=false,started,stopped,shake=0,muted=false,ac
function sound(freq,d=.3,v=.06,end=freq,wave='sine'){
 if(muted||!window.AudioContext)return
 ac??=new AudioContext();if(ac.state=='suspended')ac.resume()
 let s=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;s.type=wave;s.frequency.value=freq;s.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g).connect(ac.destination);s.start();s.stop(t+d)
}
function resize(){
 let w=innerWidth,h=innerHeight,narrow=w<=780&&h>560
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
 cam.clearViewOffset()
 if(!game){
 let top=$('#title').getBoundingClientRect().bottom,bottom=$('#choices').getBoundingClientRect().top
 let dist=Math.max(2.14*h/Math.max(55,bottom-top),2.3*h/w)/.516
 cam.position.set(0,.72+dist*.41,dist*.912);cam.lookAt(0,.72,0);cam.setViewOffset(w,h,0,(h-top-bottom)/2,w,h)
 return
 }
 if(duo&&!coop){layoutDuel(w,h);return}
 let n=game.size,land=h<=560,side=land&&touch.matches
 let top=land?50:narrow?112:88,bottom=side?12:touch.matches?205:land?65:Math.max(130,h*.15)
 if(coop){top=land?65:118;bottom=land?68:touch.matches?221:164}
 let room=Math.max(100,h-top-bottom),width=side?w*.48:w*.94
 let dist=Math.max(n*.85*h/room,n*h/width)/.516+n*.297
 cam.position.set(0,dist*.81,dist*.586);cam.lookAt(0,0,0)
 cam.setViewOffset(w,h,0,(bottom-top)/2+room*.055,w,h)
}
resize();window.onresize=resize
let flakes=new Float32Array(1800)
for(let i=0;i<flakes.length;i+=3){flakes[i]=(rand()-.5)*30;flakes[i+1]=rand()*11;flakes[i+2]=(rand()-.5)*22}
let sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(flakes,3))
scene.add(new T.Points(sg,new T.PointsMaterial({map:glow,size:.085,color:0xf5ffff,transparent:true,opacity:.8,depthWrite:false})))
let shard=new T.BufferGeometry();shard.setAttribute('position',new T.Float32BufferAttribute([-.09,0,0,.09,.02,0,.01,.18,.03,0,0,.09],3));shard.setIndex([0,2,1,0,3,2,1,2,3,0,1,3]);shard.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1,.5,.5],2));shard.computeVertexNormals()
let frost=new T.MeshStandardMaterial({map:snow,flatShading:true,side:T.DoubleSide})
function effect(o,d,step,dispose=true){fx.push({o,d,step,start:performance.now(),dispose})}
function rays(a,fire){
 const n=fire?112:54
 for(let i=0;i<n;i++){
 let angle=rand()*Math.PI*2,r=(fire?5.8:2.55)*(.3+rand()*.7),h=rand()*(fire?4.5:2.4)
 let o=halo(scene,fire?[0xff1600,0xffae25,0xfff2aa][i%3]:[0x67fcff,0xa98dff,0xffffff][i%3],.1,a.x,.25,a.z)
 effect(o,(fire?.88:.56)+rand()*.68,u=>{
 let q=1-(1-u)**2
 o.position.set(a.x+Math.sin(angle)*r*q,.22+h*4*u*(1-u),a.z+Math.cos(angle)*r*q)
 o.material.rotation=-angle;o.material.opacity=1-u*u
 o.scale.set(.08+.12*(1-u),(.24+rand()*.2)*(fire?3:1.7)*(1-u),1)
 })
 }
}
function burst(a,fire=false){
 rays(a,fire)
 for(let j=0;j<3;j++){
 let ring=decal(rune,1,fire?[0xff3212,0xffb13b,0xfff8ca][j]:[0x6cffff,0xc4a3ff,0xffffff][j])
 ring.position.set(a.x,.19,a.z);ring.material.blending=T.AdditiveBlending
 effect(ring,(fire?1.46:1.05)-j*.13,u=>{
 ring.position.y=.19+j*.55*u
 ring.scale.setScalar(.22+(1-(1-u)**3)*(fire?12:5.4)*(1-j*.22));ring.rotation.z=u*(j%2?-3:3);ring.material.opacity=(1-u)**1.4
 })
 }
 let light=halo(scene,fire?0xff7625:0x46deff,1,a.x,.55,a.z)
 effect(light,fire?1.15:.8,u=>{light.scale.setScalar((fire?15:5)*Math.sin(Math.PI*Math.sqrt(u)));light.material.opacity=1-u})
 if(!fire){
 for(let j=0;j<7;j++){
 let theta=j*Math.PI*2/7,o=halo(scene,j%2?0xc7a2ff:0x80ffff,1,a.x,.6,a.z)
 effect(o,.84,u=>{o.scale.set(.48*(1-u),5*Math.sin(Math.PI*u),1);o.position.set(a.x+Math.cos(theta+u*3)*.65,.45+u*2,a.z+Math.sin(theta+u*3)*.65)})
 }
 return
 }
 if(!duo)mage.root.visible=false;shake=duo?.65:1.55
 $('#flash').animate([{background:'#fff4c4'},{background:'#ff521375',offset:.17},{background:'transparent'}],1100)
 sound(155,1.8,.27,21,'sawtooth');sound(98,2,.42,22)
 if(ac&&!muted){
 let buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(rand()*2-1)*.6*(1-i/data.length)**4
 let noise=ac.createBufferSource(),filter=ac.createBiquadFilter();noise.buffer=buffer;filter.frequency.value=4100;filter.frequency.exponentialRampToValueAtTime(95,ac.currentTime+1.8);noise.connect(filter).connect(ac.destination);noise.start()
 }
 for(let i=0;i<68;i++){
 let o=halo(scene,i%2?0xff3a00:0xffbd36,1,a.x,.25,a.z),v=rand()*6.28,r=rand()*3.8
 effect(o,.78+rand()*.98,u=>{o.position.set(a.x+r*Math.cos(v)*u,.3+u*(1+r),a.z+r*Math.sin(v)*u);o.scale.setScalar((1-u)*3.3);o.material.opacity=1-u})
 }
 for(let i=0;i<42;i++){
 let o=mesh(shard,frost),v=rand()*6.28,r=1+rand()*4,h=rand()*4+1
 effect(o,1+rand()*.7,u=>{o.position.set(a.x+r*Math.cos(v)*u,h*4*u*(1-u),a.z+r*Math.sin(v)*u);o.rotation.set(v,u*14,u*8);o.scale.setScalar(3*(1-u*u))},false)
 }
}
function warning(a){
 const o=bomb(),flare=halo(scene,0xff2000,2,a.x,1,a.z)
 scene.add(o);$('#hint').textContent='地雷即將引爆！'
 for(let b of cells)if(b.num)b.num.visible=false
 for(let [i,ms] of [0,390,715,970,1170,1320].entries())setTimeout(()=>sound(520+85*i,.14,.115),ms)
 effect(flare,1.48,u=>{
 let pulse=Math.pow(.5+.5*Math.cos(2*Math.PI*(u*3+u*u*3)),2)
 o.position.set(a.x,.45+Math.min(1,u*5)*1.3+.11*pulse,a.z)
 o.scale.setScalar(1.28+.52*pulse+u*.25);o.rotation.y=Math.sin(u*21)*.18
 o.children[0].material.emissive.setRGB(pulse*2,pulse*.12,.015)
 flare.position.copy(o.position);flare.scale.setScalar(1.5+pulse*2.9);flare.material.opacity=.35+.65*pulse
 })
 setTimeout(()=>{disposeModel(o);burst(a,true);setTimeout(()=>{for(let b of cells)if(b.num)b.num.visible=true},1450)},1490)
}
function breakIce(a){
 a.down=true;a.cap.visible=false
 if(a.mine){warning(a);return}
 if(a.n)number(a)
 for(let i=0;i<9;i++){
 let o=mesh(shard,frost),angle=rand()*6.28,r=.12+rand()*.43,h=.22+rand()*.65
 effect(o,.38+rand()*.27,u=>{o.position.set(a.x+Math.sin(angle)*r*(.42+u),.12+h*4*u*(1-u)-u*.24,a.z+Math.cos(angle)*r*(.42+u));o.rotation.set(angle+u*7,u*6,angle);o.scale.setScalar(1.45*(1-u*u))},false)
 }
}
const modal=$('dialog')
function popup(title,body,again=false,over=false){
 stopInput()
 $('h2').textContent=title;$('p').innerHTML=body;$('section').replaceChildren()
 for(let text of [...(over?[]:['返回遊戲']),...(again?['重新開始','回到首頁']:[])]){
 let b=document.createElement('button');b.textContent=text;b.onclick=()=>text==='重新開始'?begin():text==='回到首頁'?location.reload():modal.close();$('section').append(b)}
 modal.oncancel=e=>{if(over)e.preventDefault()};if(!modal.open)modal.showModal()
}
$('#help').onclick=()=>!busy&&popup('雪地探索','使用 WASD 或四向搖桿，輕按一格，按住連續漂浮。移動不會觸雷。<br><br>按空白鍵或 E 探索，數字代表周圍八格的地雷數。按 F 放置或收回紅色光球。標記數相符時，再探索數字格可開啟其餘鄰格，標錯仍會引爆。<br><br>'+levels[selected].name+'難度，共 '+game.mines+' 顆地雷。打開全部 '+game.safe+' 格安全地塊即可獲勝。')
$('#home').onclick=()=>!busy&&popup('回到首頁？','目前的探索進度將會清除。',true)
$('#restart').onclick=()=>!busy&&popup('重新開始？','目前的探索進度將會清除。',true,!!game.end)
$('#audio').onclick=()=>{muted=!muted;$('#mute').setAttribute('visibility',muted?'visible':'hidden');sound(740)}
function hud(){
 if(duo)return
 $('#count').textContent=String(game.mines-game.flags).padStart(3,'0').replace('0-','-0');$('#label').textContent=current.flag?'取消':'標記'
 $('#hint').textContent=current.flag?'先取消標記才能探索':current.open?(current.n?'周圍有 '+current.n+' 顆地雷　·　標記數相符可再次探索':'這片雪地是安全的'):levels[selected].name+'　·　'+(touch.matches?'輕推一格，按住連續漂浮':'輕按一格，長按連續漂浮')
}
function mark(){
 if(duo)return
 if(busy||game.end||current.open)return
 stopInput()
 if(glide.trip&&glide.trip.end>performance.now()){
  busy=true
  setTimeout(()=>{busy=false;mark()},Math.max(0,glide.trip.end-performance.now()))
  return
 }
 let a=current;game.mark(a);if(!a.ball){a.ball=orb(false);board.add(a.ball)}a.ball.visible=a.flag
 sound(a.flag?490:880,.42,.08,a.flag?980:440);hud()
}
function dig(){
 if(coop)return teamAction()
 if(duo)return request('dig')
 if(busy||game.end||current.flag)return
 let a=current
 if(a.open&&(!a.n||game.near(a).filter(b=>b.flag).length!==a.n)){if(a.n)$('#hint').textContent='周圍需標記 '+a.n+' 顆地雷才能連開';return}
 stopInput();busy=true;started??=Date.now();casting=Math.max(performance.now(),glide.trip?.end??0);sound(330,.49,.07,1080)
 setTimeout(()=>{
 let list=game.dig(a);burst(a);sound(870,.65,.1,435)
 let delay=0,prev=-1
 for(let [b,d] of list){delay=d*88;setTimeout(()=>breakIce(b),delay);if(prev!==d){prev=d;setTimeout(()=>sound(630+d*80,.26,.039),delay)}}
 if(game.end)stopped=Date.now()
 if(game.end==='lost')delay+=1510
 setTimeout(()=>{busy=!!game.end;hud()
 if(game.end)$('#hint').textContent=game.end==='lost'?'地雷爆炸！':'雪原已淨化！'
 if(game.end){let won=game.end==='won'
 if(!won)for(let b of cells.filter(c=>c.mine)){if(b.ball)disposeModel(b.ball);let o=bomb();b.ball=o;board.add(o);o.scale.setScalar(.72);o.position.set(b.x,.34,b.z)}
 else [523,659,784,1046].forEach((n,i)=>setTimeout(()=>sound(n,.86),i*140))
 setTimeout(()=>popup(won?'雪原已淨化':'地雷爆炸！','已探索 '+(game.safe-game.remaining)+' / '+game.safe+' 格　·　'+$('#time').textContent,true,true),won?1050:1920)
 }},delay+160)
 },casting-performance.now()+450)
}
$('#mark').onclick=mark;$('#dig').onclick=dig
function syncCell(){
 if(current!==glide.cell){
  if(coop){
   const dx=glide.cell.x-current.x,dz=glide.cell.z-current.z
   facing=dx?(dx>0?'d':'a'):(dz>0?'s':'w')
  }
  current=glide.cell;if(duo&&!first)request("move");hud()}
}
function press(source,key){
 if(duo&&(locked||paused||closed))return
 if(!game||modal.open||busy||game.end)return
 if(coop){
  facing=key
  if(charging!==null)return
 }
 glide.press(source,key,performance.now())
 syncCell()
}
window.onkeydown=e=>{
 if(!game||modal.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
 const k=e.key.toLowerCase()
 const space=e.code==='Space'||k===' '
 if(space)e.preventDefault()
 if(e.repeat)return
 if(['w','a','s','d'].includes(k)||first&&['arrowleft','arrowright'].includes(k)){e.preventDefault();press(k,k)}
 if(space||k==='e'||e.code==='KeyE')dig()
 if(!duo&&k==='f')mark()
 if(coop&&k==='f'&&view.scout===side)teamAction()
}
window.onkeyup=e=>glide?.release(e.key.toLowerCase())
const pad=$('#stick'),knob=$('#stick i')
let pointer=null
function stopInput(){
 glide?.stop()
 pointer=null
 knob.style.transform=''
}
window.addEventListener('blur',stopInput)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()})
function steer(e){
 if(e.pointerId!==pointer)return
 let box=pad.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,z=e.clientY-box.top-box.height/2
 if(Math.hypot(x,z)<box.width*.15){glide.release('stick');knob.style.transform='';return}
 if(first){
  if(locked||paused||closed)return
  const r=Math.max(box.width*.34,Math.hypot(x,z))
  glide.stick=[x/r,z/r];knob.style.transform='translate('+x/r*69+'%,'+z/r*69+'%)'
  return
 }
 let dx=Math.abs(x)>Math.abs(z)?Math.sign(x):0,dz=dx?0:Math.sign(z)
 knob.style.transform='translate('+dx*69+'%,'+dz*69+'%)'
 press('stick',dx?(dx>0?'d':'a'):(dz>0?'s':'w'))
}
pad.onpointerdown=e=>{
 if(pointer!==null||busy||!game)return
 pointer=e.pointerId;pad.setPointerCapture(pointer);steer(e)
}
pad.onpointermove=steer
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
 if(pointer!==e.pointerId)return
 glide.release('stick');pointer=null;knob.style.transform=''
}
let last=0
renderer.setAnimationLoop(t=>{
 let dt=Math.min(.05,(t-last)/1000);last=t
 if(started){let s=Math.floor(((stopped||Date.now())-started)/1000);$('#time').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')}
 if(!game){
 mage.root.position.set(0,.09+.045*Math.sin(t*.0025),0)
 mage.root.rotation.y=-.22+.21*Math.sin(t*.001)
 mage.hand.position.y=.036*Math.sin(t*.003)
 circle.scale.setScalar(1.65);circle.rotation.z=t*.00048
 focus.position.set(-.5,.9,1.13);focus.intensity=.84+.24*Math.sin(t*.003)
 shadow.position.y=-.01
 }else{
 circle.scale.setScalar(1)
 const {x,z,dx,dz}=glide.sample(t,dt)
 syncCell()
 if(first)syncMotion(t)
 const a=current,p=mage.root.position,rot=mage.root.rotation
 height=T.MathUtils.damp(height,a.down?-.04:.145,12,dt)
 rot.z=T.MathUtils.damp(rot.z,-dx*.115,11,dt)
 rot.x=T.MathUtils.damp(rot.x,dz*.09,11,dt)
 rot.y=T.MathUtils.damp(rot.y,-.23+dx*.35,10,dt)
 let u=(t-casting)/1000,lift=u>0&&u<.45?Math.min(1,u/.3,(.45-u)/.15):0
 const drop=u>.32&&u<.78?Math.max(0,Math.min(1,(u-.32)/.13,(.78-u)/.33)):0
 p.set(x,height+(.185+.043*Math.sin(t*.0036))*(1-drop),z)
 mage.hand.position.y=lift*.47+.018*Math.sin(t*.004);mage.hand.rotation.z=lift*.17
 mage.body.position.y=.014*Math.sin(t*.003)-(u>.44&&u<.72?.1*Math.sin((u-.44)*11):0)
 const ground=!a.down || (glide.trip && !glide.trip.from.down) ? .145 : -.04
 shadow.position.set(x,ground+.012,z);circle.position.set(first?a.x:x,ground+.035,first?a.z:z);circle.rotation.z=t*.00046
 focus.position.set(x,p.y+.54,z);focus.intensity=1.1+.26*Math.sin(t*.004)+lift*2
 for(let b of cells){
 b.cap.material.emissive.setHex(b===a?0x007399:0)
 if(b.num)b.num.position.set(b.x+(b===a?-.31:0),.16+.04*Math.sin(t*.003+b.i),b.z+(b===a?.34:0))
 if(b.ball&&!game.end)b.ball.position.set(b.x+(b===a?-.37:0),.43+.06*Math.sin(t*.004),b.z+(b===a?.28:0))
 }
 }
 for(let i=fx.length-1;i>=0;i--){let f=fx[i],v=Math.max(0,(t-f.start)/1000/f.d);if(v>=1){scene.remove(f.o);if(f.dispose){f.o.material.dispose();if(f.o.isMesh)f.o.geometry.dispose()}fx.splice(i,1)}else f.step(v)}
 for(let i=0;i<flakes.length;i+=3){flakes[i]+=.12*dt*Math.sin(t*.001+i);flakes[i+1]-=dt*(.35+i%7*.11);if(flakes[i+1]<0)flakes[i+1]=11}
 sg.attributes.position.needsUpdate=true;shake=Math.max(0,shake-dt*1.35);cam.position.x=shake*(rand()-.5)*.39;if(coop)teamFrame(t,dt);else if(duo)battleFrame(t,dt);else renderer.render(scene,cam)
})



// Multiplayer lobby and authoritative round clock
import {connect,code} from './link.js'
import {prepareRelay} from './relay.js'
import {Duel,startingHP} from './duel.js'
let hosting=false,link,match,view,side=0,paused=false,closed=false
let clock=0,nextStart=0,deadline=0,lastTick,remaining=0,nextDig=0,round=0,locked=false
let rival,other=[],offset,remoteCast=-Infinity,flight=new Map(),pending=false
const wideCam=new T.OrthographicCamera(-10,10,10,-10,.1,120)
let variant='classic'
const icons=['M3 3H21V21H3ZM9 3V21M15 3V21M3 9H21M3 15H21','M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12','M20 15A9 9 0 0 1 9 3A9.2 9.2 0 1 0 20 15ZM18 2V8M15 5H21']
function chooseMode(i){
 variant=modes[i].id
 Array.from($('#variantList').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
 $('#variantNote').textContent=modes[i].help
 resize()
}
modes.forEach((mode,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+mode.label
 b.onclick=()=>{chooseMode(i);sound(510+i*90,.23)}
 $('#variantList').append(b)
})
chooseMode(0)
function sizes(host,partners=false){
 if(host)prepareRelay()
 $('#visibility').hidden=!host
 $('#publicRoom').checked=false
 if(partners)variant='partners'
 else if(variant==='partners')chooseMode(0)
 $('#teamInfo').hidden=!partners
 $('#variants').hidden=!host||partners
 hosting=host;$('#modes').hidden=true;$('#sizes').hidden=false
 $('#pickTitle').textContent=partners?'合作模式 · 排雷搭檔':host?'雙人模式 · 選擇棋盤':'選擇難度'
 $('#start').lastChild.textContent=host?'開局':'開始冒險';resize()
}
function showDuelGuide(){
 box('雙人玩法',$('#duelRules').innerHTML,[[duo?'繼續對戰':'返回首頁',()=>modal.close()]])
 modal.oncancel=null
 $('.guide').focus({preventScroll:true})
 $('.guide').scrollTop=0
}
$('#duelGuide').onclick=showDuelGuide
$('#solo').onclick=()=>sizes(false)
$('#host').onclick=()=>sizes(true)
$('#coop').onclick=()=>sizes(true,true)
$('#teamGuide').onclick=teamGuide
$('#back').onclick=()=>{$('#modes').hidden=false;$('#sizes').hidden=true;resize()}
import {lobby} from './lobby.js'
const publicLobby=lobby({box,room,cancel:cancelRoom,
 configure({level,mode}){
  select(level)
  if(mode==='partners')variant=mode
  else chooseMode(0)
 },
 describe(mode,level){
  const spec=levels[level],name=mode==='partners'?'合作 · 排雷搭檔':'雙人 · '+modes.find(v=>v.id===mode).label
  return name+'<br>第 '+(level+1)+' 級 · '+spec.name+'　'+spec.size+' × '+spec.size
 }
})
$('#start').onclick=()=>{
 if(!hosting)return begin()
 if($('#publicRoom').checked)return publicLobby.host(variant,selected)
 room(true,code())
}
function box(title,html,buttons){
 stopInput()
 $('h2').textContent=title;$('p').innerHTML=html;$('section').replaceChildren()
 for(const [text,fn] of buttons){
  let b=document.createElement('button');b.textContent=text;b.onclick=fn;$('section').append(b)
 }
 modal.oncancel=e=>{e.preventDefault();if(!duo)cancelRoom()}
 if(!modal.open)modal.showModal()
}
function cancelRoom(){publicLobby.clear();link?.close();link=null;modal.close()}
function leave(){
 if(closed)return
 closed=true;link?.leave();setTimeout(()=>location.reload(),210)
}
function ended(reason){
 if(closed)return
 if(!duo){box('無法配對',reason,[['返回',cancelRoom]]);return}
 closed=true;paused=true;showBanner("")
 box('房間已關閉',reason,[['回到首頁',()=>location.reload()]])
}
$('#join').onclick=()=>{
 prepareRelay()
 function submit(){
  const id=$('#room').value.trim().toUpperCase()
  if(!/^[A-HJ-NP-Z2-9]{6}$/.test(id)){$('#notice').textContent='請輸入六位英數配對碼';return}
  room(false,id)
 }
 box('加入房間','<label for="room">輸入好友的配對碼</label><input id="room" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false"><small id="notice"></small>',[['返回',cancelRoom],['加入',submit]])
 $('#room').focus();$('#room').onkeydown=e=>{if(e.key==='Enter')submit()}
}
function room(host,id,publicInfo=null){
 hosting=host;side=host?0:1;sound(620)
 const joining=publicInfo&&!host
 let syncing,lastSync=-Infinity
 if(joining)syncing=publicLobby.connecting(publicInfo,()=>link?.send({t:'sync'}))
 else box(host?'建立房間':'加入房間','正在連線…',[['取消',cancelRoom]])
 link=connect(host,id,{
  wait(key){
   if(publicInfo)return publicLobby.wait(publicInfo)
   const spec=levels[selected]
   box('等待好友加入',(variant==='partners'?'排雷搭檔<br>'+spec.size+' × '+spec.size+'　·　'+supply(selected)+' 顆手雷':modes.find(v=>v.id===variant).label+'<br>'+spec.size+' × '+spec.size+'　·　每人 '+startingHP(spec.mines)+' HP')+'<code id="code"></code>將配對碼傳給好友。<br>雙方連線後倒數 3 秒開局。',[['取消',cancelRoom],['複製配對碼',async e=>{
    try{await navigator.clipboard.writeText(key);e.target.textContent='已複製'}catch{window.getSelection().selectAllChildren($('#code'));e.target.textContent='請手動複製'}
   }]])
   $('#code').textContent=key
  },
  open(resume){
   if(joining&&!duo)syncing()
   else publicLobby.clear()
   paused=false;pending=false;lastTick=performance.now()
   if(host){if(resume)broadcast({resume:true});else newRound()}
  },
  pause(){paused=true;charging=null;stopInput();showBanner('連線中斷，正在重連…')},
  end(reason){
   publicLobby.clear()
   if(joining&&!duo&&!closed)return publicLobby.retry(publicInfo)
   ended(reason)
  },
  data(m){
   if(host){
    if(publicInfo&&m.t==='sync'&&match&&performance.now()-lastSync>=1000){
     lastSync=performance.now()
     link.send({t:'hello'})
     link.send({t:'state',wait:Math.max(0,nextStart-clock),limit:Math.max(0,deadline-clock),...match.state(clock,1)})
     return
    }
    if(m.round!==round)return
    if(m.t==='vote')vote(1)
    if(m.t==='act'&&(coop?['move','mark','throw']:['move','dig']).includes(m.kind))command(1,m.kind,m.i,m.point)
   }else if(m.t==='state'&&validSnapshot(m)){
     const expected=publicInfo?.expected
     if(expected&&(m.mode!==expected.mode||m.level!==expected.level)){
      if(!duo)publicLobby.retry(publicInfo)
      return
     }
     renderState(m)
     if(joining)publicLobby.clear()
   }
  }
 })
}
function validSnapshot(m){
 const spec=levels[m.level]
 if((m.mode!=='partners'&&!modes.some(v=>v.id===m.mode))||round&&m.mode!==variant)return false
 if(!Number.isInteger(m.level)||!spec||!Number.isSafeInteger(m.round)||m.round<Math.max(1,round)||m.round>round+1)return false
 if(m.mode==='partners')return validPartners(m,spec)
 const idx=i=>Number.isInteger(i)&&i>=0&&i<spec.size**2
 const player=i=>i===0||i===1
 const count=n=>Number.isInteger(n)&&n>=0&&n<=spec.mines
 if(!Array.isArray(m.players)||m.players.length!==2||m.max!==startingHP(spec.mines)||!Array.isArray(m.votes)||m.votes.length!==2)return false
 if(!m.players.every(p=>p&&idx(p.pos)&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))<spec.size/2&&count(p.hp)&&count(p.mines)&&Number.isFinite(p.cool)&&Array.isArray(p.cells)&&p.cells.length===spec.size**2&&p.cells.every(x=>Number.isInteger(x)&&x>=-2&&x<=8)))return false
 if(!Array.isArray(m.shots)||m.shots.length>2||!m.shots.every(s=>s&&player(s.side)&&idx(s.from)&&idx(s.to)&&Number.isFinite(s.left)&&Number.isInteger(s.id)))return false
 if(m.hits&&(!Array.isArray(m.hits)||m.hits.length>2||!m.hits.every(h=>h&&player(h.side)&&idx(h.i)&&[1,2].includes(h.damage))))return false
 return (!m.action||player(m.action.who)&&idx(m.action.i))&&[null,0,1,2].includes(m.result)&&Number.isFinite(m.wait)&&Number.isFinite(m.limit)
}
function newRound(){
 clock=0;lastTick=performance.now();deadline=0;nextStart=3000
 match=variant==='partners'?new Partners(selected,round+1,round?1-match.scout:undefined):new Duel(selected,round+1,variant)
 broadcast()
}
function broadcast(extra={}){
 const data={t:'state',wait:Math.max(0,nextStart-clock),limit:Math.max(0,deadline-clock),...extra}
 const m={...data,...match.state(clock,0)}
 link.send(match instanceof Partners?{...data,...match.state(clock,1)}:m);renderState(m)
}
function command(who,kind,i,point){
 if(!match||paused||closed||clock<nextStart||match.settling)return
 advanceClock()
 if(match.settling)return
 const ok=match.act(who,kind,i,clock,point)
 if(ok||kind==='dig'||kind==='throw')broadcast({action:ok?{who,kind,i}:null,ack:kind==='dig'||kind==='throw'?who:null})
}
function request(kind,teamPoint){
 if(!duo||paused||locked||closed||modal.open)return
 const i=current.i
 if(kind==='dig'){
  if(pending||performance.now()<nextDig||current.open)return
  pending=true;if(!first)stopInput()
 }
 const point=first?{x:glide.x,z:glide.z}:teamPoint
 if(hosting)command(0,kind,i,point)
 else link.send({t:'act',round,kind,i,point})
}
function vote(who){
 if(match?.result==null)return
 if(match.vote(who))newRound()
 else broadcast()
}
function showBanner(text){
 $('#banner').hidden=!text;$('#banner').textContent=text||''
}
function resultBox(){
 const agreed=view.votes[side],friend=view.votes[1-side]
 const title=coop?(view.result?'排雷成功！':'手雷耗盡'):view.result===2?'平手':view.result===side?'勝利！':'敗北'
 const buttons=[['退出房間',leave]]
 if(!agreed)buttons.unshift(['再來一局',()=>{if(hosting)vote(0);else link.send({t:'vote',round})}])
 box(title,(coop?'剩餘地雷 '+view.mines+'　·　手雷 '+view.ammo+'<br>再戰將交換角色<br>':'我方 '+view.players[side].hp+' HP　·　對手 '+view.players[1-side].hp+' HP<br>')+
  (agreed?'等待好友同意':friend?'好友邀請你再戰':'要再來一局嗎？')+'　<span id="seconds"></span>',buttons)
}
function advanceClock(){
 if(!hosting||!match||paused||closed)return
 const now=performance.now(),before=clock;clock+=Math.max(0,now-lastTick);lastTick=now
 if(deadline&&clock>=deadline){link.leave();ended('再戰等待時間已結束。');return}
 const hits=match.tick(clock)
 if(match.result!==null&&!deadline)deadline=clock+30000
 if(hits.length||coop&&match.moved||before<nextStart&&clock>=nextStart)broadcast({hits})
}
setInterval(advanceClock,25)
window.addEventListener('pagehide',()=>link?.close())
function arena(){
 first=variant==='first';night=variant==='night'
 document.body.classList.toggle('night',night);document.body.classList.toggle('first',first)
 duo=true;document.body.classList.add('duo');$('#versus').hidden=false
 if(!rival){rival=wizard();scene.add(rival.root)}
 for(const c of other){if(c.ball)disposeModel(c.ball);c.cap.material.dispose()}
 for(const o of flight.values())disposeModel(o)
 flight.clear()
 begin()
 configureArena()
 offset=game.size+1
 other=new Board(levels[selected]).cells
 for(const c of other){
  c.x+=offset
  const floor=mesh(base,ice,board);floor.position.set(c.x,0,c.z);floor.layers.set(1)
  c.cap=mesh(caps[c.i%6],mat.clone(),board);c.cap.position.copy(floor.position);c.cap.layers.set(1)
 }
 rival.root.position.set(offset,.3,0);remoteCast=-Infinity
 $('#home').onclick=()=>box('離開對戰？','離開後雙方都會退出房間。',[['繼續',()=>modal.close()],['退出房間',leave]])
 $('#help').onclick=showDuelGuide
 resize()
}
let stacked=false
const localCam=new T.OrthographicCamera(-1,1,1,-1,.1,120)
const overlay=new T.Scene(),arcCam=new T.OrthographicCamera(-1,1,1,-1,.1,1000)
overlay.add(skyLight.clone(),sun.clone())
arcCam.position.z=500
function fitBoard(camera,x,width,height){
 const scale=Math.min(width/(game.size+.52),height/(game.size*.812+.85))
 camera.left=-width/(2*scale);camera.right=-camera.left
 camera.top=height/(2*scale);camera.bottom=-camera.top
 camera.position.set(x,32,23);camera.lookAt(x,0,0);camera.updateProjectionMatrix()
 return scale
}
function layoutPortrait(w,h){
 const controls=Math.min(175,Math.round(h*.215)),top=54,bar=37
 const room=h-controls-top-2*bar
 const enemyH=Math.round(room*.35),ownH=room-enemyH
 const mineTop=top+bar+enemyH
 $('#mine').style.top=mineTop+'px';$('#theirs').style.top=top+'px'
 const enemyW=Math.min(w,Math.ceil(enemyH*(game.size+.6)/(game.size*.812+.85)))
 const scale=fitBoard(localCam,0,w,ownH)
 const enemyScale=fitBoard(spectator,offset,enemyW,enemyH)
 wideCam.quaternion.copy(localCam.quaternion)
 Object.assign(split,{w,h:ownH,y:controls,enemyH,enemyW,enemyY:h-mineTop,scale,enemyScale})
 eyes.aspect=w/ownH;eyes.fov=86;eyes.updateProjectionMatrix()
 $('#footing').style.bottom=(controls+4)+'px'
 arcCam.left=-w/2;arcCam.right=w/2;arcCam.top=h/2;arcCam.bottom=-h/2;arcCam.updateProjectionMatrix()
}
function layoutDuel(w,h){
 stacked=w<=780&&h>w&&h>560
 document.body.classList.toggle('stacked',stacked)
 for(const el of [$('#mine'),$('#theirs')]){el.style.top='';el.style.left=''}
 if(stacked)return layoutPortrait(w,h)
 if(first){layoutFirst(w,h);$('#mine').style.left='25%';$('#theirs').style.left='75%';return}
 const land=h<=560,top=land?60:w<=780?140:110,bottom=land?104:touch.matches?205:130
 const scale=Math.min(w/(2*offset),Math.max(95,h-top-bottom)/(.82*game.size+.8))
 const hw=w/scale/2,hh=h/scale/2,center=(top-bottom)/2/scale
 wideCam.left=-hw;wideCam.right=hw;wideCam.top=hh+center;wideCam.bottom=-hh+center
 wideCam.position.set(offset/2,32,23);wideCam.lookAt(offset/2,0,0);wideCam.updateProjectionMatrix()
 for(const [i,s] of ['#mine','#theirs'].entries()){
  const spacing=Math.min(w/4,Math.max(offset*scale/2,Math.min(245,w*.25)))
  $(s).style.left=(w/2+(i?spacing:-spacing))+'px'
 }
}
function field(who){return who===side?cells:other}
function updateTile(c,value){
 if(c.value===value)return
 c.value=value;c.open=c.down=value>=0;c.cap.visible=!c.open
 if(c.num){board.remove(c.num);c.num=null}
 c.n=Math.max(0,value)
 if(c.n){number(c);if(c.x>game.size/2)c.num.layers.set(1);c.num.quaternion.copy(wideCam.quaternion);c.num.position.set(c.x,.2,c.z)}
}
function renderState(m){
 if(m.mode==='partners')return teamState(m)
 const now=performance.now(),fresh=round!==m.round,prev=view
 view=m
 if(fresh){
  selected=m.level;variant=m.mode;round=m.round;pending=false;nextDig=0;offset=levels[selected].size+1
  arena()
 }
 if(m.ack===side||m.resume)pending=false
 if(m.resume){const own=m.players[side];current=cells[own.pos];glide=first?new FreeFlight(game,own.x,own.z):new Glide(game,current)}
 locked=!!m.wait||m.players.some(p=>p.hp===0)
 if(locked){stopInput();glide.trip=null}
 remaining=now+m.wait
 for(const [i,p] of m.players.entries()){
  const local=i===side,arr=field(i),el=$(local?'#mine':'#theirs')
  if(local)nextDig=now+p.cool
  el.querySelector('span').textContent=p.hp+' / '+m.max+' HP'
  el.querySelector('meter').max=m.max;el.querySelector('meter').value=p.hp
  el.querySelector('small').textContent='剩餘地雷 '+p.mines
  arr.forEach((c,k)=>updateTile(c,p.cells[k]))
 }
 if(m.action?.kind==='dig'){
  const {who,i}=m.action
  if(who===side)casting=now-260;else remoteCast=now-260
  burst(field(who)[i]);sound(680,.32,.05,1050)
 }
 for(const hit of m.hits||[]){
  const c=field(hit.side)[hit.i]
  burst(c,true)
  const el=$(hit.side===side?'#mine':'#theirs')
  el.animate([{filter:'brightness(3)',color:'#ff5b46'},{filter:'brightness(1)'}],630)
  const label=document.createElement('b');label.textContent='−'+hit.damage+' HP'
  label.style.cssText='position:absolute;top:100%;left:0;width:100%;color:#ffce8b;font-size:24px;text-shadow:0 2px 3px #8f121d'
  el.append(label);setTimeout(()=>label.remove(),880)
 }
 for(const [id,o] of flight)if(!m.shots.some(s=>s.id===id)){disposeModel(o);flight.delete(id)}
 for(const s of m.shots){
  if(!flight.has(s.id)){
   const o=bomb();o.scale.setScalar(1.38);scene.add(o);flight.set(s.id,o)
  }
  flight.get(s.id).userData={s,end:now+s.left}
 }
 if(m.result!==null){
  remaining=now+m.limit
  if(prev?.result==null){
   const matchRound=round
   setTimeout(()=>{if(!closed&&round===matchRound)resultBox()},850)
  }else resultBox()
 }
 hud()
}
function battleFrame(t,dt){
 const p=view.players[1-side],target=other[p.pos],r=rival.root
 const dx=offset+p.x-r.position.x,dz=p.z-r.position.z
 const k=Math.min(1,dt*5.2/(Math.hypot(dx,dz)||1))
 r.position.x+=dx*k;r.position.z+=dz*k;r.position.y=.32+.04*Math.sin(t*.003)
 rival.hand.position.y=Math.max(0,1-Math.abs(t-remoteCast-260)/190)*.44
 for(const c of other){
  c.cap.material.emissive.setHex(c===target?0x963324:0)
  if(c.num)c.num.position.set(c.x+(c===target?-.32:0),.2+.04*Math.sin(t*.003),c.z+(c===target?.34:0))
 }
 for(const o of flight.values()){
  const {s,end}=o.userData,a=field(s.side)[s.from],b=field(1-s.side)[s.to]
  let u=Math.max(0,Math.min(1,1-(end-t)/950))
  if(stacked){
   const point=c=>{
    const remote=c.x>game.size/2,scale=remote?split.enemyScale:split.scale
    return [(c.x-(remote?offset:0))*scale,(remote?split.enemyY+split.enemyH/2:split.y+split.h/2)-innerHeight/2-c.z*scale*.812]
   }
   const [ax,ay]=point(a),[bx,by]=point(b)
   if(o.parent!==overlay)overlay.add(o)
   const arc=Math.sin(Math.PI*u)
   o.position.set(ax+(bx-ax)*u+arc*innerWidth*.1,ay+(by-ay)*u,0)
   o.scale.setScalar(26+arc*28);o.rotation.z=6*u
   continue
  }
  if(o.parent!==scene){scene.add(o);o.scale.setScalar(1.38)}
  o.position.set(a.x+(b.x-a.x)*u,.52+Math.sin(Math.PI*u)*game.size*.38,a.z+(b.z-a.z)*u)
  o.rotation.z=6*u
  if(!paused&&u<1&&rand()<.65){
   const v=halo(scene,0xff9933,.95,...o.position.toArray())
   effect(v,.32,q=>{v.material.opacity=1-q;v.scale.setScalar(1-q)})
  }
 }
 const s=Math.max(0,Math.ceil((remaining-t)/1000))
 if(!paused&&!closed){
  showBanner(view.result!==null?'':locked?(view.players.some(p=>!p.hp)?'攻擊結算中':s||'開始'):'')
  if($('#seconds'))$('#seconds').textContent=s+' 秒'
 }
 const wait=Math.max(0,nextDig-t)
 $('#dig').disabled=locked||paused||pending||wait>0
 $('#hint').textContent=closed?'房間已關閉':paused?'等待重連':wait?'探索冷卻 '+(wait/1000).toFixed(1)+' 秒':current.open?'此格已開啟':'挖出地雷攻擊對手　·　每 2.5 秒探索一次'
 wideCam.position.x=offset/2+shake*(rand()-.5)*.25
 if(night)lightNight(r)
 if(first)renderFirst(t);else if(stacked)renderSplit(localCam);else renderer.render(scene,wideCam)
}



const eyes=new T.PerspectiveCamera(84,1,.035,55)
const spectator=new T.OrthographicCamera(-1,1,1,-1,.1,100)
const lamp=new T.PointLight(0xffc17c,0,3.55,1.45)
const split={};let drag=null,staff,lastMove=0,lastX=0,lastZ=0
scene.add(lamp,eyes)
wideCam.layers.enable(1);spectator.layers.enable(1)
function configureArena(){
 rival.root.traverse(o=>o.layers.set(1))
 if(night){
  skyLight.intensity=.075;sun.intensity=.075
  focus.color.setHex(0x7ce6ff);focus.distance=3.55;focus.decay=1.45
  lamp.intensity=7
 }
 if(!first)return
 glide=new FreeFlight(game);lastX=lastZ=lastMove=0
 mage.root.visible=false;shadow.visible=false
 if(!staff){
  staff=mage.hand.clone()
  eyes.add(staff)
 }
 $('#footing').hidden=false
}
function lightNight(enemy){
 const p=mage.root.position
 focus.position.set(p.x,1.22,p.z);focus.intensity=7+.23*Math.sin(last*.004)
 lamp.position.set(enemy.position.x,1.22,enemy.position.z)
 for(const c of cells)if(c.num)c.num.visible=inLight(c,p)
 for(const c of other)if(c.num)c.num.visible=inLight(c,enemy.position)
}
function syncMotion(t){
 if(locked||paused||closed||modal.open||t-lastMove<65)return
 if(glide.x===lastX&&glide.z===lastZ)return
 lastMove=t;lastX=glide.x;lastZ=glide.z;request('move')
}
canvas.addEventListener('pointerdown',e=>{
 if(!first||modal.open||e.clientX>split.w||(stacked&&(innerHeight-e.clientY<split.y||innerHeight-e.clientY>split.y+split.h))||drag||paused)return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||paused||modal.open)return
 glide.look(e.clientX-drag.x,e.clientY-drag.y)
 drag.x=e.clientX;drag.y=e.clientY
})
canvas.addEventListener('lostpointercapture',()=>drag=null)
function layoutFirst(w,h){
 const land=h<=560,top=land?59:w<=780?123:100
 const bottom=land?78:touch.matches?207:135
 const sw=Math.floor(w/2),room=Math.max(100,h-top-bottom)
 const sh=Math.min(room,Math.floor(sw*1.42)),y=bottom+Math.floor((room-sh)/2)
 Object.assign(split,{w:sw,h:sh,y})
 eyes.aspect=sw/sh
 eyes.fov=eyes.aspect>1.8?74:86
 eyes.updateProjectionMatrix()
 const scale=Math.min((w-sw)/(game.size+.7),sh/(game.size*.82+.8))
 spectator.left=-(w-sw)/scale/2;spectator.right=-spectator.left
 spectator.top=sh/scale/2;spectator.bottom=-spectator.top
 spectator.position.set(offset,32,23);spectator.lookAt(offset,0,0);spectator.updateProjectionMatrix()
 $('#footing').style.bottom=(y+5)+'px'
}
function renderFirst(t){
 const {w,h,y}=split
 eyes.position.set(glide.x,1.42+.018*Math.sin(t*.003)+shake*.045,glide.z)
 eyes.rotation.set(-glide.pitch,-glide.yaw,0,'YXZ')
 for(const c of cells)if(c.num){
  c.num.position.set(c.x,.13,c.z);c.num.quaternion.copy(eyes.quaternion)
  c.num.scale.setScalar(c===current?.57:.78)
 }
 const u=(t-casting)/1000
 const swing=u>0&&u<.55?Math.sin(u/.55*Math.PI):0
 const aspect=eyes.aspect,half=Math.tan(eyes.fov*Math.PI/360)*.48
 const size=Math.min(1,aspect)*half*1.07
 staff.scale.setScalar(size)
 staff.rotation.set(0,0,-.15+.44*swing)
 staff.position.set(half*aspect*.73-size*.58,half*(-1.14+.025*Math.sin(t*.004)-.19*swing),-.48-size*.24)
 const coord=String.fromCharCode(65+current.i%game.size)+(1+Math.floor(current.i/game.size))
 const tileInfo=current.open?(current.n?'周圍有 '+current.n+' 顆雷':'空地'):'未探索'
 const text='腳下 '+coord+' · '+tileInfo+'　｜　拖曳轉頭'
 if($('#footing').textContent!==text)$('#footing').textContent=text
 renderSplit(eyes)
}
function renderSplit(camera){
 const {w,h,y,enemyY,enemyW,enemyH}=split
 renderer.autoClear=false
 renderer.setScissorTest(false);renderer.clear()
 renderer.setScissorTest(true)
 renderer.setViewport(0,y,w,h);renderer.setScissor(0,y,w,h)
 if(first)staff.visible=true
 if(stacked&&!first)localCam.position.x=shake*(rand()-.5)*.25
 renderer.render(scene,camera)
 if(first)staff.visible=false
 const rect=stacked?[Math.floor((w-enemyW)/2),enemyY,enemyW,enemyH]:[w,y,innerWidth-w,h]
 renderer.setViewport(...rect);renderer.setScissor(...rect)
 renderer.render(scene,spectator)
 renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
 if(stacked&&flight.size){renderer.clearDepth();renderer.render(overlay,arcCam)}
 renderer.autoClear=true
}

function teamGuide(){
 charging=null
 box('排雷搭檔',`<span class="guide" tabindex="0">
 <span class="lead">共用一張棋盤，中央安全區自動打開。走過地雷不會引爆，沒有 HP。</span>
 <b>藍袍・偵查</b>只有你能看見數字。站到目標上按標記或 F，放置紅色十字準心。新標記取代舊的，原地再按可取消。偵查不能開格。
 <b>紅袍・排雷</b>移動決定面向，金色箭頭指向前方。按擲出、E 或空白鍵開始蓄力，再按一次向前投出 1～3 格。蓄力時用方向搖桿或 WASD 原地轉向，大金圈顯示落點，小金圈顯示十字範圍。落點越界時不消耗手雷。
 <b>共同目標</b>清除全部地雷就獲勝。空白格會連鎖展開，拆雷後數字會更新。每次炸開中心和上下左右各一格，可一次拆除多顆地雷。即使中心已開，也能炸開鄰格。十字範圍和本次連鎖新開格上的法師會從爆心向外飛 5 格。正中爆心時沿投擲方向飛。飛出棋盤會掉落，消失 2 秒後在起點復活。手雷用完仍有地雷就失敗。
 <span>入門至極限分別有 ${levels.map((_,i)=>supply(i)).join('、')} 顆手雷。再戰會交換角色。</span></span>`,[[coop?'繼續合作':'返回',()=>modal.close()]])
 modal.oncancel=null
 $('.guide').focus({preventScroll:true})
}
function teamAction(){
 if(locked||paused||closed||modal.open||pending)return
 if(view.scout===side){request('mark');return}
 if(view.shot||!view.ammo)return
 if(charging===null){
  stopInput();charging=performance.now();sound(480,.2,.04,860);return
 }
 const {range}=power(performance.now()-charging)
 if(!aim(game,current,facing,range)){sound(180,.16);return}
 charging=null;pending=true
 request('throw',{key:facing,range})
}
function teamProps(){
 const symbol=(type,size)=>{
  const texture=paint(c=>{
   c.translate(128,128)
   c.beginPath()
   if(type==='arrow'){
    c.moveTo(-78,58);c.lineTo(0,-60);c.lineTo(78,58)
   }else{
    c.arc(0,0,82,0,Math.PI*2)
    if(type==='mark')for(let i=0;i<4;i++){
     c.rotate(Math.PI/2);c.moveTo(0,30);c.lineTo(0,115)
    }
   }
   c.lineCap='round';c.lineJoin='round'
   for(const [width,col] of [[25,'#281026'],[16,type==='mark'?'#ff1644':'#ffbc26'],[5,type==='mark'?'#ffb7a6':'#fffce0']]){
    c.lineWidth=width;c.strokeStyle=col;c.stroke()
   }
  })
  const obj=decal(texture,size)
  obj.material.depthTest=false;obj.renderOrder=type==='mark'?9:8
  return obj
 }
 const orb=bomb();scene.add(orb)
 return {orb,mark:symbol('mark',1.12),arrow:symbol('arrow',.64),spots:Array.from({length:5},(_,i)=>symbol('spot',i?.79:1.26))}
}
function teamState(m){
 const now=performance.now(),fresh=m.round!==round,prev=view
 view=m
 const scout=m.scout===side
 if(fresh){
  round=m.round;selected=m.level;variant=m.mode;duo=coop=true;pending=false
  facing=side?'a':'d';charging=null;impactAt=-Infinity
  document.body.classList.add('duo','team')
  $('#teamHud').hidden=false
  if(!rival){rival=wizard();scene.add(rival.root)}
  teamArt??=teamProps()
  begin()
  mage.outfit(scout);rival.outfit(!scout)
  const friend=cells[m.players[1-side].pos]
  rival.root.position.set(friend.x,.25,friend.z)
  $('#home').onclick=()=>box('離開合作？','離開後雙方都會退出房間。',[['繼續',()=>modal.close()],['退出房間',leave]])
  $('#help').onclick=teamGuide
  $('#role').textContent=scout?'藍袍・偵查':'紅袍・排雷'
  $('#role').style.color=scout?'#7be5ff':'#ff9d90'
  $('#dig').innerHTML='<span></span><kbd>'+(scout?'F':'E / 空白鍵')+'</kbd>'
 }
 for(const [i,p] of m.players.entries()){
  if(p.air)p.air.start=now-p.air.elapsed
  const prior=prev?.players[i].air
  if(fresh||m.resume||prior&&!p.air){
   const c=cells[p.pos],actor=i===side?mage:rival
   actor.root.position.set(c.x,c.open?.17:.34,c.z)
   actor.root.visible=true;actor.body.rotation.z=0
   if(!fresh&&prior?.to===null&&!p.air){
    const glowIn=halo(scene,0x79edff,1,c.x,.55,c.z)
    effect(glowIn,.65,q=>{glowIn.scale.set(1+q,3*(1-q),1);glowIn.material.opacity=1-q})
    sound(480,.48,.055,960)
   }
  }
 }
 const airborne=!!m.players[side].air
 if(fresh||m.resume||airborne||prev?.players[side].air){
  stopInput()
  current=cells[m.players[side].pos];glide=new Glide(game,current);charging=null;pending=false
 }
 if(m.ack===side)pending=false
 locked=!!m.wait||m.result!==null||airborne
 if(locked){charging=null;stopInput()}
 remaining=now+(m.result!==null?m.limit:m.wait)
 $('#leftMines').textContent='地雷 '+m.mines
 $('#ammo').textContent='手雷 '+m.ammo+' / '+supply(selected)
 cells.forEach((c,i)=>{
  const n=m.cells[i]
  if(c.value===n)return
  c.value=n;c.open=c.down=n>=0;c.cap.visible=!c.open
  if(c.num){board.remove(c.num);c.num=null}
  c.n=scout?Math.max(0,n):0
  if(c.n)number(c)
 })
 if(m.shot){
  shotEnd=now+m.shot.left
  if(!prev?.shot){if(!scout)casting=now;sound(340,.48,.06,990)}
 }
 if(m.action?.kind==='mark')sound(720,.25,.055,1140)
 if(m.hits?.length){
  const hit=m.hits[0]
  lastCleared=hit.cleared;impactAt=now;impactCell=cells[hit.i]
  burst(impactCell,true)
  for(const c of blastCells(game,impactCell)){
   const pulse=decal(rune,1.05,0xffaa39)
   pulse.position.set(c.x,.24,c.z)
   pulse.material.depthTest=false;pulse.renderOrder=10
   effect(pulse,.85,q=>{pulse.material.opacity=1-q*q;pulse.rotation.z=q*2})
   const flame=halo(scene,0xff6b19,1,c.x,.42,c.z)
   effect(flame,.55,q=>{flame.scale.set(.92,1+q*2,1);flame.position.y=.42+q*.65;flame.material.opacity=1-q})
  }
  if(hit.cleared)sound(780,.8,.09,1460)
 }
 if(m.result!==null){
  if(prev?.result==null){
   const id=round
   setTimeout(()=>{if(!closed&&id===round)resultBox()},950)
  }else resultBox()
 }
}
function animateFlight(actor,player,t){
 const air=player.air
 actor.root.visible=true;actor.body.rotation.z=0
 if(!air)return 0
 const from=cells[player.pos],age=Math.max(0,t-air.start)
 const u=Math.min(1,age/FLIGHT_MS),outside=air.to===null
 const fall=outside?T.MathUtils.clamp((age-FLIGHT_MS)/FALL_MS,0,1):0
 const dest=outside?air:cells[air.to]
 const settle=u**8
 const x=from.x+(air.x-from.x)*u+(dest.x-air.x)*settle
 const z=from.z+(air.z-from.z)*u+(dest.z-air.z)*settle
 const ground=T.MathUtils.lerp(from.open?.17:.34,dest.open?.17:.34,u)
 actor.root.position.set(x,ground+10*u*(1-u)-fall*(4+3*fall),z)
 actor.body.rotation.z=(air.x<from.x?1:-1)*Math.PI*2*(u+fall*.5)
 actor.root.visible=fall<1
 return age
}
function teamFrame(t,dt){
 const scout=view.scout===side,friend=cells[view.players[1-side].pos],r=rival.root
 const {orb,mark,arrow,spots}=teamArt
 const same=friend===current&&!view.players.some(p=>p.air)
 const step=Math.min(1,dt*5.3/(Math.hypot(friend.x-r.position.x,friend.z-r.position.z)||1))
 r.position.x+=(friend.x-r.position.x)*step;r.position.z+=(friend.z-r.position.z)*step
 r.position.y=(friend.open?.17:.34)+.04*Math.sin(t*.003)
 r.rotation.y=.22
 if(same){mage.root.position.x-=.23;r.position.x=friend.x+.23}
 const own=view.players[side],mate=view.players[1-side]
 const age=animateFlight(mage,own,t)
 animateFlight(rival,mate,t)
 shadow.visible=circle.visible=focus.visible=!own.air
 if(friend.num&&friend!==current)friend.num.position.set(friend.x+.34,.19,friend.z+.34)
 mark.visible=view.mark!==null
 if(mark.visible){
  const c=cells[view.mark]
  mark.position.set(c.x,.26+.05*Math.sin(t*.006),c.z)
 }
 orb.visible=!!view.shot
 if(view.shot){
  const a=cells[view.shot.from],b=cells[view.shot.to],q=T.MathUtils.clamp(1-(shotEnd-t)/750,0,1)
  orb.position.set(a.x+(b.x-a.x)*q,.28+.75*(1-q)+7*q*(1-q),a.z+(b.z-a.z)*q)
  orb.rotation.z=q*7
 }
 const active=charging!==null
 const {fraction,range}=power(active?Math.max(0,t-charging):0)
 const [dx,dz]=axes[facing],target=aim(game,current,facing,range)
 arrow.visible=!scout&&!view.shot&&!own.air
 arrow.position.set(current.x+dx*.55,.3,current.z+dz*.55)
 arrow.rotation.z=Math.atan2(-dx,-dz)
 const preview=active&&target?blastCells(game,target):[]
 spots.forEach((spot,i)=>{
  const c=preview[i]
  spot.visible=!!c
  if(c)spot.position.set(c.x,.21,c.z)
 })
 $('#power').hidden=!active
 if(active)$('#power i').style.left=fraction*100+'%'
 $('#dig').disabled=locked||paused||pending||(!scout&&!!view.shot)
 const label=scout?(current.i===view.mark?'取消標記':'標記'):active?'投出 '+range+' 格':'擲出'
 if($('#dig span').textContent!==label)$('#dig span').textContent=label
 let hint=scout?'在腳下放置十字準心，指引搭檔':'沿金色箭頭擲出　·　按兩次投擲'
 if(!scout&&view.shot)hint='手雷飛行中…'
 else if(active)hint=target?(preview.every(c=>c.open)?'範圍內都已開啟，仍會消耗手雷':'十字範圍　·　再按一次投出'):'落點越界，請轉向或降低力道'
 else if(t-impactAt<1650)hint=lastCleared?'成功拆除 '+lastCleared+' 顆地雷！':'未命中地雷'

 if(own.air)hint=own.air.to===null?'飛出棋盤，將在起點復活':'被擊飛 5 格，落地後可移動'
 else if(mate.air?.to===null)hint+='　·　搭檔將復活'
 if($('#hint').textContent!==hint)$('#hint').textContent=hint
 if(!paused&&!closed){
  const s=Math.max(0,Math.ceil((remaining-t)/1000))
  const gone=own.air?.to===null&&age>=FLIGHT_MS+FALL_MS
  const seconds=Math.max(1,Math.ceil((FLIGHT_MS+FALL_MS+RESPAWN_MS-age)/1000))
  showBanner(view.result!==null?'':gone?seconds+' 秒後復活':view.wait?(scout?'偵查':'排雷')+'　'+(s||'開始'):'')
  if($('#seconds'))$('#seconds').textContent=s+' 秒'
 }
 renderer.render(scene,cam)
}
let lastCleared=0
