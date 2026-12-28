import {V,Q,PI,max,min,sin,cos,abs,exp,clamp,mix,smooth} from './rig.js'

// The weight-bearing shoulder and pelvic girdle remain the ends of the
// spinal chain. Three skin rows are free to glide over it. Targets, hit
// detection, light probes and fur are all posed by these same bones.
const temper=[
 // crouch height, draw-in, ribs, coil, center of the abdominal tuck, sway
 [4.84,6.48,3.47,9.34,.78,3.14],
 [4.45,5.38,2.83,9.31,1.51,3.67],
 [4.89,6.49,3.47,9.86,.26,3.45],
 [4.16,6.14,2.93,9.25,1.04,2.86]
]
const bell=(x,w)=>exp(-((x/w)**2))
export function envelope(k,s,J){
 const [dip,draw,rise,coil,bias,shy]=temper[k]
 const [ear,cheek,back,belly,fl,fr,hl,hr,tail,rump,side]=s.w
 const D=s.arch,phase=s.guard??0
 const u=clamp(s.spot??s.aim.x,-8.3,10)
 const room=smooth(4.2,10.3,abs(u-.3))
 const lower=1-smooth(.15,.67,s.height??.6),faceSide=side*(1-lower),caress=belly+lower*side*.58
 const upper=back+.38*faceSide
 const at=mix(u,.68,.18)-1.01*s.vx,spot=mix(u,bias,.47)-1.11*s.vx
 const tiny=s.near*(.5+.5*sin(4.1*s.time+1.4*k))
 const dodge=1-.043*tiny+.064*s.speed+.053*(s.flinch||0)
 // Move the two girdles first. The pressure of the hand shifts the share
 // of weight carried by the front and back feet. It must not drive one
 // vertebra straight through an otherwise static ribcage.
 const F=J.Chest.bind.x,P=J.Pelvis.bind.x,span=P-F
 const towardHip=smooth(-8.8,12.1,mix(at,s.follow??at,.41))
 const power=upper*dodge,duck=power+rump
 const middle=4*towardHip*(1-towardHip)
 // Separate a dorsal reach from a push at the flank. Bend the mobile
 // section between the two girdles before asking the legs to crouch.
 const dorsal=back*dodge
 const station=clamp((at-F)/span)
 const range=4*station*(1-station)
 const load=power-dorsal*range*.32
 const shoulder=dip*(1-.62*towardHip+.046*middle)*load+1.21*rump
 const haunch=dip*(.29+.62*towardHip+.096*middle)*load+dip*1.04*rump
 const center=.29+.42*smooth(0,1,station)
 const sag=[5.24,4.87,5.60,5.17][k]*dorsal*(.21+.79*range)
 const bellyFollow=[.49,.47,.39,.33][k]
 const tuck=[1.82,1.71,1.96,2.04][k]
 const archLimit=[1.32,1.08,1.24,.94][k]
 function support(x,h){
  const t=clamp((x-F)/span),bridge=4*t*(1-t)
  const bend=archLimit*bridge*(.59+.41*middle)*(1+1.12*(towardHip-.5)*(2*t-1))*(power-dorsal)
  // The palm draws a wide bowl, tangent to the supports at both ends.
  // Broaden the bottom instead of pinching the rib cage into a V.
  const radial=t<center?t/center:(1-t)/(1-center)
  const arc=radial*(2-radial)
  const valley=sag*arc*Math.sqrt(arc)*mix(bellyFollow,1,h)
  const gather=(1-h)*(.34+.66*bridge)*tuck*duck
  return mix(shoulder,haunch,t)+bend*(.62+.38*h)+valley-gather
 }
 // Height profile, in cm. 0 is the linea alba, 1 the dorsal surface.
 // The ventral side shortens more than the back in an abdominal recoil.
 function Y(x,h){
  const q=clamp((x+10)/22)
  const high=bell(x-at,8.19+room*1.2)
  // The abdomen is pulled towards the ribs, with no single vertex
  // carrying the squeeze. Guide the floating ribs through a wider arc.
  const offset=x-spot
  const pocket=bell(offset,13.04+.61*h+.74*room)
  const zone=bell(x-1,13.62)
  const chestLow=ear*3.86*(1-q)
  const tension=caress*mix((.37+(draw-.37)*pocket)*(.62+.38*zone),(.3+rise*bell(offset,13.14))*zone,h)*dodge
  const sides=side*(.52+.71*high)
  const drop=support(x,h)+chestLow
  // A single broad convex arc over a retracted neck. The transverse
  // muscles pull up before the guard hairs stand on the top of the spine.
  const breath=sin(phase*3.03+k*.53)
  const center=[.64,.19,.34,1.05][k]+.67*breath
  const r=(x-center)/(x<center?14.93:15.72)
  const crown=(coil-3.79)*max(.18,1-.72*r*r)
  const neck=smooth(.63,1.18,-r)*1.33
  const haunch=smooth(.71,1.25,r)*1.21
  const brace=bell(x+9.2,5.87)*.83+bell(x-10.9,6.3)*.29
  const lowerLift=bell(x+.96,11.36)*(1-h)*[1.52,1.63,1.91,1.88][k]
  const tensionShift=.32*breath+.21*sin(phase*4.07-x*.18)
  const warning=1+.05*s.cry-.083*max(0,sin(phase*3.9+.55*k))
  return tension-drop+sides*.27+D*((crown+brace-neck-haunch)*warning-lowerLift+tensionShift)
 }
 function Z(x,h){
  const q=clamp((x-F)/span)
  return -upper*(.54+[.89,1.16,.86,.61][k]*bell(x-at,13.3))-.67*rump*q-(.61+shy*bell(x-at,9.64))*side-
   caress*(1-h)*(.94+.79*bell(x-spot,7.23))-.39*D*bell(x+5,12)
 }
 return {Y,Z,upper,caress,duck,shoulder,haunch,towardHip}
}
export function skinRibs(actor,s,shape,body){
 const {info:a,order}=actor
 if(!a.flex)return
 const {n,first}=a.flex
 const names=['Chest','Ribs','Loin','Pelvis']
 let index=0
 for(let col=0;col<n;col++){
  const x=order[first+3*col].bind.x
  while(index<2&&x>actor.joints[names[index+1]].bind.x)index++
  const l=actor.joints[names[index]],r=actor.joints[names[index+1]]
  const f=clamp((x-l.bind.x)/(r.bind.x-l.bind.x))
  const w=smooth(0,1,f),station=3-index
  const localX=mix(body[station].x,body[station-1].x,w),localY=mix(body[station].y,body[station-1].y,w),localZ=mix(body[station].z,body[station-1].z,w)
  for(let row=0;row<3;row++){
   const node=order[first+col*3+row],h=row*.5
   const p=node.bind.clone()
   const dy=shape.Y(x,h),dz=shape.Z(x,h)
   p.x+=localX+(1-h)*shape.caress*clamp((1.8-x)*.028,-.18,.21)
   p.y+=localY+dy
   p.z+=localZ+dz
   const slope=(shape.Y(x+1.22,h)-shape.Y(x-1.22,h))*.41
   const turn=(shape.Z(x+1.24,h)-shape.Z(x-1.24,h))*.4
   const yaw=mix(body[station].yaw,body[station-1].yaw,w)
   const pitch=mix(body[station].pitch,body[station-1].pitch,w)
   const roll=clamp(Math.atan(slope)*(.8-.21*s.arch-.26*shape.caress*(1-h)),-.6,.6)
   // Ribs fan out by a few percent while the flank shortens.
   node.b.scale.z=1+bell(x,9.6)*(.054*shape.upper+.068*shape.caress+.042*s.arch)
   actor.set(node.name,p,Q(pitch,yaw-turn,roll))
  }
 }
}
// During a threat the tail is a bottlebrush hanging beside the hind legs.
// Interpolate the tangent angles unwrapped, so the tip cannot spin or pop.
export function guardTail(a,j,D,t,rest){
 if(D<=0)return rest
 const i=min(a.tail.length-2,j)
 const P=a.tail[i],E=a.tail[i+1],u=i/(a.tail.length-2),p=E[0]-P[0],q=E[1]-P[1]
 let from=Math.atan2(q,p)
 if(i>4&&from<-2.14)from+=PI*2
 const arch=!!a.shape
 const height=arch?.915:1
 const start=a.shape===1?.477:a.shape===2?.55:.62
 const angle=-start-1.11*smooth(.06,.55,u)+.08*smooth(.5,1,u)+.102*sin(4.83*t-2.21*u)*u
 const delay=smooth(.14*u,.84+.16*u,D)
 const side=.32+.17*sin(t*2.13-1.91*u)
 // Both sides of the +/- pi seam use the same continuous winding. The
 // unweighted cap follows the last segment, preserving the width of the tip.
 const full=Q(delay*side,-.21*delay,(angle*height-from)*delay)
 return rest.slerp(Q(),delay).premultiply(full)
}
export function footwork(k,l,clock,pad){
 if(!(clock>0))return
 // A short diagonal weight shift. Land one foot before unloading the next.
 const phase=[.81,1.56,1.18,1.94][l]+.031*k
 const end=[4.80,5.49,5.145,5.835][l]
 const go=smooth(phase,phase+.316,clock),back=smooth(end,end+.33,clock)
 const walk=go-back,up=sin(PI*go)+sin(PI*back)
 const fore=l<2,near=l%2===0
 pad.x+=((fore?2.58:-2.93)+(near?.21:-.19))*walk
 pad.z+=((near?.8:-.92)-(fore?.67:1.27))*walk
 pad.y+=up*(fore?1.54:1.33)
}
