import {V,Q,sin,cos,exp,abs,max,min,sqrt,smooth,clamp,mix,faceAt,PI} from './rig.js'
import {gatherRuff} from './ruff.js'
import {braceNeck} from './neck.js'
import {yawnMotion} from './yawn.js'
import {envelope,skinRibs,guardTail,footwork} from './spine.js'
export const limb=['LF','RF','LH','RH']
const turn=(axis,r)=>Q().setFromAxisAngle(axis,r)
const vector=(a,b)=>b.clone().sub(a)
function segment(actor,a,b,p0,p1,roll=0){
 const bind=vector(actor.joints[a].bind,actor.joints[b].bind).normalize()
 const axis=vector(p0,p1).normalize()
 let q=Q().setFromUnitVectors(bind,axis)
 if(roll)q.multiply(turn(bind,roll))
 actor.set(a,p0,q)
}
// A two-segment chain intersects two spheres. The pole selects the elbow
// or stifle side. Keep the distal pivot still and yield at the scapula.
function plant(actor,id,base,distal,pole){
 const J=actor.joints
 const A=id+'0',B=id+'1',C=id+'2',len=J[B].offset.length(),end=J[C].offset.length()
 let dir=vector(distal,base).normalize(),d=clamp(distal.distanceTo(base),abs(len-end)+.012,len+end-.035)
 base.copy(distal).addScaledVector(dir,d)
 const center=(d*d+end*end-len*len)/(2*d)
 const height=sqrt(max(0,end*end-center*center))
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 const elbow=distal.clone().addScaledVector(dir,center).addScaledVector(pole,height)
 segment(actor,A,B,base,elbow);segment(actor,B,C,elbow,distal)
}
const moods=[
 {period:3.67,shy:1.02,pace:1,look:.32,weight:.46,arch:1,ears:.24,tilt:.095},
 {period:3.41,shy:.95,pace:1.18,look:.45,weight:.32,arch:.91,ears:.31,tilt:.186},
 {period:4.32,shy:.94,pace:.81,look:.39,weight:.61,arch:1.07,ears:.23,tilt:.128},
 {period:3.91,shy:.94,pace:.89,look:.31,weight:.65,arch:.94,ears:.18,tilt:.086}
]
// Each row is an independently fitted carpal pose for a near or far
// forepaw. Coordinates describe the pad travel, not a mesh translation.
const tuckPaws=[
 null,
 [{back:1.19,up:6.55,side:-1.53,arm:.94,wrist:.119,pad:.656},
  {back:1.72,up:6.24,side:-.34,arm:.85,wrist:.187,pad:.721}],
 [{back:1.34,up:7.26,side:-1.53,arm:.94,wrist:.314,pad:.822},
  {back:2.21,up:6.83,side:-.34,arm:.85,wrist:.187,pad:.721}],
 [null,{back:1.46,up:5.96,side:-.88,arm:.57,wrist:.119,pad:.58}]
]
export function blank(){
 return {w:new Float32Array(11),foot:[0,0,0,0],time:0,near:0,stare:0,reach:0,grab:0,swat:0,
  rub:0,arch:0,guard:0,bristle:0,fold:0,cry:0,idle:1,speed:0,vx:0,focus:V(-8,22,46),aim:V(-1,29,5),toy:V(-22,2.9,12)}
}
// All vectors are in the head's anatomical frame. The nose and both
// whisker cushions lift and slide apart; the corner is drawn toward
// the masseter, leaving a real chin in front of the exposed throat.
export function articulate(actor,d){
 const a=actor.info,J=actor.joints,k=a.shape||0
 const side=V(sin(a.yaw),0,cos(a.yaw)),fwd=V(-cos(a.yaw),0,sin(a.yaw))
 actor.child('Jaw',turn(side,d.jawOpen))
 if(J.Commissure)actor.child('Commissure',turn(side,d.lipAngle))
 if(!J.LipFold)return
 const open=d.padLift
 const narrow=[.05,.073,.06,.062][k]
 const delta=(name,x,y,z)=>{
  const m=actor.child(name)
  const t=side.clone().multiplyScalar(x).addScaledVector(fwd,z)
  t.y+=y;m.p.add(t.applyQuaternion(J.Head.q))
 }
 const scale=[1,.902,1,1.025][k]
 for(const sign of [-1,1]){
  const spread=sign*(open*scale*(.341+narrow*open)-.126*scale*smooth(.011,.57,d.jawOpen)*(1-open))
  delta(sign===1?'Vibrissa1':'Vibrissa0',spread,open*scale*(.366+.273*open),-open*(.22+.102*open))
 }
 const cheek=scale*open
 const part=scale*smooth(.011,.57,d.jawOpen)*(1-open)
 if(J.Hyoid){
  const soft=(d.tuck||0)*[.94,1.02,.81,.89][k]
  delta('Hyoid',0,-.85*cheek+.39*soft,-2.064*cheek-soft)
 }
 const chin=actor.child('Chin',turn(side,d.jawOpen))
 const round=fwd.clone().multiplyScalar(1.076*cheek);round.y=-1.163*cheek
 chin.p.add(round.applyQuaternion(J.Head.q))
 for(let i=0;i<2;i++){
  const hinge=i?actor.child('CommissureR',turn(side,d.lipAngle)):J.Commissure
  const dir=i?1:-1
  const retreat=fwd.clone().multiplyScalar(-2.027*cheek-1.48*part).addScaledVector(side,-dir*.068*cheek)
  retreat.y-=.601*cheek+.734*part
  hinge.p.add(retreat.applyQuaternion(J.Head.q))
  delta('LipAngle'+i,dir*(-.118*cheek-.416*part),-1.216*cheek-1.569*part,-3.335*cheek-2.27*part)
  delta(i?'LipFoldR':'LipFold',dir*(.446*cheek-.279*part),.39*cheek-.659*part,-3.595*cheek-1.483*part)
 }
}
export function placeCat(actor,k,s){
 const {joints:J,info:a}=actor,f=moods[k],t=s.time
 const [ear,cheek,back,belly,fl,fr,hl,hr,tail,rump,side]=s.w
 const foot=s.foot,front=max(foot[0],foot[1]),hind=max(foot[2],foot[3])
 const track=s.track
 const play=s.swat,grip=s.grab,watch=s.stare,rub=s.rub,D=s.arch
 const strike=min(1,grip+play)
 const near=s.near,still=s.idle,T=t*f.pace
 const breath=.5-.5*cos(2*PI*t/f.period+.32*sin(t*.67))
 const left=foot[0]+foot[2],right=foot[1]+foot[3]
 const stepSide=right-left
 const delta=-f.shy*(.81*near+1.84*side+1.76*tail+1.26*cheek+1.41*belly+1.29*back)-.89*D+.37*rub
 const sx=1.38*cheek-1.8*rump-.83*hind+1.13*front+.12*sin(T*1.18)-watch*1.7
 const lean=stepSide*1.35
 const H=breath*.43-.153
 // Quiet actions have overlapping but distinct preparatory and recovery poses.
 const pulse=(n,u,d)=>smooth(n,n+d*.31,u)*(1-smooth(n+d*.58,n+d,u))
 const lap=(T+.97*k)%24.8
 const sniff=still*pulse(4.67,lap,3.7),peer=still*pulse(.68,lap,2.68)
 const rest=yawnMotion(s,k),yawn=rest.lids
 const crouch=still*pulse(19.8,lap,4.1),tilt=still*pulse(9.27,lap,2.74)
 const settle=still*pulse(8.22,lap,2.66),leanIn=still*pulse(16.79,lap,3.42)
 const shake=still*pulse(12.21,lap,.86)*sin((lap-12.21)*23.81)
 const carrying=settle*1.26-leanIn*.88+(k===0?.68:1)*(sin(T*.91)*.34+sin(T*1.37)*.17)*still
 const names=['Pelvis','Loin','Ribs','Chest','Neck','Head']
 const shape=envelope(k,s,J),body=[]
 const adjust=shape.upper,draw=shape.caress
 const crouchFore=shape.shoulder*.205,crouchHind=shape.haunch*.213
 const jitter=s.guard||0,alert=max(D,s.fold)
 for(let i=0;i<4;i++){
  const j=J[names[i]],p=j.bind.clone()
  const u=clamp((p.x+10)/21),x=p.x
  const dX=sx*(.88-.36*u)-(2.13*D+1.12*draw)*(u-.5)+D*.44*sin(3*jitter+.22*i)+(.47*crouch-.52*sniff-1.42*leanIn)*(1-u)+.33*s.vx*(1-u)-.62*crouchFore*(1-u)+.47*crouchHind*u
  const dY=(.31*rest.inhale-.14*rest.sigh)*(1-u)+H*[.18,.77,1.08,.71][i]-(watch*1.83+sniff*.83+crouch*2.8+leanIn*1.62)*(1-u)+.56*front*(1-u)+.83*hind*u
  const dZ=delta*(1-.25*u)+(lean*(.65+.51*(front?1-u:u)))+carrying*(1-.58*u)+D*((.5-u)*3.04+.51*sin(jitter*3.08))
  const pitch=.037*side+.023*lean+carrying*.04
  const yaw=.079*side+.042*(rump-tail)-.102*D
  const travel=track?{
   x:dX+track.beat*.36*(1-u),
   y:dY+.71*track.beat*(u*2-1)-.52*track.activity,
   z:dZ+.52*track.rock*(u*2-1)-track.bend*4.24*u*(1-u),
   pitch:pitch-.05*track.rock,yaw:yaw+.059*track.rock+track.bend*(u-.5)*1.57
  }:{x:dX,y:dY,z:dZ,pitch,yaw}
  body.push(travel)
  const y=shape.Y(x,.52)
  // A standing cat can flex through its spine while the weight-bearing
  // joints move less. The shoulder blades roll over the ribs.
  const end=i===0||i===3,rate=end?.72+.28*clamp(shape.duck):1
  p.x+=travel.x
  p.y+=travel.y+y*rate
  p.z+=travel.z+shape.Z(x,.52)*rate
  const tilt=clamp((shape.Y(x+1.3,.67)-shape.Y(x-1.3,.67))*.35,-.56,.56)
  actor.set(j.name,p,Q(travel.pitch,travel.yaw,tilt*(end?.47:1)))
 }
 skinRibs(actor,s,shape,body)
 const chest=J.Chest,head=J.Head
 const neck=J.Neck.bind.clone().add(vector(chest.bind,chest.p).multiplyScalar(.83))
 neck.y-=ear*2.71+sniff*1.53+watch*1.36+.63*D+rub*.2
 neck.x+=1.72*cheek-watch*.23+ear*1.29-1.73*rub-.75*peer-1.34*leanIn
 neck.x-=.42*rest.inhale-.25*rest.sigh
 neck.y+=.34*rest.lift-.29*rest.sigh
 neck.z+=-1.32*cheek+2.44*rub+.6*tilt
 neck.x+=.47*crouchFore-.52*draw-.44*D
 neck.y-=1.16*crouchFore+.74*draw
 const pos=head.bind.clone().add(vector(J.Neck.bind,neck).multiplyScalar(.96))
 pos.x+=1.61*cheek+1.88*ear-rub*1.45+.42*sin(T*.84)+.31*D
 pos.y+=1.84*cheek-.37*ear+.64*peer+.57*tilt+.73*rest.lift-.467*rest.sigh-1.51*sniff-1.96*watch+.23*sin(T*1.31)-1.82*D-1.33*leanIn
 pos.z+=.43*sin(T*.77)+1.68*rub-1.95*cheek+.67*peer
 pos.x-=.23*adjust+.54*draw
 pos.y-=.55*crouchFore+.94*draw
 const interactive=smooth(0,.85,near),target=watch>.21?s.toy:s.focus
 const dx=target.x-pos.x,dz=max(6,target.z-pos.z),dy=target.y-pos.y
 const toObject=clamp(Math.atan2(dz,-dx),.21,1.72)
 const neutral=[1.157,1.149,1.365,1.147][k]
 const natural=neutral+.091*sin(T*.72)+still*.116*sin(T*.477+1.69*k)+.17*peer-.246*sniff+.145*tilt-.034*crouch-[.31,.344,.32,.374][k]*rest.sway-.298*settle+.184*shake-.302*leanIn
 const glance=(adjust+.81*rump)*smooth(-6.7,10.2,s.follow??s.aim.x)
 const attention=[.36,.51,.39,.31][k]*glance
 let yaw=mix(mix(natural,toObject,clamp(interactive*f.look+watch*.68))+attention-.32*cheek+.18*rub,1.215+.095*sin(jitter*2.09+.6*k)+.06*cos(4.1*jitter),alert)
 let pitch=mix(clamp(.028+.033*sin(T*1.32)+.09*peer-.245*sniff+[.404,.369,.398,.427][k]*rest.lift-.079*rest.inhale-.07*rest.sigh-.25*leanIn+
   .23*interactive*Math.tanh(dy/15)-.17*ear-.067*front-.289*watch+.098*cheek+.066*D-.14*rub-.135*crouchFore-.039*adjust-.044*glance-.077*draw,-.54,.286+.239*rest.lift),-.051+.048*sin(4.17*jitter)+.064*s.cry,alert)
 let roll=mix(sin(T*.85)*.035+still*[0,-.046,.063,-.023][k]+(tilt+.77*cheek)*f.tilt-.17*rub+.052*stepSide-.021*watch+.051*sin(T*4.2)*D+.097*shake-.08*settle+rest.sway*[.038,-.052,.027,-.069][k]+.063*rest.sigh+.021*s.vx+.02*adjust-.087*glance-.077*draw,-.049+.042*sin(jitter*2.9+.4*k),alert)
 if(k===2&&!track){
  const upright=still*(1-alert)*(1-rest.gape)
  pitch+=.046*upright
  roll-=.042*upright
 }
 if(track){
  const f=track.follow
  yaw=mix(yaw,track.aim,f)
  pitch=mix(pitch,track.nod,f)
  roll=mix(roll,track.roll,f)
  pitch+=[-.052,-.014,.003,.034][k]*f*D
 }
 const sideAxis=V(sin(a.yaw),0,cos(a.yaw)),faceAxis=V(-cos(a.yaw),0,sin(a.yaw))
 const rot=Q(0,yaw-a.yaw,0).multiply(turn(sideAxis,-pitch)).multiply(turn(faceAxis,roll))
 const rNeck=Q().slerp(rot,track?.41+.061*track.follow:.41)
 // Rotate around the base of the skull so the snout swings in an arc.
 pos.add(J.Head.offset.clone().applyQuaternion(rNeck).sub(J.Head.offset).multiplyScalar(.65))
 if(alert>0||track)braceNeck(J,k,s,alert,neck,pos,rNeck)
 actor.set('Neck',neck,rNeck);actor.set('Head',pos,rot)
 gatherRuff(actor,k,track?mix(alert,1,.36*track.follow):alert,track?.follow||0)
 const opening=rest.gape
 const jawOpen=a.lips?max(.197*s.cry,[.703,.666,.674,.706][k]*opening):.49*max(s.cry,.79*yawn*yawn)
 const lipAngle=jawOpen*(.49+.51*smooth(.064,.6,jawOpen))
 const padLift=max(.182*s.cry,.186*opening+.814*smooth(.334,.99,opening))
 const tuck=track?(.38+.62*alert)*track.follow:alert*.61
 articulate(actor,{jawOpen,lipAngle,padLift,tuck})
 for(let i=0;i<2;i++){
  const sign=i?1:-1,u=(T+2.82*i+.352*k)%8.13
  const listen=pulse(1.19,u,.42)+.48*pulse(1.68,u,.32)+.23*pulse(5.1,u,1.02)
  const neutralPin=[0,.021,.014,.019][k]
  const angle=neutralPin-.17*rest.gape-.098*rest.tip-(.36*ear+.19*cheek+.673*alert+listen*f.ears*(1-alert)+(i?.235:.104)*adjust+.128*draw+(i?.14:.021)*glance)
  const pin=actor.child('Ear'+i,turn(faceAxis,sign*angle).multiply(turn(sideAxis,ear*.12-.779*alert-.16*listen-.127*shake*sign-.12*s.speed)))
  pin.b.scale.set(1-.11*alert,1-.11*alert,1-.09*alert)
  if(alert){
   const fold=V(0,-.43,0).addScaledVector(faceAxis,-.5).addScaledVector(sideAxis,-.43*sign)
   pin.p.addScaledVector(fold.applyQuaternion(rot),alert)
  }
 }
 for(let l=0;l<4;l++){
  const id=limb[l],sign=l%2?-1:1,isFore=l<2,mount=isFore?chest:J.Pelvis
  const toe=id+4,pad=id+3,ankle=id+2
  const base=actor.point(mount.name,J[id+0].bind)
  const phase=foot[l],lift=smooth(.09,1,phase)
  const weight=smooth(.03,.64,phase)
  const strikeHere=l===0?strike:0
  const raised=max(lift,strikeHere)
  base.y+=.74*weight+(isFore?.44*front:.39*hind)
  // A loaded scapula glides forward with the chest while the
  // humerus folds back. The paw stays put and the wrist yields.
  const load=(isFore?crouchFore:crouchHind)*(1-raised)
  if(isFore&&a.pectoral){
   const carry=[1.19,1.19,1.25,1.16][k]
   base.y+=load*carry
   base.x-=load*([1.69,1.87,1.72,1.89][k]+(l?.34:0))
  }else base.x+=load*(isFore?-.88:.48)
  base.z+=sign*(weight*.77+.28*load)
  if(!isFore)base.x+=-.7*weight
  // The carpal angle closes before the paw swings inward. Render the
  // knuckles and claws from the same chain, including the landing.
  // Each white forefoot comes up under its own shoulder, with the
  // scapula yielding before the pads and the toes curling last.
  const gather=isFore&&tuckPaws[k]?.[l]
  const drawBack=smooth(.14,.97,phase),loose=smooth(.26,1,phase)
  const liftArm=gather?smooth(.16,.98,phase):lift
  if(gather){
   base.x-=gather.arm*weight
   base.y-=.4*weight
   base.z-=sign*.37*weight
  }
  const bend=(gather?gather.wrist*loose:lift*(l===1?.95:1)*(isFore?[.427,.86,.81,.398][k]:.36))-.26*strikeHere
  const flex=Q(sign*-.18*lift,sign*-.13*lift,bend-(isFore?(a.pectoral?.09:.212):.14)*load)
  const sole=J[pad].bind.clone()
  const stagger=(a.shape?.058:.42)*sign*(isFore?1.35:1.84)
  if(gather){
   sole.x+=stagger+gather.back*drawBack-.36*sin(PI*liftArm)
   sole.y+=liftArm*gather.up
   sole.z+=gather.side*liftArm+sign*weight*.37
  }else{
   sole.x+=stagger+lift*(l===1?[-1.44,-1.51,-2.81,-.96][k]:isFore?[.56,-1,.49,.33][k]:-3.39)
   sole.y+=lift*(l===1?[6.4,7.41,7.53,6.32][k]:isFore?[7.15,7.89,8.6,6.72][k]:6.88)
   sole.z+=(l===1?-.87:-2.32)*lift+sign*weight*.62
  }
  const paw=track?.paw(l,sole)
  if(paw){
   base.x+=paw.delta*(isFore?.196:.17)
   base.y+=paw.lift*.43-.46*track.activity
   flex.premultiply(Q(0,paw.az*.71,paw.fold*(isFore?.68:.182)))
  }else footwork(k,l,jitter,sole)
  if(strikeHere>0){
   const targetX=clamp(s.toy.x, -17.8,-9.25),targetZ=clamp(s.toy.z,4.5,12.5)
   const batting=V(targetX+.94,.33+s.toy.y+3.01+strikeHere*(1-strikeHere)*10.2,targetZ-.26)
   sole.lerp(batting,strikeHere)
   base.addScaledVector(V(-1.37,-.68,1.8),strikeHere)
  }
  const distal=sole.clone().sub(J[pad].offset.clone().applyQuaternion(flex))
  const pole=V(isFore?1:-1,.01,sign*((isFore?.17:.127)+.049*load))
  plant(actor,id,base,distal,pole)
  actor.set(ankle,distal,flex)
  const footQ=Q(-.11*sign*lift,.074*sign*lift,(gather?gather.pad*loose:(isFore?l===1?.72:.62:.16)*lift)+strikeHere*.12)
  if(paw)footQ.premultiply(Q(0,paw.az,paw.fold*(isFore?.47:.314)))
  actor.set(pad,sole,footQ)
  actor.child(toe,Q(0,0,.29*raised+(paw?.fold||0)*.17))
 }
 // Base, middle and tip follow with a real phase lag, including motion
 // into and out of the picture plane. No change of bone length.
 const n=a.tail.length
 for(let j=0;j<n;j++){
  const name='Tail'+j,p=actor.child(name).p.clone(),u=j/(n-1)
  const sw=sin(T*1.41-3.17*u)+.42*sin(T*2.21-u*2.86)
  const tipWave=(sin(T*3.14-2.22*u)+1.21*settle*sin(T*5.31-2.87*u)+s.speed*.47*sin(T*4.3-1.93*u))*u**3
  const flick=tail*smooth(.03,1,u+.16)
  const az=sw*(.101+.37*u)+tipWave*.21-flick*1.14-.14*front-.29*draw+.33*adjust
  const arc=sin(T*1.14-2.6*u)*(.077+u*.183)+.34*tipWave+
    (k===0?-.71:k===1?-.89:k===2?-.73:1.26)*flick+(k===0?-.27:k===1?.39:k===2?.226:1.1)*D
  const rise=[-.041,.082,-.051,.051][k]+.078*peer+.11*draw-.169*adjust+.089*s.vx
  // Open the Ragdoll's tight hook into a long plume. The base moves
  // first, the last third follows it; guardTail still owns the arch.
  const plume=k===2?(1-.62*flick):0
  const unfurl=plume*(.045+.26*smooth(.18,.61,u)+.46*smooth(.51,.95,u))
  const q=Q(az*(.65-.21*plume),az*(.62-.21*plume)+.18*plume*u+(track?track.rock*.085+track.bend*u*.68:0),arc+rise+unfurl)
  actor.set(name,p,guardTail(a,j,max(D,s.bristle*.86),jitter,q))
 }
 if(track){
  const q=Q(0,track.r,0),world=V(track.x,0,track.z)
  for(let j of actor.order){
   j.p.applyQuaternion(q).add(world)
   j.q.premultiply(q);j.inverse.copy(j.q).invert()
  }
 }
 actor.update()
 const headAt=(u,v,d)=>actor.point('Head',faceAt(a,u,v,d))
 actor.muzzle=headAt(...a.nose)
 actor.facePoint=headAt(2.68,-1.81,a.nose[2]-1.0)
 actor.dynamics={yaw,pitch,roll,watch,near,sniff,peer,yawn,tongueRoll:rest.tip,crouch,jawOpen,lipAngle,padLift,tuck,breath,lookX:clamp((toObject-yaw)*1.66,-1,1),lookY:clamp(dy/18,-1,1)}
 return actor
}
