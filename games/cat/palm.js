import * as T from './vendor/three/build/three.module.js'
import {V,Q,clamp,basis,yAxis,xAxis,zAxis,PI,cos,sin,mix,smooth,exp} from './rig.js'
// Lightweight ribbed sweater, modelled around the actual forearm axis.
export function sleeve(actor){
 const rings=[[-5.58,2.67,2.39],[-5.75,3.12,2.9],[-6.04,3.34,3.11],[-6.36,3.44,3.18],[-8,3.53,3.27],[-10.48,3.86,3.31],[-10.9,3.52,3.15],[-11.21,3.9,3.47],[-11.84,4.36,3.92],[-12.67,4.5,4.07],[-14.7,4.4,4.04],[-15.56,4.81,4.43],[-16.01,4.95,4.53],[-17.48,4.79,4.52],[-19,4.54,4.38],[-21,5.13,4.85],[-21.94,5.21,4.91],[-22.84,5.05,4.75],[-28,5.4,5.3],[-60,7.14,6.82]]
 const pos=[],uv=[],ids=[],grey=[],M=176
 for(let i=0;i<rings.length;i++){
  const [x,a,b]=rings[i]
  for(let j=0;j<=M;j++){
   const u=PI*2*j/M,v=sin(u*44+x*.05),r=(i<7?.075:.035)*v
   const fold=smooth(5,18,-x)*(.21*sin(4*u+x*.8)+.076*sin(7*u+x*.437))
   pos.push(x+fold,cos(u)*(a+r+fold)-.57,(b+r+fold)*sin(u))
   uv.push(x*.36,j*44/M)
   const g=.91+.082*v-.09*(i===0||i===6?1:0)+.078*sin(u*11+x*.31)
   grey.push(g,g,g)
   if(i&&j){const b=pos.length/3-1,c=b-M-1;ids.push(c-1,c,b,c-1,b,b-1)}
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(grey,3))
 geo.setIndex(ids);geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color:0x819580,roughness:1,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 weave;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weave=uv;')
  s.fragmentShader='varying vec2 weave;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float thread=sin(weave.y*6.283+0.71*sin(weave.x*21.0+weave.y*2.0));
  float yarn=sin(weave.x*35.0+3.8*thread);
  diffuseColor.rgb*=.96+.174*thread+.116*yarn;`)
 }
 const sleeve=new T.Mesh(geo,mat)
 sleeve.castShadow=true;sleeve.receiveShadow=true
 actor.mesh.add(sleeve);actor.sleeve=sleeve
 const m=actor.material
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 groom;\nvarying vec3 skinUV;varying vec4 handAttr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n skinUV=position;handAttr=groom;')
  s.fragmentShader='varying vec3 skinUV;varying vec4 handAttr;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 P=skinUV;
   float grains=fract(sin(dot(floor(P*29.0),vec3(13.159,71.7,53.26)))*47263.1);
   float pad=handAttr.g;
   float nail=handAttr.r;
   float life=smoothstep(-1.,10.,P.x);
   float crease=exp(-pow(abs(P.x-7.43+.06*P.z+.083*(P.z*P.z))/.116,2.0))*smoothstep(4.,1.,abs(P.z));
   crease+=exp(-pow(abs(P.x-5.5+.4*P.z+.056*P.z*P.z)/.121,2.))*smoothstep(3.7,1.,abs(P.z-1.));
   crease+=(exp(-pow(abs(P.x-.07+.116*P.z)/.122,2.))+exp(-pow(abs(P.x+.41+.129*P.z)/.098,2.)))*.57;
   float pink=exp(-.72*(P.x-9.1)*(P.x-9.1));
   diffuseColor.rgb*=vec3(1.,1.-.074*pink,1.-.103*pink)*(1.+(grains-.5)*.053-.146*pad*crease);
   diffuseColor.rgb*=1.0-.18*handAttr.a;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.776,.463,.405),.29*nail);
   diffuseColor.rgb*=1.-.045*max(0.,pad);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor-=handAttr.x*.236;')
 }
}
export function handPose(actor,end,orient,forearm,flex,spread,t){
 // Aim the metacarpals first. The independent finger arcs follow the
 // tendon sequence, the thumb sweeps across rather than moving in parallel.
 const weights=[.81,.74,.87,1.02,1.22]
 const fingers=actor.info.controls
 const local=[]
 for(let u=0;u<5;u++){
  const seq=flex*weights[u]+.016*sin(t*2.46-u*.71)
  const curl=u?[-.258*seq,-.416*seq,-.226*seq]:[-.02*seq,-.087*seq,-.161*seq]
  const joints=[]
  for(let j=0;j<3;j++){
   const a=u===0?-.39+.15*seq+.42*spread:([0,.189,0,-.207,-.361][u])*(spread-.91)
   joints.push(Q(u===0&&j===0?.19*seq:0,j===0?a:0,curl[j]))
  }
  local.push(joints)
 }
 const offset=V(13.9,-.96,.07).applyQuaternion(orient)
 const pivot=end.clone().sub(offset)
 const root=pivot.clone().addScaledVector(xAxis.clone().applyQuaternion(forearm),-actor.joints.Wrist.offset.x)
 actor.set('Forearm',root,forearm)
 actor.set('Wrist',pivot,orient)
 actor.sleeve.position.copy(pivot)
 actor.sleeve.quaternion.copy(forearm)
 actor.pads=[]
 for(let u=0;u<5;u++){
  const name=fingers[u]
  for(let j=0;j<3;j++)actor.child(name+j,local[u][j])
  actor.pads.push(actor.point(name+2,V(...actor.info.tips[u])))
 }
 actor.update()
 return pivot
}
export function handBasis(forward,roll){
 const f=forward.clone().normalize(),side=f.clone().cross(yAxis).normalize(),up=side.clone().cross(f)
 return basis(f,up,side).multiply(Q(roll,0,0))
}
export function showHand(a,x,y,z,r,t=0){
 const d=V(-.7,-.29,-.77).normalize()
 const q=handBasis(d,r),f=handBasis(V(-.66,-.07,-.82),r*.69)
 handPose(a,V(x,y,z),q,f,.19,.17,t)
}

