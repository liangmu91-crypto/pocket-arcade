import * as T from './vendor/three/build/three.module.js'
import {V,Q,seed,sin,cos,PI} from './rig.js'
// Individual strands wind in bands around a ball, with a loose end.
export function yarnBall(scene){
 const rand=seed(79),group=new T.Group()
 const core=new T.Mesh(new T.SphereGeometry(2.26,32,24),new T.MeshStandardMaterial({color:0x912e17,roughness:1}))
 group.add(core);core.castShadow=true
 const position=[],color=[],normal=[],indices=[]
 const base=new T.Color(0xc44421)
 const ell=80,K=5
 for(let n=0;n<12;n++){
  const roll=Q(.26*PI*rand(),rand()*PI,n*1.796-.13)
  for(let j=-4;j<=4;j++){
   let first=position.length/3,s=.088*j+.084*rand()-.04
   const r=2.26+.024*n+.033*rand(),tint=.62+.58*rand()
   for(let y=0;y<=ell;y++){
    const v=2*PI*y/ell,lat=s+.038*sin(2*v+.41*n)+.018*cos(v*3.7+j*.39)
    for(let m=0;m<K;m++){
     const h=2*PI*m/K,yarn=.103*(.991+.04*cos(v*44)),c=cos(h),d=sin(h)
     const nx=cos(v)*(cos(lat)*c-sin(lat)*d),ny=sin(lat)*c+cos(lat)*d,nz=sin(v)*(cos(lat)*c-sin(lat)*d)
     const N=V(nx,ny,nz).applyQuaternion(roll)
     const P=V(r*cos(lat)*cos(v),r*sin(lat),r*cos(lat)*sin(v)).applyQuaternion(roll).addScaledVector(N,yarn)
     position.push(P.x,P.y,P.z);normal.push(N.x,N.y,N.z)
     const l=tint*(.91+.18*rand())
     color.push(base.r*l,base.g*l,base.b*l)
     if(y){
      const a=first+y*K+m,b=first+y*K+(m+1)%K
      indices.push(a-K,b-K,b,b,a,a-K)
     }
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(indices)
 const wool=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}))
 wool.castShadow=true;wool.receiveShadow=true;group.add(wool);scene.add(group)
 const knot=new T.CatmullRomCurve3([V(0,.1,0),V(3,.14,.1),V(6,.1,.8),V(8.4,.12,.43),V(9.7,.1,-.61),V(9.47,.1,-1.2)])
 const thread=new T.Mesh(new T.TubeGeometry(knot,42,.109,6,false),new T.MeshStandardMaterial({color:0xb23918}))
 thread.castShadow=true;thread.receiveShadow=true;scene.add(thread)
 return function(g){
  group.position.copy(g.ball);group.rotation.z=g.roll
  thread.position.set(g.ball.x,0,g.ball.z)
  thread.visible=!g.drag&&g.ball.y<2.84
  thread.scale.set(g.act?.52:.86,1,.91)
 }
}
