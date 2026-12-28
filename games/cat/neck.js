import {V,Q,cos,sin,mix,clamp,smooth} from './rig.js'

// Inclinations of the neck root and the shorter upper link above horizontal
// in chest space. The skull pivot sits behind the jaw, never at the nose.
// Curving a group of vertebrae reduces its end-to-end chord.
const carriage=[
 {solo:[-.096,.377],meet:[-.127,.278],walk:[.312,.713],lateral:3.15,reach:.914,extend:.96,skin:.64},
 {solo:[-.064,.394],meet:[-.061,.353],walk:[.245,.746],lateral:2.48,reach:.869,extend:.916,skin:.56},
 {solo:[-.038,.478],meet:[.021,.446],walk:[.32,.792],lateral:2.77,reach:.928,extend:.951,skin:.69},
 {solo:[-.023,.394],meet:[.112,.427],walk:[.269,.729],lateral:2.56,reach:.888,extend:.933,skin:.67}
]
function link(length,elevation,z){
 const flat=length*cos(elevation)
 const side=clamp(z,-.72*flat,.72*flat)
 return V(-Math.sqrt(flat*flat-side*side),length*sin(elevation),side)
}
// Turning and tucking overlap. Interpolate each direction on the sphere,
// then recover its own length so the middle frame cannot collapse.
function carry(rest,goal,weight){
 const distance=mix(rest.length(),goal.length(),weight)
 const turn=Q().setFromUnitVectors(rest.normalize(),goal.normalize())
 return rest.applyQuaternion(Q().slerp(turn,weight)).multiplyScalar(distance)
}
export function braceNeck(J,k,s,amount,neck,head,rotation){
 const a=carriage[k],track=s.track,t=s.guard||0
 const base=J.Chest.p,face=track?.follow||0
 const low=J.Neck.offset,high=J.Head.offset
 const weight=face+(1-face)*amount
 if(!weight)return
 // The withers carry the nape. A short breath leads each long vowel;
 // the chin follows the upper link, with less travel than the shoulders.
 const rate=[2.89,3.07,2.57,2.78][k],phase=t*rate+.56*k
 const pulse=u=>smooth(u-.52,u,t)*(1-smooth(u+.03,u+.51,t))
 const air=track?(track.visitor?pulse(2.36):pulse(.95)):pulse(1.21)+.91*pulse(3.21)
 const bend=mix(a.solo[0],a.meet[0],face)+.031*sin(phase)+.034*air
 const lift=mix(a.solo[1],a.meet[1],face)+.046*sin(phase-.47)+.048*air+.023*s.cry
 const step=(track?.beat||0)*.043
 const q=mix(a.walk[0]+step,bend,amount),h=mix(a.walk[1]-step,lift,amount)
 const stretch=mix(a.reach,a.extend,face)+.012*air
 const reach=mix(.978,stretch,amount)
 const meet=(track?.visitor?-1:1)*mix(.82,1.18,amount)-base.z-(track?.bend||0)*2.06
 const across=mix(a.lateral+.28*sin(phase-.52),meet,face)
 const stem=link(low.length()*reach,q,across*.49),poll=link(high.length()*reach,h,across*.51)
 const bottom=carry(neck.clone().sub(base),stem.clone(),weight)
 const top=carry(head.clone().sub(neck),poll.clone(),weight)
 neck.copy(base).add(bottom);head.copy(neck).add(top)
 const swing=Q().setFromUnitVectors(low.clone().normalize(),stem.normalize())
 const upperSwing=Q().setFromUnitVectors(high.clone().normalize(),poll.normalize())
 swing.slerp(upperSwing,.38)
 rotation.slerp(Q().slerp(swing,a.skin),weight)
}
