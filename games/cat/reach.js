import {V,Q,sin,cos,exp,min,max,abs,clamp,mix,smooth,PI,power} from './rig.js'
import {skinData} from './contact.js'
import {handPose,handBasis} from './palm.js'
import {limb} from './cat.js'

// A target may change instantaneously. The palm, wrist, thumb and
// forearm only change through velocity-limited motion in world space.
export function glide(p,v,goal,dt,cap,accel){
 const diff=goal.clone().sub(p),d=diff.length()
 if(d<.002&&v.length()<.09){v.set(0,0,0);p.copy(goal);return}
 diff.multiplyScalar(min(cap,d*8,.83*Math.sqrt(2*d*accel))/max(.000001,d))
 v.add(diff.sub(v).clampLength(0,accel*dt))
 p.addScaledVector(v,dt)
}
export const lowZone=z=>z>=3&&z<=7
export function pickGoal(cat,field,gesture,s){
 const {info:a,joints:J}=cat
 const {zone:z,guide:p,part}=gesture
 let x=p.x,y=p.y,depth=7,tilt=-.79,flex=.17,spread=.09,vertical=-.18,diagonal=-.48
 const lower=lowZone(z)
 const crown=J.Head.p
 if(z===0){
  x=crown.x-.41;y=crown.y+a.headRadius+3.3;depth=crown.z+3.7
  tilt=-.51;vertical=-.22
 }else if(z===1){
  const c=cat.facePoint,n=cat.muzzle
  x=mix(c.x-5.46,n.x-2.19,s.rub);y=mix(c.y-6.45,n.y-2.86,s.rub);depth=mix(c.z+4.02,n.z-.69,s.rub)
  tilt=-2.46;diagonal=-1.04;vertical=.24;flex=.52;spread=.061
 }else if(z===8){
  const n=a.tail.length-1,q=clamp(part||.65,.21,1)*n
  const i=min(n-1,q|0),P=J['Tail'+i].p.clone().lerp(J['Tail'+(i+1)].p,q-i)
  x=P.x-1.39;y=P.y+1.94;depth=P.z+a.tailR+6
  tilt=-.83;vertical=-.14;diagonal=-.25;flex=.33
 }else if(z===10){
  // A hand at the flank comes from the viewer. Never route a low stroke
  // over the spine, including the frames when the palm rolls over.
  x=clamp(p.x,a.body[3][0]+.63,a.body[0][0]-.93)
  y=clamp(p.y,a.belly+.22,a.back-3.46)
  const under=smooth(.66,.39,s.height??.51)
  depth=12.71;diagonal=-.77;vertical=.011;tilt=-1.26-1.03*under
  flex=.31;spread=.044
 }else if(lower){
  tilt=-2.93;vertical=.012;diagonal=-1.04;flex=.36;spread=.04
  if(z===3){
   x=clamp(x,a.legs[0][1][0]+4.18,a.legs[2][1][0]-3.65)
   const edge=field.rim(x,-1,a.belly)
   y=clamp(min(a.belly+3.96,edge-3.71),6.03,a.belly+4.13)
   x-=.69;depth=7.12
  }else{
   const pad=J[limb[z-4]+'3'].p
   x=pad.x-(z===4?.39:z===5?2.38:1.92);y=max(3.02,pad.y-4.71);depth=max(z===5?14.27:11.21,pad.z+7.44)
   vertical=-.09;tilt=-3.07;flex=.262;spread=.017
   if(z===5){
    // The far forepaw is visible on the left of the other leg. Come
    // around the front of the cat; never thread the hand between legs.
    x=pad.x-7.52;y=pad.y-.68
    depth=11.53;diagonal=1.16;vertical=-.133;tilt=-2.976
   }
  }
 }else{
  const rump=z===9
  x=rump?clamp(x,a.body[0][0]-2.2,a.body[0][0]+3.2):clamp(x,a.body[3][0]-.6,a.body[0][0]-.67)
  const edge=field.rim(x,1,a.back)
  y=clamp(max(edge+3.43,a.back-2.13),a.back-2.45,a.back+5.17)
  depth=4.9+5.18*smooth(-3.7,-9.56,x)
  x+=.41
  diagonal=rump?-.23:-.34;tilt=rump?-.28:-.34;flex=.232
 }
 const centre=V(x,y,depth)
 return {centre,tilt,vertical,diagonal,flex,spread,lower}
}
export function resting(t,show=false){
 return {centre:V(17.46+.59*cos(t*.91),show?11.2:6.8+.6*sin(t*1.42),show?34:38.57),tilt:-.838,vertical:.2,diagonal:-.49,spread:.28,flex:.53+.076*sin(t*1.18)}
}
export class Reach {
 constructor(palm,camera){
  this.camera=camera
  this.palm=palm;this.scan=skinData(palm);this.reset()
 }
 reset(){
  const r=resting(0)
  Object.assign(this,r)
  this.pos=r.centre.clone();this.vel=V();this.shift=0;this.actual=V();this.sep={gap:10,floor:0}
  this.exit=null;this.clearance=0;this.orient=Q()
 }
 advance(dt,cat,field,g,s,enabled,hidden=false){
  const t=s.time
  let r=enabled?pickGoal(cat,field,g,s):resting(t)
  if(enabled&&g.zone===2){r.diagonal+=.15*s.vx;r.tilt-=.086*s.vx;r.flex+=.074*s.speed}
  const end=r.centre
  this.goal=end
  if(hidden)end.set(46.7,9.54,64.72)
  if(hidden&&s.guard>0){
   // The approaching palm retreats on its own side of the silhouette.
   // Clear the crown before rotating the wrist and returning off camera.
   if(!this.exit){
    const y=this.actual.y,middle=(cat.info.back+cat.info.belly)*.5
    this.exit={x:this.pos.x,top:y>middle+1.8&&g.zone!==1&&g.zone!==8,below:y<middle-.35}
   }
   const route=this.exit
   if(route.top){
    const clear=smooth(.235,1.55,s.guard)
    end.set(mix(route.x+3.3,46.7,clear),mix(57.6,9.54,smooth(2.24,3.97,s.guard)),mix(19.21,64.72,clear))
    r.flex=mix(.21,.62,smooth(.18,.87,s.guard))
    r.vertical=.063;r.spread=.105
   }else if(route.below){
    end.y=3.26+6.28*smooth(1.92,3.48,s.guard)
    end.x=mix(route.x+3.27,46.7,smooth(.26,1.66,s.guard))
    r.tilt=mix(-2.83,-.838,smooth(.52,1.62,s.guard))
   }else{
    end.z=71.34;end.x=mix(route.x+1.34,46.7,smooth(.41,1.51,s.guard))
   }
  }else this.exit=null
  // Move out towards the viewer before pronating through the chest.
  // Turn over in front of the fur rather than rotating through it.
  const delta=Math.abs(r.tilt-this.tilt)
  const crossing=smooth(.54,1.67,delta)
  
  end.z=max(end.z,19.8*crossing)
  const moving=enabled?smooth(1.5,8.2,this.pos.distanceTo(end)):0
  if(enabled&&lowZone(g.zone))end.z=max(end.z,7.4+4.62*moving)
  if(enabled&&!s.rub&&this.pos.x<-4.8&&end.x<-6.7){
   const crossingShoulder=smooth(-3.8,-11.9,this.pos.x)
   end.z=max(end.z,8+6.63*crossingShoulder*moving)
  }
  // For an overhead reach, raise the wrist while the forearm is still
  // outside the body silhouette. Keep the contact goal (used by Play)
  // independent of this approach. Underhand strokes retain their route.
  const above=enabled&&(g.zone===0||g.zone===2||g.zone===9)
  const fly=above?smooth(12.1,28.4,this.pos.z)*smooth(-11.72,1.45,end.y-this.pos.y):0
  const via=fly>0?end.clone().add(V((22.48-end.x)*(.97*fly),27.62*fly,0)):end
  const env=clamp(dt,0,.095)
  for(let time=env;time>.000001;){
   const h=min(.009,time)
   time-=h
   // cm/s of gameplay motion. No infinite gain after a cursor jump.
   const transit=this.pos.z>23.6||this.pos.distanceTo(end)>26
   glide(this.pos,this.vel,via,h,transit?32.5:19.3,transit?97:74)
   this.tilt+=clamp((r.tilt-this.tilt)*power(h,.18),-h*2.53,h*2.53)
   this.diagonal+=clamp((r.diagonal-this.diagonal)*power(h,.264),-2.13*h,2.13*h)
   this.vertical+=(r.vertical-this.vertical)*power(h,.23)
   this.flex+=(r.flex-this.flex)*power(h,.17)
   this.spread+=(r.spread-this.spread)*power(h,.23)
  }
  const scale=smooth(-18,21,this.pos.x)
  const look=V(this.diagonal+.24*(scale-.5),this.vertical,-.93).normalize()
  const q=handBasis(look,this.tilt)
  const below=smooth(.92,2.27,-this.tilt)
  const farSide=smooth(-.46,.75,this.diagonal)
  const arm=handBasis(V(mix(-.65+.22*scale-.151*below,1.62,farSide),clamp(this.vertical-.19+.164*below,-.39,.236),-.812),this.tilt*.91)
  this.palm.mesh.visible=true
  this.orient.copy(q)
  const a=this.pos.clone()
  const model=this.palm
  const put=()=>handPose(model,a,q,arm,this.flex,this.spread,t)
  let wrist=put()
  this.actual.copy(a)
  
  let sep=field.measure(this.scan)
  // Measure under the active camera too. A thumb several cm in front
  // of the cat can still appear to be touching from this viewpoint.
  const permit=enabled?smooth(15,4.5,a.distanceTo(end)):0
  const aim=permit?field.sight(this.scan,this.camera,g.zone)*permit:0
  this.clearance+=clamp((aim-this.clearance)*power(dt,.132),-dt*12.7,dt*12.7)
  if(abs(this.clearance)>.001){
   a.y+=this.clearance;wrist=put();sep=field.measure(this.scan)
  }
  if(sep.floor<.47){
   a.y+=.47-sep.floor;wrist=put();sep=field.measure(this.scan)
  }
  const gap=mix(cat.info.length*.55+.96,-.26,s.rub)
  const add=max(0,gap-sep.gap)
  const ideal=max(add,gap+1.13*(1-s.rub)-sep.range)
  this.shift=max(add,this.shift+clamp((ideal-this.shift)*power(dt,.058),-dt*13.8,dt*22.3))
  if(this.shift>.001){a.z+=this.shift;wrist=put();sep.gap+=this.shift}
  this.sep=sep;this.wrist=wrist
  this.actual.copy(a)
 }
}
