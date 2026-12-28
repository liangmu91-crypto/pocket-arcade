import {V,PI,sin,cos,max,min,abs,clamp,smooth,hypot,mix,power} from './rig.js'
import {soloJaw,callStart} from './calls.js'
import {restWindow} from './yawn.js'
import {blank,placeCat,limb} from './cat.js'
import {contactField} from './contact.js'
import {Reach,lowZone,glide} from './reach.js'

export const names=['狸花','三花','布偶','橘猫']
export const zones=['耳朵','脸颊','脊背','肚皮','前爪','前爪','后爪','后爪','尾巴','屁股','侧腰']
const moves=['两只耳朵都收起来了','还差一点就碰到脸了','背一沉，摸了个空','肚皮藏起来了','它把前爪收回去了','换只爪也没摸着','后脚悄悄往前收','重心挪到另一边了','尾尖溜走了','屁股往前挪了一点','往后缩了缩']
const renumber=[0,1,2,3,4,4,5,5,7,6,2]
const mood=[
 {attend:.123,retire:.178,step:.43,lower:.56,trust:.94,swat:.74},
 {attend:.111,retire:.161,step:.393,lower:.49,trust:.86,swat:.67},
 {attend:.155,retire:.22,step:.541,lower:.69,trust:1.18,swat:.87},
 {attend:.137,retire:.196,step:.498,lower:.624,trust:1.04,swat:.78}
]
// Keep the trailing tail and the front paws inside narrow viewports.
// The room's horizontal span stops widening below a square aspect.
const framing=[[.07,.024],[1.36,.041],[2.81,.069],[.98,.064]]
const compact=env=>smooth(1.13,.988,env.w/env.h)
export class Play {
 constructor(env,palm,notify=()=>{},sound=()=>{}){
  this.env=env;this.palm=palm;this.reach=new Reach(palm,env.camera)
  this.notify=notify;this.sound=sound
  this.time=0;this.k=-1
  this.timers=[0,0,0,0]
  this.seen=new Uint8Array(8);this.discovered=0;this.endings=0;this.tried=0;this.total=0
  this.bird=V();this.camera={down:0,yaw:0,x:0,y:0,zoom:0}
 }
 bind(cat,k){
  this.k=k;this.cat=cat;this.a=cat.info;this.field=contactField(cat)
  this.restart(false)
 }
 restingView(k){
  const [centre,room]=framing[k],narrow=compact(this.env)
  return {x:narrow*centre,y:k===0?1.24:-.44,yaw:0,down:0,zoom:-room*narrow}
 }
 restart(all=false){
  this.s=blank();this.s.time=this.time;this.s.drowsy=0
  if(all){this.seen.fill(0);this.timers.fill(0);this.tried=0;this.total=0}
  this.g=null;this.owner=null;this.won='';this.count=0;this.lastTouch=-20;this.lastNote=-9
  this.jump=null;this.purr=0;this.signal=0;this.cool=0;this.startTime=this.time
  this.current=-1;this.last=-1;this.activeAt=this.time;this.idleSince=this.time
  this.awakeAt=this.time;this.message='';this.until=0;this.lastPet=0;this.lift=-1
  this.targets=new Float32Array(11);this.energy=new Float32Array(11)
  this.drag=null;this.setToy();this.reach.reset()
  Object.assign(this.camera,this.restingView(this.k))
  this.env.poseCamera(this.camera)
  placeCat(this.cat,this.k,this.s);this.field.bake()
 }
 setToy(){
  const p=this.cat.joints.LF3.bind
  this.ball=V(p.x-8.54,2.63,16.88)
  this.s.toy.copy(this.ball);this.home=this.ball.clone()
  this.yarnV=V();this.roll=0;this.act=null;this.handAwayUntil=0
 }
 say(line,time=1.47){
  this.message=line;this.until=this.time+time
 }
 record(z){
  const id=renumber[z]
  if(this.seen[id]<3){this.seen[id]++;this.total++}
  this.last=id
 }
 finish(ending){
  this.won=ending;this.owner=null;this.g=null;this.current=-1
  this.endings|=1<<(this.k*2+(ending==='ball'?1:0))
  this.notify(this.endings);this.sound(ending==='ball'?'bat':'purr')
  this.winTime=this.time
 }
 classify(g,p,hit,initial){
  const a=this.a
  const mid=(a.belly+a.back)*.5,low=mid-.69,hi=mid+3.84
  let x=p.x,y=p.y,z=hit?.zone??-1
  if(initial)g.under=y<low||lowZone(z)&&y<mid+1.84
  if(y<low||z>=4&&z<=7&&y<mid)g.under=true
  else if(y>hi)g.under=false
  if(z===8&&(x>a.body[0][0]+1.8||y>a.back+2.4)&&(!g.under||((initial||g.zone===8)&&x>a.body[0][0]+4.7))){
   let d=Infinity
   for(let i=1;i<a.tail.length;i++){
    const pt=this.cat.joints['Tail'+i].p
    const dist=(pt.x-hit.x)**2+(pt.y-hit.y)**2+(pt.z-hit.z)**2
    if(dist<d){d=dist;g.part=i/(a.tail.length-1)}
   }
   return 8
  }
  if(g.under){
   const left=a.legs[0][3][0],right=a.legs[2][3][0]
   // The view tips down as the palm turns. Preserve the underside
   // through the full sweep until the pointer actually visits a leg.
   const margin=g.zone===3?-1.05:2.12
   if(y>a.belly-(g.zone===3?4.89:2.44)&&x>left+margin&&x<right-margin)return 3
   if(z>=4&&z<=7)return z
   if(x<left+3.26)return g.zone===5?5:4
   if(x>right-2.52)return g.zone===7?7:6
   return 3
  }
  if(z===0||z===1){
   // A turning head briefly projects over the shoulders. The player
   // must actually move past the neck to leave a continuous back stroke.
   const alongBack=!initial&&(g.zone===2||g.zone===9||g.zone===10)
   if(!alongBack||x<a.body[3][0]-2.68||y>a.back+4.36)return z
  }
  if(x<a.body[3][0]-3.46&&y>mid)return y>a.face[1]+2?0:1
  if(x>a.body[0][0]-1.36)return 9
  if(y<mid+2.12&&x>a.body[3][0]-1.8&&x<a.body[0][0]){
   // The top edge can now dip below the resting flank threshold. Only
   // widen the dorsal band around the actual skinned rim during a dip.
   // The underside latch above still owns any deliberate low stroke.
   if(this.s.w[2]<.08||(!initial&&g.zone!==2))return 10
   const rim=this.field.rim(x,1,a.back)
   if(y<max(mid+.47,rim-1.74))return 10
  }
  return 2
 }
 begin(x,y,id,hover=false){
  if(this.owner!==null||this.won||this.jump||this.act)return false
  if(!hover&&this.overToy(x,y)){
   this.drag={id,x,y,at:this.time,start:this.ball.clone(),distance:0}
   this.owner=id;this.g=null;this.idleSince=this.time;this.lastTouch=this.time
   return true
  }
  const hit=this.field.locate(this.env,x,y)
  const p=this.env.pointer(x,y,4.8)
  const middle=p.x>this.a.body[3][0]-1&&p.x<this.a.body[0][0]-1.5&&p.y>this.a.belly-5&&p.y<this.a.back+3
  if(!middle&&(!hit||hit.dist>(hover?8.4:21.16)))return false
  const now=this.time,old=this.g
  const g={id,hover,pressed:!hover,at:now,x,y,tx:x,ty:y,guide:p.clone(),target:p.clone(),v:V(),rawX:x,rawY:y,
    moved:now,step:now,until:hover?now+1.96:Infinity,zone:-1,zones:new Set(),duration:0,quiet:now,
    under:false,part:.78,valid:true,distance:0,entered:false,hit:null}
  if(old&&old.valid&&old.guide.distanceTo(p)<4.7){g.guide.copy(old.guide);g.v.copy(old.v)}
  this.g=g
  const zone=this.classify(g,p,hit,true)
  if(zone===2){
   // Clicking while hovering should not restart the duck under the palm.
   if(old?.zone===2&&old.valid&&now<=old.until+.12)g.lead=min(.42,now-old.at+(old.lead||0))
   if(hover)g.until=max(g.until,now+clamp(p.distanceTo(this.reach.pos)/31+1.15,1.46,2.83))
  }
  this.setZone(g,zone)
  if(!hover){this.owner=id;this.tried++;this.lastTouch=now;this.sound('tap')}
  this.idleSince=now;return true
 }
 setZone(g,z){
  if(g.zone===z||z<0)return
  g.zone=z;g.step=this.time;g.quiet=this.time
  this.current=z
  if(!g.hover&&this.time-this.lastNote>.87&&g.entered){this.say(moves[z]);this.lastNote=this.time}
 }
 motion(x,y,id,mouse=false){
  if(this.won||this.jump)return
  if(this.drag&&this.owner===id){
   const g=this.drag;g.distance=max(g.distance,hypot(x-g.x,y-g.y)/this.env.unit)
   const u=this.env.pointer(x,y,16)
   this.ball.x=clamp(u.x,-23,17);this.ball.y=clamp(u.y,2.63,17)
   this.ball.z=16;this.roll=-(this.ball.x-g.start.x)/2.63
   return
  }
  if(this.owner!==null&&this.owner!==id)return
  const g=this.g
  if(this.owner===null){
   if(!mouse||this.time-this.lastTouch<.43||this.overToy(x,y))return
   if(!g?.hover||this.time>g.until+.29){this.begin(x,y,id,true);return}
  }
  if(!g)return
  const pr=this.env.pointer(x,y,4.8)
  const d=hypot(x-g.rawX,y-g.rawY)/this.env.unit
  if(d>.029)g.moved=this.time
  if(hypot(x-g.tx,y-g.ty)/this.env.unit>1.26){
   g.quiet=this.time;g.tx=x;g.ty=y
  }
  g.distance=max(g.distance,hypot(x-g.x,y-g.y)/this.env.unit)
  g.rawX=x;g.rawY=y
  const a=this.a
  g.valid=pr.x>-28&&pr.x<32.8&&pr.y>-3.8&&pr.y<Math.max(a.back+16.9,a.tail[a.tail.length-1][1]+6)
  if(g.valid&&(pr.x<a.body[3][0]-3||pr.x>a.body[0][0]+3.1||pr.y>a.back+3.75||pr.y<a.belly-4.1)){
   const hit=this.field.locate(this.env,x,y,g.zone)
   g.valid=!!(hit&&hit.dist<(g.hover?11.8:21.16))
  }
  pr.x=clamp(pr.x,-26,30);pr.y=clamp(pr.y,-.36,46.8)
  g.target.copy(pr)
  if(g.hover)g.until=g.zone===2?max(g.until,this.time+1.46):this.time+1.46
 }
 end(id,cancel=false){
  if(this.owner!==id)return
  this.owner=null
  if(this.drag){
   const g=this.drag;this.drag=null
   if(cancel){this.ball.copy(this.home);return}
   this.cast(g);return
  }
  const g=this.g
  if(!g||g.hover)return
  g.pressed=false;this.lastTouch=this.time
  const tap=!cancel&&g.distance<1.63&&this.time-g.at<.37
  // A short tap still has to buy the palm enough time to travel in.
  // Released taps never satisfy the deliberate cheek hold or minute counter.
  const travel=g.guide.distanceTo(this.reach.pos)
  g.until=tap?g.at+clamp(travel/31+1.02,1.34,2.96):this.time
  // A short swipe outruns the speed-limited hand. Complete the pending
  // reach, but leave ownership free and stop the minute clock immediately.
  // Never coast into a different body part or after a cancel.
  if(!cancel&&!tap&&g.valid&&g.zone===2&&this.time-g.step<1.26&&
   g.target.x>this.a.body[3][0]&&g.target.x<this.a.body[0][0]-1.36&&
   g.target.y>(this.a.back+this.a.belly)*.5+2.12&&g.target.y<this.a.back+3.75){
   g.until=this.time+clamp(g.target.distanceTo(this.reach.pos)/31+.36,.21,1.63)
   return
  }
  if(!tap){g.v.set(0,0,0);g.target.copy(g.guide)}
 }
 cancel(){
  if(this.owner!==null)this.end(this.owner,true)
  this.g=null;this.current=-1;this.signal=0
 }
 overToy(x,y){
  const p=this.env.screen(this.ball)
  return hypot(x-p.x,y-p.y)<max(19,3.97*this.env.unit)
 }
 cast(g){
  const k=this.k,l=mood[k]
  const start=this.ball.clone(),base=this.cat.info.legs[0][3]
  const toward=V(base[0]-2.45,2.56,7.98)
  this.handAwayUntil=this.time+2.36;this.act={at:this.time,from:start,target:toward,hit:l.swat+.081*(g.distance>3),landed:false,hold:this.count>=2}
  this.sound('bat')
 }
 toyStep(s,dt){
  const g=this.act
  let wish=0,toss=0,hold=0
  if(this.drag)wish=.87
  if(g){
   const t=this.time-g.at,u=t/g.hit
   wish=1-smooth(1.04,1.87,t)
   const pos=this.ball
   if(!g.landed){
    pos.copy(g.from).lerp(g.target,smooth(0,1,u))
    pos.y+=sin(PI*clamp(u))*.69
    this.roll=-(pos.x-g.from.x)/2.63
   }
   if(t>=g.hit&&!g.landed){
    g.landed=true;this.count++
    this.sound('bat');pos.copy(g.target)
    this.say(this.count===1?'第一次接住了，再滚回来':this.count===2?'再拨一次，它就要抢走了':'它按住不还了',1.3)
   }
   const strike=smooth(.18,.68,u)
   if(g.hold){
    hold=smooth(.86,1.13,u)
    toss=strike*(1-hold)
    if(t>g.hit+.49&&!this.won)this.finish('ball')
   }else{
    const out=smooth(g.hit,g.hit+.741,t)
    toss=strike*(1-smooth(g.hit+.053,g.hit+.6,t))
    if(g.landed){
     pos.copy(g.target).lerp(this.home,out)
     pos.y+=.87*sin(PI*out)
     this.roll=-(pos.x-g.from.x)/2.63
    }
    if(t>g.hit+.817)this.act=null
   }
  }
  s.toy.copy(this.ball)
  s.stare+=(wish-s.stare)*power(dt,.19)
  s.swat=toss;s.grab=hold
 }
 guideStep(g,dt){
  if(g.guide.distanceToSquared(g.target)<.000075&&g.v.length()<.09)return
  const before=g.guide.clone()
  for(let time=dt;time>.000001;time-=.008)glide(g.guide,g.v,g.target,min(time,.008),16.76,79)
  if(g.guide.distanceToSquared(before)<.000001)return
  const px=this.env.screen(g.guide)
  let hit=null
  if(g.guide.y<this.a.belly+5||g.guide.x<this.a.body[3][0]||g.guide.x>this.a.body[0][0]-1.7||g.guide.y>this.a.back+4){
   hit=this.field.locate(this.env,px.x,px.y,g.zone)
   if(hit?.dist>17)hit=null
  }
  const z=this.classify(g,g.guide,hit,false)
  if(this.time-g.step>.093)this.setZone(g,z)
 }
 pulse(dt){
  const now=this.time,g=this.g,a=this.a,k=this.k,f=mood[k],s=this.s,R=this.reach
  const active=!!(g&&now<g.until&&g.valid&&!this.jump&&!this.won&&!this.act)
  s.time=now
  this.toyStep(s,dt)
  let goal=0,focus=V(-15,29,35),w=this.targets
  w.fill(0)
  if(active){
   this.guideStep(g,dt);this.current=g.zone
   const z=g.zone,age=now-g.at
   const d=R.goal?R.pos.distanceTo(R.goal):37
   const close=smooth(26,3.6,d)
   const body=z===2||z===3||z===9||z===10
   goal=smooth(.047,body?.51:.62,age)*(body?.42+.58*close:.21+.79*close)
   if(z===2)goal=smooth(.027,.36,age+(g.lead||0))*(.61+.39*close)
   s.aim.copy(g.guide)
   if(body){
    const height=clamp((g.guide.y-a.belly)/(a.back-a.belly))
    const focus=g.guide.x
    if(s.spot==null||(age<.121&&s.near<.081)){s.spot=focus;s.height=height}
    s.spot+=clamp((focus-s.spot)*power(dt,.076),-21*dt,21*dt)
    s.height+=(height-s.height)*power(dt,.122)
    s.flinch=smooth(.22,.56,age)*(1-smooth(.79,1.66,age))
   }
   const still=now-max(g.quiet,g.step)
   const hold=z===1&&!g.hover&&g.pressed&&d<5.75&&g.v.length()<2.45&&still>.46
   this.signal=hold?min(2.7,this.signal+dt):max(0,this.signal-dt*3.4)
   this.purr=smooth(f.trust,f.trust+1.12,this.signal)
   if(this.purr>.18)goal*=1-this.purr
   if(hold&&this.signal>.21)this.say('别动，让它自己靠过来',.5)
   if(!g.hover&&goal>.29&&!g.zones.has(renumber[z])&&now-g.step>.099){
    g.zones.add(renumber[z]);this.record(z)
   }
   if(goal>.49&&!g.entered){g.entered=true;this.say(moves[z],1.31);this.lastNote=now}
   if((g.pressed||g.hover&&now-g.moved<.36)&&!this.purr){
    this.timers[k]+=dt;this.lastPet=now
    if(this.timers[k]>60){
     this.timers[k]=0;this.jump={at:now,spoken:false};this.discovered|=1<<k;this.signal=0
     this.say('等等，它的背怎么了…',.73)
    }
   }
   const wave=sin(max(0,age-.9)*(1.65+.117*k))**2
   w[z]=goal*(body?.949+.051*wave:.97+.03*wave)
   if(z===2||z===3){
    const r=smooth(a.body[0][0]-6,a.body[0][0]+1,g.guide.x)
    if(z===2){w[9]=goal*r*.51;w[z]*=1-.43*r}
   }
   this.idleSince=now
   focus=R.actual.clone()
   if(!focus.lengthSq())focus=R.pos.clone()
   if(this.purr>.98&&!this.won){this.purr=1;this.finish('cheek')}
  }else{
   this.signal=0
   if(this.won==='cheek')this.purr=.84+.151*cos((now-this.winTime)*2.83)
   else this.purr=0
   if(!g||!g.valid||now>g.until+.13)this.current=-1
   if(g&&!g.pressed&&now>g.until+.74)this.g=null
  }
  if(this.act||this.drag||this.jump||this.won)this.idleSince=now
  let arch=0,cry=0,guard=0,bristle=0,fold=0
  if(this.jump){
   const u=now-this.jump.at
   guard=u
   fold=smooth(.067,.646,u)*(1-smooth(5.46,6.64,u))
   arch=smooth(.223,1.01,u)*(1-smooth(4.72,6.59,u))
   bristle=smooth(.35,1.21,u)*(1-smooth(5.12,6.71,u))
   if(u>=callStart&&!this.jump.spoken){
    this.jump.spoken=true;this.sound('call');this.say('老吴！  ·  脊背龙形态',4.22)
   }
   cry=soloJaw(u)
   if(u>6.73){this.jump=null;this.say('好啦，毛又顺回来了',1.61)}
  }
  s.arch=arch;s.cry=cry;s.guard=guard;s.bristle=bristle;s.fold=fold
  const delta=power(dt,.128)
  restWindow(s,k,now-this.idleSince,dt)
  s.idle+=(smooth(.16,1.17,now-this.idleSince)-s.idle)*power(dt,.23)
  s.near+=(goal-s.near)*delta;
  // The shoulder, pelvis and glance track the moving palm on slightly
  // different clocks. Use one integrator per simulation step, not per draw.
  if(s.spot!=null){
   if(s.follow==null||s.near<.015)s.follow=s.spot
   s.follow+=(s.spot-s.follow)*power(dt,[.19,.139,.264,.25][k])
  }
  s.vx+=((active?clamp(g.v.x/16,-1,1)*goal:0)-s.vx)*power(dt,.19)
  s.speed+=((active?clamp(g.v.length()/16)*goal:0)-s.speed)*power(dt,.21)
  s.focus.lerp(focus,power(dt,.102));s.rub+=(this.purr-s.rub)*delta
  const wanted=active&&g.zone>=4&&g.zone<=7&&goal>.16?g.zone-4:-1
  if(this.lift===-1&&wanted!==-1)this.lift=wanted
  for(let j=0;j<11;j++){
   const e=this.energy,d=s.w,u=power(dt,e[j]<w[j]?f.attend:f.retire)
   e[j]+=(w[j]-e[j])*u;d[j]+=(e[j]-d[j])*u
  }
  if(this.lift!==-1){
   const j=this.lift,load=wanted===j?min(1,goal*1.22):0
   const speed=dt/(load<s.foot[j]?(wanted===-1?f.lower:f.lower*.69):f.step)
   s.foot[j]+=clamp(load-s.foot[j],-speed,speed)
   if(s.foot[j]<.0001&&wanted!==j){s.foot[j]=0;this.lift=-1}
  }
  const view=this.camera,down=g&&active&&lowZone(g.zone)?g.zone===3?1:g.zone===5?.43:-.41:0
  view.down+=(down-view.down)*power(dt,.47)
  view.yaw+=((active?-.065*clamp(g.guide.x/22,-1,1)-(g.zone===5?.108:g.zone===4?.063:0):-.011*sin(now*.58)+.173*arch)-view.yaw)*power(dt,.59)
  const [centre,room]=framing[k],narrow=compact(this.env)
  const follow=active?clamp(g.guide.x/19,-1,1)*2.1:-1.41*s.rub
  view.x+=(narrow*centre+follow*(1-.68*narrow)-view.x)*power(dt,.54)
  const approach=.027*goal+.082*s.rub+.027*s.stare
  view.zoom+=(approach*(1-.76*narrow)-.017*arch-narrow*room-view.zoom)*power(dt,.59)
  view.y+=((-.74*abs(view.down)-.36*arch+(k===0?1.24:-.44))-view.y)*power(dt,.68)
  this.env.poseCamera(view)
  placeCat(this.cat,k,s)
  this.field.bake()
  R.advance(dt,this.cat,this.field,g||{zone:1,guide:s.aim},s,(active||this.won==='cheek')&&!this.jump,!!(this.jump||this.drag||this.act||!active&&now<this.handAwayUntil))
  this.env.shadows(this.cat,this.palm,this.ball)
 }
 tick(dt){
  dt=clamp(dt,0,.094)
  this.time+=dt
  this.pulse(dt)
 }
}
