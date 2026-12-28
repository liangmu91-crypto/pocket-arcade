'use strict'
const screenCanvas=document.querySelector('canvas'),c=screenCanvas.getContext('2d')
c.scale(3,3)
const {min,max,abs,sin,cos,PI}=Math,clamp=(n,a,b)=>min(b,max(a,n))
const gold='#ffcf86',light='#fff2d7',red='#ed4425',ink='#100e10',widths=[.38,.37,.35,.31,.25,.19,.13,.105]
const [bg,hero,fruit,moves,plate,juice,atlas,twin]=['bridge.jpg','duel.webp','stages.webp','moves.webp','plate.jpg','juice.jpg','iai.webp','twin.webp'].map(file=>{let img=new Image();img.src=file;return img})
let loaded=false
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function path(points,col,w=1,fill=false){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.lineWidth=w;c.strokeStyle=c.fillStyle=col;fill?c.fill():c.stroke()
}
function circle(x,y,r,col,stroke=false){
 c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=c.strokeStyle=col;c.lineWidth=.7;stroke?c.stroke():c.fill()
}
function shade(y,h,a,b){
 let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);box(0,y,300,h,g)
}
function label(s,x,y,size,color=light){
 c.save();c.fillStyle=color;c.shadowColor='#000';c.shadowBlur=7;c.shadowOffsetY=2
 c.font='bold '+size+'px "KaiTi","STKaiti","Microsoft YaHei",serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);c.restore()
}
function shadow(x,y,w,h){
 c.save();c.translate(x,y);c.scale(w,h)
 let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#060608f5');g.addColorStop(1,'#07050600')
 box(-1,-1,2,2,g);c.restore()
}
function sprite(img,n,X,Y,w){
 let cols=img===fruit?4:2,a=img.width/cols,b=img.height/2
 c.drawImage(img,a*(n%cols),b*Math.floor(n/cols),a,b,X-w/2,Y-w/2,w,w)
}
function sliceNoise(){
 if(!audio||muted)return
 let n=Math.floor(audio.sampleRate*.21),b=audio.createBuffer(1,n,audio.sampleRate),data=b.getChannelData(0)
 for(let i=0;i<n;i++)data[i]=(Math.random()-.5)*.5*sin(PI*i/n)**3
 let src=audio.createBufferSource(),f=audio.createBiquadFilter()
 src.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(5100,audio.currentTime);f.frequency.exponentialRampToValueAtTime(220,audio.currentTime+.2)
 src.connect(f).connect(audio.destination);src.start()
}
let mode='ready',x=150,y=342,hits=0,t=0,time=0,age=0,round=0,slashes=[],debris=[],swing=0,flash=0,end=0,dir=0,target=null,muted=false,audio,hold=null
const length=24
function sound(a,b,d,v=.045,type='triangle'){
if(muted||!audio)return
let o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
o.type=type;o.frequency.setValueAtTime(a,now);o.frequency.exponentialRampToValueAtTime(b,now+d)
g.gain.setValueAtTime(v,now);g.gain.exponentialRampToValueAtTime(.0001,now+d)
o.connect(g).connect(audio.destination);o.start();o.stop(now+d)}
let kind,delay,interval,chain=0,launchX,flight,fired,landed
const fromRight=()=>['斜斩','双刃','三连刃'].includes(kind)
// Local coordinates measured in full sprite widths. The edible outline excludes the stem.
const whole=[[-.38,-.09],[-.35,-.18],[-.27,-.26],[-.16,-.29],[0,-.265],[.14,-.29],[.25,-.27],[.33,-.2],[.38,-.09],[.365,.08],[.31,.23],[.23,.34],[.12,.395],[0,.4],[-.13,.395],[-.24,.33],[-.32,.21],[-.37,.06]]
let pulp=whole,remain=100,best=0,evaded=0,streak=0,peak=0,record=false,tilt=0
const levels=[
 {name:'普通',dual:13,first:1,cap:5,step:5.5,prep:1.07,flight:1.10,rest:1.18,hint:'左右躲闪  ·  最多五刃'},
 {name:'困难',dual:9,first:2,cap:6,step:4.65,prep:.86,flight:.94,rest:.84,hint:'冲过刀阵  ·  最多六刃'},
 {name:'极限',dual:4,first:3,cap:7,step:3.25,prep:.72,flight:.78,rest:.42,hint:'极限闪避  ·  最多七刃'}
]
let difficulty=1,level=levels[1],practice=false
const scoreKey=()=>difficulty?'appleBestV3_'+difficulty:'appleBestV2'
function selectLevel(i){
 difficulty=i;level=levels[i];best=0
 try{localStorage.appleLevel=i;best=Number(localStorage[scoreKey()])||0}catch{}
}
try{const v=localStorage.appleLevel;selectLevel(['0','1','2'].includes(v)?Number(v):1)}catch{}

const size=()=>76-time*.23
const approach=()=>time/length
const appleY=()=>422-108*approach()
const radius=()=>size()*.46
function area(poly){
 return abs(poly.reduce((v,[a,b],i)=>{let [u,w]=poly[(i+1)%poly.length];return v+a*w-b*u},0))/2
}
function trim(poly,dist){
 const out=[]
 poly.forEach((a,i)=>{
  let b=poly[(i+1)%poly.length],d=dist(a),e=dist(b)
  if(d>=0)out.push(a)
  if((d>=0)!=(e>=0))out.push(a.map((v,j)=>v+(b[j]-v)*d/(d-e)))
 })
 return out
}
function appleMotion(){
 const u=(time*2.23+.019*time*time)%1
 const mid=(max(...pulp.map(p=>p[0]))+min(...pulp.map(p=>p[0])))/2*size()
 return {u,mid,hop:4*u*(1-u)*(10+abs(tilt)*6),squash:max(0,1-min(u,1-u)*10),angle:tilt*.17+sin(u*PI*2)*.045}
}
function projectionOnBlade([a,b],s){
 const {hop,mid,squash,angle}=appleMotion()
 const A=(size()*a-mid)*(1+squash*.07),B=size()*b*(1-squash*.09)
 const dx=x+mid+A*cos(angle)-B*sin(angle)
 const dy=A*sin(angle)+B*cos(angle)-hop+max(...pulp.map(p=>p[1]))*size()*squash*.09
 return dx-s.k*dy-s.at
}
function carve(s){
 const dist=p=>projectionOnBlade(p,s)
 const points=pulp.map(dist)
 if(min(...points)>=7||max(...points)<=-7)return false
 // Outer spray grazes the skin. A central hit removes a wider channel.
 const mid=clamp(0,min(...points)+.6,max(...points)-.6)
 const depth=min(-min(...points),max(...points))
 const power=hits===0?6:[8.5,11.5,10][difficulty]
 const kerf=1.6+(power-1.6)*clamp((depth+7)/(difficulty===1?7.5:10),0,1)
 const left=trim(pulp,p=>mid-dist(p)-kerf),right=trim(pulp,p=>dist(p)-mid-kerf)
 const side=area(left)>area(right)?1:-1
 const piece=trim(pulp,p=>side*(dist(p)-mid))
 pulp=side===1?left:right
 debris.push({x,y,u:side*125,v:-118,life:2.5,piece,side,w:size()})
 remain=area(pulp)/area(whole)*100
 if(remain<.05){pulp=[];remain=0}
 return true
}
function appleShape(poly,X,Y,w){
 c.save();c.translate(X,Y);c.scale(w,w)
 if(poly!==whole){
  c.beginPath()
  for(let p of poly)c.lineTo(...p)
  c.closePath();c.clip()
 }
 sprite(fruit,0,0,0,1)
 if(poly!==whole)poly.forEach((p,i)=>{
  let q=poly[(i+1)%poly.length]
  if(whole.some((v,j)=>{let u=whole[(j+1)%whole.length];return [p,q].every(([a,b])=>abs((a-v[0])*(u[1]-v[1])-(b-v[1])*(u[0]-v[0]))<.00001)}))return
  const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1
  const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2
  const g=c.createLinearGradient(...p,...q)
  g.addColorStop(0,'#bf6b30');g.addColorStop(.36,'#fff1bc');g.addColorStop(.78,'#ffd887');g.addColorStop(1,'#aa4c21')
  c.beginPath();c.moveTo(...p);c.lineTo(...q)
  c.quadraticCurveTo(mx-dy/len*.14,my+dx/len*.14,...p);c.fillStyle=g;c.fill()
  path([...p,...q],'#fff0bd',.014)
 })
 c.restore()
}
let anchor=0,runStart=0,historyList=[],trace=[],saved=false,impact=0,near=0,loss=0,scars=[],lastSide=0,habit=0,origin=150
try{historyList=JSON.parse(localStorage.appleRunsV3||'[]')}catch{}
function saveRun(){
 if(saved||practice)return
 saved=true
 historyList.unshift({difficulty,won:mode==='won',fruit:remain.toFixed(1),dist:Math.round(time*12.5),hits,peak,trace})
 historyList=historyList.filter((r,i)=>historyList.slice(0,i).filter(h=>(h.difficulty??0)===(r.difficulty??0)).length<10)
 try{localStorage.appleRunsV3=JSON.stringify(historyList)}catch{}
}
function home(){
 release();mode='ready';time=hits=flash=swing=end=tilt=near=impact=0
 x=150;y=342;pulp=whole;remain=100;slashes=[];debris=[];scars=[];fired=false
}
let passing=[],dual=false
function wave(){
 if(round&&landed&&age-delay<.16){
  passing=slashes.map(s=>({...s,when:t-age+delay,beat:round}))
 }else passing=[]
 origin=x;dual=time>=level.dual
 age=0;round++
 const center=x+size()*(min(...pulp.map(v=>v[0]))+max(...pulp.map(v=>v[0])))/2
 const p=time/length,aim=clamp(center+Math.random()*22-11+(habit>=2?lastSide*23:0),8,292)
 const tier=min(level.cap,level.first+Math.floor(time/level.step))
 const sign=Math.random()<.5?1:-1
 // Short flurries with a breath after the accented final strike.
 const beat=(round-1)%4
 const prep=max(.145,(.30-.115*p)*[1,.84,.96,.82][beat]*level.prep)
 flight=max(.348,(.60-.185*p-(beat===3?.022:0))*level.flight)
 delay=prep+flight
 interval=delay+max(.035,([.105,.067,.085,.19][beat]-.03*p)*level.rest)
 fired=landed=false
 const base=[0,.36,-.34,.22,-.19][Math.floor(Math.random()*5)]
 const cut=(at,k)=>({at,k})
 kind=tier===1?(base?'斜斩':'直斩'):tier===2?(round%2?'交叉斩':'双刃'):['三连刃','四方斩','骤雨斩','六刃封路','七刃追击'][tier-3]
 if(tier===1)slashes=[cut(aim,base)]
 else if(difficulty&&tier>=3){
  // Cover the most likely dodge but leave a corridor within one lateral step.
  const turn=habit>=2?-lastSide:sign
  const d=x<87?1:x>213?-1:turn
  const shift=d*(difficulty===2?49+Math.random()*12:53+Math.random()*10)
  const gap=clamp(center+shift,26,274)
  const margin=difficulty===2?49:56
  const lanes=[]
  for(let j=0;j<9;j++)for(const side of [-d,d]){
   const at=gap+side*(margin+j*(difficulty===2?26:31))
   if(at>=3&&at<=297)lanes.push(at)
  }
  slashes=lanes.slice(0,tier).map((at,i)=>cut(at,(i%2?sign:-sign)*(.11+Math.random()*.18)))
  slashes[0].at=clamp(center,3,297)
 }else if(tier===2)slashes=round%2?[cut(aim-12,.48),cut(aim+12,-.48)]:[cut(aim,base),cut(aim+(aim<150?1:-1)*100,-base)]
 else {
  // Choose a reachable opening first. Lock all blade positions at wind-up.
  const d=x<105?1:x>195?-1:sign
  const gap=clamp(center+d*(52+Math.random()*11),32,268)
  const slots=[gap-56,gap+56,gap-98,gap+98,gap-136,gap+136,gap-176,gap+176,gap-215,gap+215].filter(v=>v>=5&&v<=295)
  slashes=slots.slice(0,tier).map((v,i)=>cut(v,(i%2?-1:1)*(.12+Math.random()*.21)*sign))
  // Ensure the closest edge of the fruit is still being challenged.
  if(slashes.every(s=>abs(s.at-center)>12)){
   const nearest=slashes.reduce((a,b)=>abs(a.at-center)<abs(b.at-center)?a:b)
   nearest.at=center
  }
 }
 sound(430+round%3*35,710,.11,.018)
}

function start(offset=0,training=false){practice=training;for(const chain of locks)for(const p of chain)p.a=p.v=0;
runStart=offset;trace=[];saved=false;impact=near=habit=lastSide=0;scars=[]

pulp=whole;remain=100;evaded=streak=peak=tilt=0;record=false;release();kind=null;chain=0;x=150;hits=time=round=end=flash=swing=0;debris=[];mode='play';time=offset;y=appleY();wave()}
function burst(X,Y,col){
for(let i=0;i<22;i++)debris.push({x:X,y:Y,u:Math.random()*240-120,v:-Math.random()*200,life:.55,col:i%2?col:light})}
function strike(){
landed=true
sound(1720,660,.135,.025,'sine');sound(95,39,.10,.08,'triangle')

let hit=false
const before=remain
const side=Math.sign(x-origin)
habit=side&&side===lastSide?habit+1:1;lastSide=side
let clearance=Infinity
for(const s of slashes){
 const projection=pulp.map(p=>projectionOnBlade(p,s))
 clearance=min(clearance,max(min(...projection),-max(...projection))-7)
 scars.push({at:s.at,k:s.k,y,t})
}
scars=scars.slice(-10)
for(const s of slashes)if(pulp.length&&carve(s))hit=true
if(hit){
 loss=before-remain;impact=.055;hits++;streak=0;flash=.28;burst(x,y,red);sound(220,35,.35,.13,'square')
 if(!pulp.length){mode='lost';end=0}
}else{
 evaded++;peak=max(peak,++streak)
 if(clearance<7){near=.48;sound(1550,2300,.18,.03,'sine')}
}
trace.push({time,remain,kind,hit})
if(mode==='lost')saveRun()
}
function update(dt){
if(mode==='pause'||mode==='dojo')return
if(impact>0){impact=max(0,impact-dt);return}near=max(0,near-dt);t+=dt;for(let left=dt;left>0;left-=1/120)sway(min(left,1/120));if(mode==='won'){end+=dt;return}
swing=max(0,swing-dt);flash=max(0,flash-dt)
for(let a of debris){
 a.life-=dt
 if(a.piece&&a.y>y+28&&a.v>0){
  if(!a.bounced){a.bounced=true;a.v*=-.26;a.u*=.42}
  else {a.grounded=true;a.v=46;a.u*=.9}
 }
 a.x+=a.u*dt;a.y+=a.v*dt;if(!a.grounded)a.v+=490*dt
}
debris=debris.filter(a=>a.life>0)
if(mode==='finish'||mode==='lost'){
end+=dt
if(mode==='finish'){
const tip=pulp===whole?[0,-.29]:pulp.reduce((a,b)=>a[1]<b[1]?a:b),chin=166-size()*tip[0],top=143-size()*tip[1];tilt=0;const rise=clamp((end-.24)/.32,0,1)
 x=launchX+(chin-launchX)*min(1,end/.29)
 y=appleY()-(appleY()-top)*rise**2
 if(end>=.56&&end-dt<.56){
  burst(166,143,gold);sound(200,31,.35,.32,'triangle');sliceNoise()
 }
 if(end>.74){
  const u=min(1,(end-.74)/.91)
  y=top-103*u+(408-top)*u*u;x=chin+(150-chin)*u
 }
 if(end>2.15){mode='won';end=0;saveRun();record=!practice&&remain>best;if(!practice)best=max(best,remain);try{localStorage[scoreKey()]=best}catch{}}}
return}
if(mode!=='play')return
time=min(length,time+dt);age+=dt
const prevX=x;x=clamp(x+(target===null?dir*dt*345:clamp(target-x,-dt*650,dt*650)),30,270)
tilt+=(clamp((x-prevX)/max(.001,dt)/230,-1,1)-tilt)*min(1,dt*13);y=appleY()
if(time>=length){launchX=x;release();mode='finish';slashes=[];end=0;return}
if(!fired&&age>=delay-flight){
 fired=true;swing=delay-age+.17
 if(dual)sound(2450,870,.16,.053,'sine');sliceNoise();sound(1450,135,.145,.054,'triangle');sound(165,46,.13,.11,'sine')
}
if(!landed&&age>=delay)strike()
if(age>=delay+.18)slashes=[]
if(age>=interval&&time<length-.63)wave()
}


// Secondary motion is integrated independently of the nine drawn poses.
// Each link follows its neighbour, with a delayed response to the draw and braking.
const locks=Array.from({length:3},()=>Array.from({length:12},()=>({a:0,v:0})))
function sway(dt){
 const elapsed=mode==='play'?age-delay+flight:5
 for(let n=0;n<3;n++){
  const chain=locks[n],hair=n===0
  for(let i=0;i<chain.length;i++){
   const q=chain[i],lag=elapsed-i*.012
   const impulse=lag<0?0:Math.exp(-lag*6)*sin(17*lag)*(hair?-.97:1.27)
   const breeze=.19*sin(4*t+n*2-i*.38)+.09*sin(t*7-i*.22)
   const goal=breeze+impulse+(i?chain[i-1].a*.42:0)
   q.v+=((goal-q.a)*(hair?380:238)-q.v*(hair?21:16))*dt
   q.a+=dt*q.v
  }
 }
}
function silk(hx,hy,w,cx,waist){
 c.save();c.lineCap='round'
 for(let n=0;n<3;n++){
  let hair=n===0,px=hair?hx:cx+w*.09,py=hair?hy:waist,edge=[],back=[],line=[]
  for(let j=0;j<12;j++){
   const f=j/11,a=locks[n][j].a+(hair?.38:.49)+.18*sin(7*f+3*t+n)
   const width=w*(hair?.037:.035)*(1-f*.87)
   const dx=hair?-1:1
   edge.push(px,py-width);back.unshift(px,py+width);line.push(px,py)
   px+=dx*w*[.026,.031,.025][n]*cos(a)
   py+=w*.024*sin(a)+w*(n===2?.013:0)
  }
  const g=c.createLinearGradient(line[0],line[1],px,py)
  g.addColorStop(0,hair?'#180f0a':'#36200c');g.addColorStop(.65,hair?'#362013':'#9b6022');g.addColorStop(1,hair?'#703819':'#d78c36')
  path(edge.concat(back),g,1,true)
  path(edge,hair?'#f7994688':'#ffc76aab',.58)
  path(line,'#140c0a80',.82)
  if(hair)for(let j=0;j<14;j++){
   c.beginPath();c.moveTo(hx,hy)
   c.bezierCurveTo(hx-14,hy-13+j,hx-26,py-12+j*1.22,px-j*.94,py+sin(j*5+t*5)*7+j*.48)
   c.strokeStyle=j%4?'#20120de0':'#ce834c62';c.lineWidth=.33+j%3*.23;c.stroke()
  }
 }
 // Layered coat tails lag behind the belt rather than the blade.
 for(let i=0;i<3;i++){
  const drift=locks[1][6+i*2].a, flap=locks[2][9-i].a
  const a=cx-w*.045,b=waist+i*3
  const ex=a-w*(.31-i*.024+flap*.045),ey=b+w*(.16+i*.052+drift*.09)
  const cloth=c.createLinearGradient(a,b,ex,ey)
  cloth.addColorStop(0,'#0f0e0e');cloth.addColorStop(.69,'#211c1b');cloth.addColorStop(1,'#62402a')
  c.beginPath();c.moveTo(a,b)
  c.bezierCurveTo(a-w*.14,b+flap*12,ex+w*.13,ey-5,ex,ey)
  c.quadraticCurveTo(ex+18,ey+8,a-7,b+w*.22)
  c.fillStyle=cloth;c.fill();c.lineWidth=.42;c.strokeStyle='#dc9a5f8c';c.stroke()
 }
 c.restore()
}
function samurai(){
 const down=mode==='won'||mode==='finish'&&end>1.24
 if(mode==='finish'&&!down){
   shadow(150,263,108,22)
   if(end<.74)sprite(moves,3,150,145,256)
   else sprite(moves,2,169,155-38*sin((end-.74)*PI/.50),220)
   return
 }
 if(down){shadow(149,251,109,22);sprite(hero,3,149,147,232);return}
 const ready=mode==='ready'
 const two=ready||dual
 const sheet=two?twin:atlas
 const contact=delay-flight,u=age-contact
 const frame=ready?0:drawFrame(age,contact,two)
 const thrust=ready?0:Math.exp(-Math.abs(u-.04)*12)
 const w=ready?220:153+98*approach()+thrust*5
 const floor=ready?283:240+69*approach()
 const X=150+(x-150)*.026
 const cell=sheet.width/4
 const bottom=two?[310,312,310,312,311,311,310,311,310,310,311,311,310,310,310,310]:
 [313,312,312,312,312,312,311,311,312,311,312,312,313,313,312,313]
 const top=floor-w*bottom[frame]/313.5+sin(4*t)*.53
 const left=X-w/2
 function pose(){
  c.drawImage(sheet,frame%4*cell+.5,Math.floor(frame/4)*cell+.5,cell-1,cell-1,left,top,w,w)
 }
 shadow(X,floor-5,w*.49,12)
 for(const d of [-1,1])shadow(X+d*w*.34,floor-1,w*.102,4)
 const hairY=two?[.065,.097,.115,.138,.14,.136,.126,.132,.124,.126,.119,.119,.118,.113,.118,.12]:
 [.064,.065,.119,.165,.148,.148,.145,.144,.145,.132,.128,.126,.12,.112,.099,.084]
 silk(X+(two?-.022:.008)*w,top+hairY[frame]*w,w,X,top+w*.58)
 c.save();c.translate(0,2*floor);c.scale(1,-1);c.globalAlpha=.15;pose();c.restore()
 pose()
 if(ready)return
 // Metal flashes at the guard, then crosses the screen during the actual draw.
 const belt=top+w*.59
 if(u>-.095&&u<.094){
  for(const d of two?[-1,1]:[-1]){
   const h=X-d*w*.125
   const f=clamp((u+.095)/.095,0,1)
   const L=sin(f*PI)*14
   if(L>0){
    path([h-L,belt,h+L,belt],light,1)
    path([h,belt-L*.6,h,belt+L*.6],light,.7)
   }
   const q=clamp((u+.052)/.146,0,1)
   if(q>0&&q<1){
    const edge=h+d*w*.80*q, delta=edge-h
    blade([h,belt, h+delta*.32,belt+5*q, h+delta*.70,belt-4*q,edge,belt+q*(-18+(two?d*32:0))],sin(q*PI))
   }
  }
 }
}
// Times are relative to blade release. Short exposures concentrate detail in the cut.
function drawFrame(age,contact,two){
 const times=two?[0,contact*.33,contact*.61,contact-.048,contact-.025,contact,contact+.019,contact+.038,contact+.058,contact+.093,contact+.131,contact+.17,contact+.214,contact+.265,contact+.314,contact+.369]:
 [0,contact*.22,contact*.44,contact*.62,contact-.059,contact-.039,contact-.02,contact,contact+.018,contact+.037,contact+.059,contact+.085,contact+.122,contact+.17,contact+.228,contact+.289]
 const phase=age<=contact?age:contact+(age-contact)*max(1,.405/(interval-contact))
 for(let i=15;i>0;i--)if(phase>=times[i])return i
 return 0
}
function blade(points,alpha){
 c.save();c.globalAlpha=alpha;c.globalCompositeOperation='lighter'
 c.beginPath();c.moveTo(points[0],points[1]);c.bezierCurveTo(...points.slice(2))
 for(let [w,col] of [[13,'#478bff22'],[5,'#65c8ff66'],[1.7,'#fff']]){
 c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 c.restore()
}
// Render only the moving front. Screen-space angle matches clipping at impact.
function swordWind(at,k,elapsed=age-delay,beat=round){
 const p=1+elapsed/flight
 if(p<0||elapsed>.16)return
 const z=clamp(p,0,1),depth=.36*z+.64*z*z
 const launch=178+13*approach()
 const Y=launch+(y-launch)*depth+max(0,elapsed)*1570
 const X=at+((dual?(at<150?97:203):128)-at)*(1-z)**5+k*(Y-y)*depth**4
 const height=min(Y-31,94+186*depth**1.42+max(0,elapsed)*620)
 const foot=29,tip=foot-height
 const bright=.68+.32*z
 const cool=beat%4!==0
 const hue=cool?'#80dbff':'#ffad63'
 c.save();c.translate(X,Y);c.transform(1,0,k,1,0,0)
 c.globalAlpha=bright*clamp(1-elapsed/.155,0,1)
 c.globalCompositeOperation='lighter'
 const direction=k<0?-1:1
 function edge(r,col){
  c.beginPath();c.moveTo(-height*.066*direction,tip)
  c.bezierCurveTo(2*direction+r,tip*.54,r,0,0,foot)
  c.bezierCurveTo(-r,0,2*direction-r,tip*.54,-height*.066*direction,tip)
  c.fillStyle=col;c.fill()
 }
 // A short turbulent wake on the receding side only, never ahead of the cut.
 const side=X>150?-1:1
 const mist=(dual?8:13)*min(1,z*4)
 const vapor=c.createLinearGradient(0,tip,0,foot)
 vapor.addColorStop(0,hue+'00');vapor.addColorStop(.36,hue+'25')
 vapor.addColorStop(.86,hue+'50');vapor.addColorStop(1,hue+'00')
 for(let i=0;i<3;i++){
  const f=t*16+at+i*2.1
  const w=side*mist*(.62+.2*i+.16*sin(f))
  const base=foot-height*(.045+i*.17)
  const drift=height*(.29+.045*cos(f))
  c.beginPath();c.moveTo(0,base)
  c.bezierCurveTo(w*.13,base-drift*.39,w*1.32,base-drift*.67,w,base-drift)
  c.quadraticCurveTo(w*.24,base-drift*.61,0,base-drift*.43)
  c.closePath();c.fillStyle=vapor;c.fill()
 }
 edge(13,hue+'13');edge(5,hue+'43');edge(2.15,hue+'ac');edge(.84+.65*z,'#fffef6')
 // Ground contact: light scatters along the wet boards, below the razor edge.
 const glow=c.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,'#fffdf2');glow.addColorStop(.19,hue+'a0');glow.addColorStop(1,hue+'00')
 function glint(y,w,h){
  c.save();c.translate(0,y);c.scale(w,h);box(-1,-1,2,2,glow);c.restore()
 }
 glint(foot,16,5);glint(foot,2.3,22);glint(foot+7,4,23)
 for(let i=0;i<13;i++){
  let f=(i*.618+age*7)%1,side=sin(37*i+at)
  let x0=side*f*22,y0=foot-52*f*(1-f)*(i%4+.55)*.35
  path([x0,y0,x0+side*2.4,y0+3*f-1.5],i%3?'#ffebbece':'#bdeaffab',.48)
 }
 c.restore()
}
function attack(){

 if(mode==='finish'&&end>.36&&end<.74){
  blade([166,278,163,233,166,220,166,y],.8)
  if(end>=.56)circle(166,143,8+240*(end-.56),gold,true)
 }
 if(fired&&slashes.length&&mode!=='lost'){
  for(const s of slashes)swordWind(s.at,s.k)
 }
}
function player(){
 if(pulp.length){
 let w=mode==='ready'?87:size()
 const jump=mode==='finish'&&end<1.65
 const moving=mode==='play'||mode==='pause'
 const {u,hop:height}=appleMotion()
 const hop=moving?height:0
 const squash=moving?max(0,1-min(u,1-u)*10):0
 const base=max(...pulp.map(p=>p[1]))*w
 const foot=y+base
 const mid=(max(...pulp.map(p=>p[0]))+min(...pulp.map(p=>p[0])))/2*w
 if(!jump){
  shadow(x+mid,foot,w*(.14+.38*remain/100)*(1-hop*.017),w*.1)
  c.save();c.globalAlpha=.23;c.translate(0,2*foot);c.scale(1,-1)
  appleShape(pulp,x,y-hop,w);c.restore()
  if(moving&&u<.35){
   c.beginPath();c.ellipse(x+mid,foot,6+u*92,1+u*18,0,0,PI*2)
   c.lineWidth=.7;c.strokeStyle='rgba(255,238,211,'+(.42-u)+')';c.stroke()
  }
 }
 c.save();c.translate(x+mid,y-hop+base*squash*.09)
 c.rotate(jump?max(0,end-.74)*PI*2/.91:tilt*.17+sin(u*PI*2)*.045)
 c.scale(1+squash*.07,1-squash*.09)
 appleShape(pulp,-mid,0,w);c.restore()
 }
 for(let a of debris){
 c.save();c.translate(a.x,a.y);c.globalAlpha=min(a.life*4,1)
 if(a.piece){if(a.grounded){shadow(0,4,21,4);c.scale(1,.3)}c.rotate(a.side*min(.7,2.5-a.life)*6);appleShape(a.piece,0,0,a.w)}
 else circle(0,0,a.life*2,a.col)
 c.restore()}
}
function button(title,Y){
 const g=c.createLinearGradient(74,0,226,0)
 ;['#7c1505b0','#ba3215','#961a09','#7c1505b0'].forEach((v,i)=>g.addColorStop(i/3,v))
 path([70,Y-14,157,Y-19,230,Y-16,224,Y-10,232,Y+14,123,Y+18,67,Y+15,76,Y+9],g,1,true)
 path([80,Y-15,157,Y-18,228,Y-16],gold,.6)
 path([69,Y+15,119,Y+17,220,Y+14],gold,.6)
 label(title,150,Y,17)
}
function hud(){
 if(mode==='finish')return
 if(mode==='won'||mode==='lost')return
 shade(430,110,'#08070500','#07070af2')
 if(mode==='ready'){
 c.save()
 if(window.ArcadeI18n&&window.ArcadeI18n.isEn()){
  c.translate(18,34);c.rotate(-.04)
  c.save();c.font='bold 29px "Plus Jakarta Sans","Segoe UI",sans-serif';c.textAlign='left';c.textBaseline='top'
  c.fillStyle=light;c.shadowColor='#000';c.shadowBlur=8;c.shadowOffsetY=2
  c.fillText('MAD',0,0);c.fillText('APPLE',0,32)
  box(0,68,42,16,'#a01e0d');c.shadowBlur=0;c.font='bold 10px "Plus Jakarta Sans",sans-serif';c.fillStyle=light;c.textAlign='center';c.textBaseline='middle';c.fillText('RUN',21,76)
  c.restore()
 }else{
  c.translate(38,42);c.rotate(-.055)
  Array.from('疯狂的苹果').forEach((ch,i)=>label(ch,0,i*32,30))
  box(15,128,15,27,'#a01e0d');label('突',22.5,135,10);label('围',22.5,147,10)
 }
 c.restore()
 shade(351,112,'#07070700','#080707f2')
 box(0,463,300,77,'#080707ea')
 levels.forEach((l,i)=>{
  const X=62+88*i,active=i===difficulty
  const edge=active?'#ffcd83':'#ba997190'
  const outline=[X-40,394,X+40,394,X+40,422,X-40,422,X-40,394]
  path(outline,active?'#932911':'#130e0cde',1,true);path(outline,edge,active?1:.55)
  label(l.name,X,408,active?15:13,active?'#fff3ca':'#e2d7c7')
  if(active)path([X-4,422,X+4,422,X,426],gold,1,true)
 })
 label(level.hint,150,443,11,gold)
 button('苹果快跑',478)
 label('战绩与练习',150,519,11,gold)
 }else{
 shade(0,84,'#080a10f5','#06090b00')
 label(remain.toFixed(1)+'%',52,21,22,flash?red:light)
 label('还剩 '+Math.ceil((length-time)*12.5)+' 厘米',165,23,13)
 const filled=270*time/length
 box(13,41,274,9,'#090702ce');box(15,43,270,5,'#e4d2ab70')
 const bar=c.createLinearGradient(15,0,285,0)
 bar.addColorStop(0,'#ff8735');bar.addColorStop(.8,'#ffdb88');bar.addColorStop(1,'#fffdeb')
 box(15,43,filled,5,bar)
 for(let j=0;j<=6;j++)box(15+j*45,41,1,9,light)
 circle(15+filled,45.5,4,light)
 if(mode==='play'){
  if(near>0)label('擦身而过',clamp(x,40,260),y-50+near*18,13,gold)
  if(flash>0)label('−'+loss.toFixed(1)+'%',clamp(x,36,264),y-53+flash*28,14,'#ffb884')
  label(level.name,263,63,11,gold)
  if(streak>=2)label(streak+' 连闪',42,62,10,gold)
  if(dual&&time<level.dual+1.2)label('双刀出鞘',150,480,16,gold);else if(time-runStart<2.3)label('左右滑动躲避',150,483,12,gold);else if(age<.66&&slashes.length>1)label((practice?'练习  ·  ':'')+kind,150,483,13,gold)
  let pos=50+x*2/3
  path([60,506,240,506],'#fff1cc66',.7)
  path([pos-6,506,pos,503,pos+6,506,pos,509],gold,1,true)
 }
 if(mode==='play'||mode==='pause'){
 circle(277,22,13,'#100b0bcc');circle(277,22,13,'#ffe1a8aa',true)
 for(let X of [273,279])box(X,17,2.5,10,light)}
 }
 let X=mode==='ready'?278:244
 circle(X,22,13,'#100b0bcc');circle(X,22,13,'#ffe1a8aa',true)
 path([X-7,20,X-4,20,X,16,X,28,X-4,24,X-7,24],light,1,true)
 if(muted){for(let d of [-1,1])path([X+3,22-d*2,X+7,22+d*2],light,1)}
 else for(let r of [4,7]){c.beginPath();c.arc(X,22,r,-.76,.76);c.strokeStyle=light;c.lineWidth=1;c.stroke()}
 if(mode==='pause'){
 shade(245,150,'#07060900','#070609ed');box(0,395,300,145,'#070609ed')
 label('已暂停',150,363,25,gold)
 label('距离武士还有 '+Math.ceil((length-time)*12.5)+' 厘米',150,399,12)
 button('继续挑战',457)}
}
function result(){
 const win=mode==='won',u=clamp((end-(win?0:.5))/.42,0,1)
 if(!u)return
 c.save();c.globalAlpha=u
 c.drawImage(win?plate:juice,0,0,300,540)
 shade(0,164,'#07080bed','#100b0900')
 shade(315,78,'#09070800','#090708dd')
 box(0,393,300,147,'#090708dd')
 if(win){
  const w=147,base=max(...pulp.map(p=>p[1]))*w
  const X=150-w*(max(...pulp.map(p=>p[0]))+min(...pulp.map(p=>p[0])))/2
  shadow(150,308,35+remain*.45,13)
  c.save();c.globalAlpha=.13*u;c.beginPath();c.ellipse(150,308,81,34,0,0,PI);c.clip()
  c.translate(0,616);c.scale(1,-1);appleShape(pulp,X,308-base,w);c.restore()
  appleShape(pulp,X,308-base-14*(1-u),w)
 }
 label(win?(hits===0?'毫发无伤':remain<15?'一瓣逆袭':'刀下反击'):'鲜榨苹果汁',150,54,26)
 label(win?'保住了 '+remain.toFixed(1)+'% 的果肉':'再前进 '+Math.ceil((length-time)*12.5)+' 厘米就能反击',150,91,14,gold)
 label(level.name+'难度',150,350,12,gold)
 for(const d of [-1,1]){
  path([150+d*38,350,150+d*84,350],'#e9c48899',.65)
  path([150+d*44,373,150+d*44,402],'#e9c48866',.7)
 }
 const stats=[['闪避',evaded],['挨刀',hits],['最高连闪',peak]]
 stats.forEach(([name,value],i)=>{
  const X=62+88*i
  label(String(value),X,380,19)
  label(name,X,399,11,gold)
 })
 label(practice?'练习局 · 不计入战绩':record?'刷新最佳纪录  '+best.toFixed(1)+'%':best?'最佳剩余  '+best.toFixed(1)+'%':'躲开刀锋，保住最后一瓣',150,425,11,light)
 button('再来一局',462)
 label('返回庭院',85,509,11);label('战绩与练习',215,509,11,gold)
 c.restore()
}
function dojo(){
 box(0,0,300,540,'#08090bec')
 label('战绩与练习',150,44,23)
 label('选一段刀法练习  ·  不计成绩',150,80,11,gold)
 ;['起手','半程','决胜'].forEach((name,i)=>{
  const X=60+90*i
  box(X-39,103,78,47,'#642612cb')
  path([X-39,103,X+39,103,X+39,150,X-39,150,X-39,103],gold,.6)
  label(name,X,118,13);label('剩 '+[300,150,50][i]+' 厘米',X,138,9,gold)
 })
 const recent=historyList.filter(r=>(r.difficulty??0)===difficulty)
 label(level.name+'  ·  近十局记录',150,183,12,gold)
 if(!recent.length)label('完成一局后可查看刀伤记录',150,289,12)
 recent.forEach((r,i)=>{
  let Y=210+i*24
  label(r.won?r.fruit+'%':r.dist+' cm',44,Y,11,r.won?gold:light)
  path([81,Y,215,Y],'#fff4',.7)
  for(const a of r.trace){
   let X=81+134*a.time/length
   if(a.hit)box(X-1,Y-5,2,10,'#ff6343')
   else circle(X,Y,1.4,gold)
  }
  label(r.hits+' 刀',255,Y,10)
 })
 label('金点为闪避，红线为受击',150,456,10,gold)
 button('返回庭院',499)
}
function courtyard(){
 const p=approach(),z=mode==='ready'?1.19:1.15/(1-.54*p)
 c.save();c.translate(150+(150-x)*.052,181-18*p);c.scale(z,z)
 c.drawImage(bg,-150,-220,300,540)
 c.restore()
 // Broken ripples on the wet deck and reflected blade light.
 for(let i=0;i<76;i++){
  let u=(i*.618+t*.91)%1,X=(i*197.27)%300,Y=279+(i*127.3+time*24)%266
  c.strokeStyle='rgba(242,221,185,'+(.38*(1-u))+')';c.lineWidth=.46
  c.beginPath();c.ellipse(X,Y,1+u*8,.32+u*1.58,0,.1,5.6);c.stroke()
 }
 }
function draw(){
 c.save()
 if(mode==='play'&&fired&&age<delay-flight+.105){
  const recoil=sin(PI*clamp((age-delay+flight)/.105,0,1))
  c.translate(0,1.55*recoil)
 }
 if(flash>.16)c.translate(sin(t*144)*2,cos(t*133)*2)
 courtyard()
 if(mode==='play'||mode==='pause'){
  const intensity=clamp(1-abs(age-delay)/.24,0,1)
  const vignette=c.createRadialGradient(150,325,56,150,325,284)
  vignette.addColorStop(0,'#06102100')
  vignette.addColorStop(1,'rgba(4,8,17,'+(.20+.19*time/length+.16*intensity)+')')
  box(0,0,300,540,vignette)
 }
 if(mode==='dojo'){c.restore();dojo();return}
 samurai()
 for(let i=0;i<99;i++){
 let X=(i*71-t*32%320+320)%320,Y=(i*113+t*(280+i%7*36))%555
 path([X,Y,X-1,Y+9],'#ebf5ff55',.39)}
 if(landed&&slashes.length){player();attack()}else{attack();player()}
 if(mode==='play'||mode==='pause'){
  for(const s of passing)if(t-s.when<.16)swordWind(s.at,s.k,t-s.when,s.beat)
 }
 for(let i=0;i<7;i++){
  let u=(t*.105+i*.386)%1
  c.save();c.translate((i*67+u*125+sin(t+i)*12)%337-15,u*548)
  c.rotate(t*1.7+i);c.scale(.55+u,.45+.4*cos(t*3+i))
  path([-6,-2,-3,-2,-5,-6,-1,-4,0,-9,2,-4,6,-6,4,-2,8,-2,3,1,5,3,0,2,-5,3,-3,1],i%2?'#b5320ddd':'#ed6b1ecc',1,true)
  path([0,5,0,-5],'#ffb23399',.5);c.restore()
 }
 if(flash>.21)box(0,0,300,540,'#fe32172b')
 if(mode==='finish'&&abs(end-.58)<.025)box(0,0,300,540,'#fff2cc99')
 c.restore();hud();if(mode==='won'||mode==='lost')result()
}

function unlock(){
if(!audio&&window.AudioContext)audio=new AudioContext()
audio?.resume()}
function release(){dir=0;target=hold=null}
function pause(){release();if(mode==='play')mode='pause';else if(mode==='pause')mode='play'}
function go(){if(mode==='pause')pause();else if(['won','ready'].includes(mode)||mode==='lost'&&end>.55)start(mode==='ready'?0:runStart,mode!=='ready'&&practice)}
function point(e){let r=screenCanvas.getBoundingClientRect();return [(e.clientX-r.left)*300/r.width,(e.clientY-r.top)*540/r.height]}
screenCanvas.onpointerdown=e=>{
if(!loaded)return;unlock();let [X,Y]=point(e)
if(mode==='dojo'){if(Y>470)home();else if(Y>96&&Y<157)start([0,12,20][clamp(Math.floor((X-15)/90),0,2)],true);return}
if(mode==='ready'&&Y>382&&Y<433){selectLevel(clamp(Math.floor((X-18)/88),0,2));sound(420,620+difficulty*190,.11);return}
if(mode==='ready'&&Y>502){mode='dojo';return}
if(mode==='won'||mode==='lost'){if(end<(mode==='won'?.35:.85))return;if(Y>490){if(X<150)home();else mode='dojo';return}if(Y>435&&Y<486)go();return}
if(Y<45&&X>(mode==='ready'?258:225)){if(mode!=='ready'&&X>260)pause();else muted=!muted;return}
if(mode!=='play'&&mode!=='ready'){if(Y>431&&Y<486&&abs(X-150)<90)go();return}
if(mode==='ready'){if(Y>451&&abs(X-150)<90)start();return}
screenCanvas.setPointerCapture(e.pointerId);hold=e.pointerId
anchor=X;target=x}
screenCanvas.onpointermove=e=>{
 if(e.pointerId===hold&&mode==='play'){
  const X=point(e)[0]
  target=clamp((target??x)+(X-anchor)*1.27,30,270);anchor=X
 }
}
screenCanvas.onpointerup=screenCanvas.onpointercancel=e=>{if(hold===e.pointerId){hold=null;if(e.type==='pointercancel')release()}}
const directions={ArrowLeft:-1,ArrowRight:1,a:-1,d:1}
window.onkeydown=e=>{
if(!loaded||e.repeat)return
unlock()
if(mode==='ready'&&['1','2','3'].includes(e.key)){selectLevel(+e.key-1);return}
if(mode==='dojo'){if(e.key==='Escape')home();return}
if(e.key==='Escape'||e.key==='p')pause()
if(e.key===' '||e.key==='Enter')go()
if(directions[e.key]){if(mode==='ready')start();if(mode==='play'){target=null;dir=directions[e.key]}}}
window.onkeyup=e=>{if(dir===directions[e.key])release()}
window.onblur=()=>{release();if(mode==='play')pause()}
document.onvisibilitychange=()=>{if(document.hidden)window.onblur()}
let last=performance.now()
function loop(now){
 let dt=clamp((now-last)/1000,0,.085)
 while(dt>0){const step=min(dt,1/120);update(step);dt-=step}
 last=now;draw();requestAnimationFrame(loop)
}

label('苹果准备中…',150,270,15)
Promise.all([bg,hero,fruit,moves,plate,juice,atlas,twin].map(i=>i.decode())).then(()=>{
 loaded=true;last=performance.now();requestAnimationFrame(loop)
}).catch(()=>{box(0,0,300,540,ink);label('素材加载失败，请检查游戏目录',150,270,13)})













