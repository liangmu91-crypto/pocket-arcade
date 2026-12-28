import {Q,V,faceAt,PI,sin,cos,abs,hypot,min,max,clamp,mix,smooth} from './rig.js'
import {challenge,reply,challengeAt,replyAt,challengeJaw} from './calls.js'
import {blank,placeCat,articulate} from './cat.js'

// All distances are in the same centimetre space as the cats. Each
// passage is split into support intervals and swings. A standing foot
// keeps its *world* position even when the spine turns above it.
export const duration=6.72
const gate=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x))
const ramp=(a,b,x,e=.17)=>{
 const u=clamp((x-a)/(b-a))
 return (u<e?.5*u*u/e:u>1-e?1-e-.5*(1-u)**2/e:u-.5*e)/(1-e)
}
const stride=[.527,.477,.568,.551]
const legs=['LF','RF','LH','RH']
const forward=[.24,.74,0,.5],reverse=[.61,.11,.86,.36]
function pose(guest,t,exit){
 if(!guest){
  const x=exit*ramp(2.19,5.82,t,.165)
  return {x,z:-2.6*smooth(2.27,5.56,t),r:0}
 }
 // Arrival, challenge, pursuit and a genuine U-turn on the floor.
 if(t<1.27){
  const p=ramp(-.23,1.27,t,.268)
  return {x:mix(-98,-51.57,p),z:mix(-11.42,-2.87,p),r:PI-.193}
 }
 if(t<4.51){
  const p=ramp(2.61,4.73,t,.207)
  return {x:mix(-51.57,1.92,p),z:mix(-2.87,-16.42,smooth(0,.967,p)),r:PI-.193+.311*sin(p*PI)}
 }
 const u=ramp(4.37,6.37,t,.189)
 const r=(PI-.16)*(1-u)
 const blend=smooth(4.51,4.96,t)
 const p=ramp(2.61,4.73,t,.207)
 return {x:mix(mix(-51.57,1.92,p),8.24*sin(r),blend),z:mix(-16.42,-8.24+8.24*cos(r),blend),r:mix(PI-.193+.311*sin(p*PI),r,blend)}
}
function step(guest,k,t,exit){
 const loc=pose(guest,t,exit),period=stride[k]*(guest?.983:1.14)
 const phase=t/period
 const p=pose(guest,t-.051,exit),q=pose(guest,t+.051,exit)
 const activity=clamp((hypot(q.x-p.x,q.z-p.z)+abs(q.r-p.r)*10.6)/2.87)
 const turning=(p.r-q.r)*.694
 const sw=sin(2*PI*phase),ca=cos(2*PI*phase)
 const paw=(l,sole)=>{
  const lag=(guest?forward:reverse)[l]
  const f=phase-lag-Math.floor(phase-lag)
  const release=.595
  const stanceTime=t+(.5*release-f)*period
  const a=pose(guest,stanceTime,exit)
  const b=pose(guest,stanceTime+period,exit)
  const m=smooth(release,1,f)
  const from=(p,at)=>{
   // Through the corner use concentric footprints. The leading forepaw
   // must shorten its reach while the outside paw goes round it.
   const turn=guest?gate(3.18,4.18,5.91,6.29,at):0
   const travel=guest?max(1-smooth(.77,1.21,at),gate(2.6,3.04,5.81,6.17,at)):smooth(2.15,2.73,at)
   let x=mix(sole.x,[-11.4,-12.37,15.87,12.33][l],travel*.83)
   let z=sole.z
   if(turn){
    x=mix(x,[-13.18,-10.81,15.95,11.93][l],turn)
    z=mix(z,[5.19,-4.93,4.85,-4.65][l],turn)
   }
   return [p.x+cos(p.r)*x+sin(p.r)*z,p.z-sin(p.r)*x+cos(p.r)*z]
  }
  const start=from(a,stanceTime),end=from(b,stanceTime+period)
  const span=hypot(end[0]-start[0],end[1]-start[1])
  const lift=sin(PI*m)*clamp(span/10)
  const x=mix(start[0],end[0],m)-loc.x
  const z=mix(start[1],end[1],m)-loc.z
  const localX=cos(loc.r)*x-sin(loc.r)*z
  const localZ=sin(loc.r)*x+cos(loc.r)*z
  const az=mix(a.r,b.r,m)-loc.r
  const h=lift*(l<2?3.31:2.85)*(guest?1:.73)
  const delta=localX-sole.x
  sole.set(localX,sole.y+h,localZ+(l%2?-1:1)*.57*lift)
  return {lift,delta,az,fold:lift*(1.01-m*.57)*(guest?1:-.48)}
 }
 return {...loc,paw,activity,turning,phase,rock:activity*sw,beat:activity*(ca*ca-.46)}
}
function performance(k,guest,t,exit,baseTime){
 const track=step(guest,k,t,exit),s=blank(),w=k*.019
 const u=t-(guest?.283:0)-w
 const bracing=guest?gate(.55,1.29,2.64,3.51,u):gate(.51,1.23,3.81,5.11,u)
 s.arch=bracing
 s.fold=guest?gate(.414,1.03,2.78,3.66,u):gate(.361,.96,3.84,5.19,u)
 s.bristle=guest?gate(.69,1.44,2.9,3.6,u):gate(.65,1.4,3.94,5.23,u)
 s.guard=max(0,u-.426)
 s.cry=challengeJaw(k,guest,t)
 s.idle=guest?smooth(6.24,duration,t):0
 s.time=baseTime+t;s.drowsy=0
 const toRival=guest?1-smooth(3.94,5.41,t):smooth(.018,.71,t)
 track.aim=guest?mix(-.344,-.324,smooth(3.02,4.13,t)):.376+.183*bracing
 track.aim+=.048*sin((guest?3.18:2.84)*t+k)
 track.follow=guest?1-smooth(5.39,6.66,t):toRival
 track.aim=guest?mix(track.aim,.082+.45*smooth(5.18,5.87,t),smooth(4.49,5.31,t)):track.aim
 track.visitor=guest
 track.nod=.037-.017*bracing-.049*track.beat+.023*sin(t*4.31+k)
 // Lift into an open vowel and settle as the other cat takes over.
 track.nod+=.041*challengeJaw(k,guest,t-.057)-.022*gate(2.396,2.546,2.611,2.818,t)
 track.roll=.042*sin(t*3.42+.91*k)+.025*track.rock
 track.bend=track.turning
 s.track=track
 return s
}
export function encounterState(k,guest,t,exit,baseTime=0){return performance(k,guest,t,exit,baseTime)}
export function encounter(env,g,old,next,key){
 const from=g.k,to=key,initial={...g.camera},time=g.time
 const stay=g.ball.clone()
 const arriving=V(...next.info.legs[0][3]).add(V(-8.54,0,16.88)).setY(2.63)
 const eyeLine=cat=>{
  const [l,r]=cat.info.eyes
  return faceAt(cat.info,...l).lerp(faceAt(cat.info,...r),.5)
 }
 const firstEye=eyeLine(old),secondEye=eyeLine(next)
 const previousFace={...old.dynamics}
 const mark=old.order.map(j=>[j.p.clone(),j.q.clone(),j.b.scale.clone()])
 let t=0,called=false,answered=false
 const exit=max(104,env.w/env.unit*.5+34)
 const frame={from,to,t,old,next,interrupted:false}
 g.cancel()
 g.exchange=frame
 const render=dt=>{
  t=min(duration,t+dt);frame.t=t
  const src=performance(from,false,t,exit,time)
  const dest=performance(to,true,t,exit,time)
  // Never queue wall timers. Skipping disposes this encounter. A pause or
  // mute between calls cancels the unanswered half of this exchange.
  if(!called&&t>=challengeAt[from]){
   called=true
   if(g.sound(challenge[from])===false)frame.interrupted=true
  }
  if(!answered&&t>=replyAt[to]){
   answered=true
   if(!frame.interrupted)g.sound(reply[to])
  }
  const settle=smooth(0,.52,t)
  if(t<5.84){
   placeCat(old,from,src)
   if(settle<1){
    for(let i=0;i<old.order.length;i++){
     const j=old.order[i],q=mark[i]
     j.p.lerp(q[0],1-settle);j.q.slerp(q[1],1-settle);j.inverse.copy(j.q).invert()
     j.b.scale.lerp(q[2],1-settle)
    }
    // The mouth meshes have to follow the same blend as the facial bones
    // when the player changes cats in the middle of a yawn or cry.
    for(const name of ['jawOpen','lipAngle','padLift','tuck','yawn','tongueRoll'])
     old.dynamics[name]=mix(previousFace[name]||0,old.dynamics[name]||0,settle)
    // A rigid hinge must preserve its head-relative pivot while turning.
    articulate(old,old.dynamics)
    old.update()
   }
  }else old.mesh.visible=false
  placeCat(next,to,dest)
  if(old.mesh.visible){
   const weight=gate(.18,.82,4.22,5.08,t)
   // Both lines of sight are measured after the paw and head solve.
   const delta=old.point('Head',firstEye).sub(next.point('Head',secondEye)).normalize()
   dest.track.sight=delta.clone().multiplyScalar(weight)
   src.track.sight=delta.multiplyScalar(-weight)
   old.expression.tick(src,null,dt)
  }
  next.expression.tick(dest,null,dt)
  const widen=smooth(.0,.92,t),close=smooth(3.73,6.59,t)
  const l=smooth(2.39,4.96,t)
  const width=env.w/env.unit
  const wide=clamp(128/width,.96,2.13)
  const x=mix(-28.1,5.3,l)
  const landing=g.restingView(to)
  const view={x:mix(mix(initial.x,x,widen),landing.x,close),
   y:mix(mix(initial.y,-1.21,widen),landing.y,close),
   down:mix(mix(initial.down,.54,widen),0,close),
   yaw:mix(mix(initial.yaw,.336,widen),0,close),zoom:mix(mix(initial.zoom,1-wide,widen),landing.zoom,close)}
  Object.assign(g.camera,view)
  env.poseCamera(view)
  g.ball.copy(stay).lerp(arriving,smooth(4.86,6.49,t))
  env.shadows(next,null,g.ball,old.mesh.visible?old:null)
  frame.a=src;frame.b=dest
  return t>=duration
 }
 function finish(){
  g.exchange=null
  g.time=time+duration
  g.bind(next,to)
  g.pulse(.001)
 }
 return {render,finish,frame}
}
