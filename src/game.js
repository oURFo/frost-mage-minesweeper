import {Glide} from './glide.js'
import * as T from './three.module.min.js'
import {snow,paint,glow,halo,tile,wizard,orb,bomb} from './art.js'
import {Board,levels} from './rules.js'
const $=s=>document.querySelector(s), scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.1,100),renderer=new T.WebGLRenderer({alpha:true,antialias:true}),canvas=renderer.domElement
document.body.append(canvas)
scene.add(new T.HemisphereLight(0xfffaff,0x95baff,1.78))
let sun=new T.DirectionalLight(0xfff6e5,1.86);sun.position.set(-5,9,4);scene.add(sun)
let game,cells=[],selected=1
const mage=wizard(),fx=[],rand=Math.random,board=new T.Group()
scene.add(board)
const touch=matchMedia('(max-width:780px),(pointer:coarse)')
touch.onchange=()=>{resize();if(game)hud()}
function select(i){
 selected=i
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
$('#start').onclick=begin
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
 let dist=2.14*h/Math.max(55,bottom-top)/.516
 cam.position.set(0,.72+dist*.41,dist*.912);cam.lookAt(0,.72,0);cam.setViewOffset(w,h,0,(h-top-bottom)/2,w,h)
 return
 }
 let n=game.size,land=h<=560,side=land&&touch.matches
 let top=land?50:narrow?112:88,bottom=side?12:touch.matches?205:land?65:Math.max(130,h*.15)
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
 mage.root.visible=false;shake=1.55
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
$('#help').onclick=()=>!busy&&popup('雪地探索','使用 WASD 或四向搖桿，輕按一格，按住連續漂浮。移動不會觸雷。<br><br>按 E 探索，數字代表周圍八格的地雷數。按 F 放置或收回紅色光球。標記數相符時，再探索數字格可開啟其餘鄰格，標錯仍會引爆。<br><br>'+levels[selected].name+'難度，共 '+game.mines+' 顆地雷。打開全部 '+game.safe+' 格安全地塊即可獲勝。')
$('#home').onclick=()=>!busy&&popup('回到首頁？','目前的探索進度將會清除。',true)
$('#restart').onclick=()=>!busy&&popup('重新開始？','目前的探索進度將會清除。',true,!!game.end)
$('#audio').onclick=()=>{muted=!muted;$('#mute').setAttribute('visibility',muted?'visible':'hidden');sound(740)}
function hud(){
 $('#count').textContent=String(game.mines-game.flags).padStart(3,'0').replace('0-','-0');$('#label').textContent=current.flag?'取消':'標記'
 $('#hint').textContent=current.flag?'先取消標記才能探索':current.open?(current.n?'周圍有 '+current.n+' 顆地雷　·　標記數相符可再次探索':'這片雪地是安全的'):levels[selected].name+'　·　'+(touch.matches?'輕推一格，按住連續漂浮':'WASD 輕按一格，長按連續漂浮')
}
function mark(){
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
 if(current!==glide.cell){current=glide.cell;hud()}
}
function press(source,key){
 if(!game||modal.open||busy||game.end)return
 glide.press(source,key,performance.now())
 syncCell()
}
window.onkeydown=e=>{
 if(!game||modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(['w','a','s','d'].includes(k))press(k,k)
 if(k==='e')dig()
 if(k==='f')mark()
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
 const {x,z,dx,dz}=glide.sample(t)
 syncCell()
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
 shadow.position.set(x,ground+.012,z);circle.position.set(x,ground+.035,z);circle.rotation.z=t*.00046
 focus.position.set(x,p.y+.54,z);focus.intensity=1.1+.26*Math.sin(t*.004)+lift*2
 for(let b of cells){
 b.cap.material.emissive.setHex(b===a?0x007399:0)
 if(b.num)b.num.position.set(b.x+(b===a?-.31:0),.16+.04*Math.sin(t*.003+b.i),b.z+(b===a?.34:0))
 if(b.ball&&!game.end)b.ball.position.set(b.x+(b===a?-.37:0),.43+.06*Math.sin(t*.004),b.z+(b===a?.28:0))
 }
 }
 for(let i=fx.length-1;i>=0;i--){let f=fx[i],v=Math.max(0,(t-f.start)/1000/f.d);if(v>=1){scene.remove(f.o);if(f.dispose){f.o.material.dispose();if(f.o.isMesh)f.o.geometry.dispose()}fx.splice(i,1)}else f.step(v)}
 for(let i=0;i<flakes.length;i+=3){flakes[i]+=.12*dt*Math.sin(t*.001+i);flakes[i+1]-=dt*(.35+i%7*.11);if(flakes[i+1]<0)flakes[i+1]=11}
 sg.attributes.position.needsUpdate=true;shake=Math.max(0,shake-dt*1.35);cam.position.x=shake*(rand()-.5)*.39;renderer.render(scene,cam)
})
