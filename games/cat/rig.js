import * as T from './vendor/three/build/three.module.js'
import {fitRuff} from './ruff.js'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const Q=(x=0,y=0,z=0,order='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
export const {sin,cos,PI,exp,abs,sqrt,hypot,min,max,atan2}=Math
export const clamp=(a,l=0,h=1)=>min(h,max(l,a)),mix=(a,b,t)=>a+(b-a)*t
export function smooth(l,h,a){a=clamp((a-l)/(h-l));return a*a*(3-2*a)}
export function power(dt,t){return 1-exp(-dt/max(.001,t))}
export function seed(x){return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}}
export const zAxis=V(0,0,1),xAxis=V(1,0,0),yAxis=V(0,1,0)
export function basis(x,y,z){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
export function surface(pixels,srgb=true,flip=false){
 const tex=new T.Texture(pixels)
 tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 tex.flipY=flip;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
// Restricted reader for the offline, single-skin glTF 2.0 assets built here.
// It avoids the DOM, fetch, blob URLs and a second copy of the texture data.
export async function readActor(io,name){
 const data=await io.bytes(name+'.glb'),dv=new DataView(data)
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==data.byteLength)throw Error('Invalid character '+name)
 const len=dv.getUint32(12,true),chunk=new Uint8Array(data,20,len)
 let utf=''
 for(let i=0;i<len;i++){
  let c=chunk[i]
  if(c>191)c=c<224?((c&31)<<6)|(chunk[++i]&63):((c&15)<<12)|((chunk[++i]&63)<<6)|(chunk[++i]&63)
  utf+=String.fromCharCode(c)
 }
 const g=JSON.parse(utf)
 const view=i=>g.bufferViews[i]
 function accessor(i){
  const a=g.accessors[i],b=view(a.bufferView),t=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
  const d=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[a.type]
  return new T.BufferAttribute(new t(data,28+len+b.byteOffset+(a.byteOffset||0),a.count*d),d,!!a.normalized)
 }
 const geo=new T.BufferGeometry(),m=g.meshes[0].primitives[0]
 const labels={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight',COLOR_0:'color',_GROOM:'groom'}
 for(let key in m.attributes)geo.setAttribute(labels[key],accessor(m.attributes[key]))
 geo.setIndex(accessor(m.indices))
 const pictures=await Promise.all(g.images.map(async (img,j)=>{
  const v=view(img.bufferView),bytes=img.uri?null:new Uint8Array(data,28+len+v.byteOffset,v.byteLength)
  return surface(await io.photo(bytes,name,j),j===0)
 }))
 const info=g.nodes[1].extras,skin=g.skins[0]
 const a=name==='palm'
 const material=new T.MeshStandardMaterial(a?{vertexColors:true,map:pictures[0],roughness:.551,metalness:0}:
  {vertexColors:true,map:pictures[0],normalMap:pictures[1],normalScale:new T.Vector2(.24,-.24),roughness:.89,metalness:0})
 const mesh=new T.SkinnedMesh(geo,material)
 mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 const joints={},order=[]
 const bones=skin.joints.map((id,i)=>{
  const b=new T.Bone(),node=g.nodes[id]
  b.name=node.name;b.position.fromArray(node.translation)
  const j={b,name:b.name,index:i,offset:b.position.clone(),p:V(),q:Q(),bind:V(),inverse:Q(),parent:null}
  joints[b.name]=j;order.push(j);return b
 })
 for(let i=0;i<order.length;i++){
  const j=order[i],nd=g.nodes[skin.joints[i]]
  if(nd.children)for(let id of nd.children){
   const child=joints[g.nodes[id].name]
   child.parent=j;j.b.add(child.b)
  }
  if(!j.parent)mesh.add(j.b)
  j.bind.copy(j.offset);if(j.parent)j.bind.add(j.parent.bind)
  j.p.copy(j.bind)
 }
 const inverse=accessor(skin.inverseBindMatrices).array
 const matrices=bones.map((_,i)=>new T.Matrix4().fromArray(inverse,16*i))
 function support(name,parent){
  const b=new T.Bone()
  b.name=name;parent.b.add(b)
  const j={b,name,index:order.length,offset:V(),p:parent.bind.clone(),q:Q(),bind:parent.bind.clone(),inverse:Q(),parent}
  joints[name]=j;order.push(j);bones.push(b);matrices.push(matrices[parent.index].clone())
  return j
 }
 const ruff=a?null:fitRuff(geo,joints,info,support,smooth)
 const skeleton=new T.Skeleton(bones,matrices)
 mesh.bind(skeleton,new T.Matrix4())
 const actor={name,mesh,skeleton,geo,material,info,joints,order,pictures,ruff}
 actor.set=(name,p,q)=>{
  const j=joints[name]
  j.p.copy(p);j.q.copy(q);j.inverse.copy(q).invert()
  return j
 }
 actor.child=(name,localQ=Q())=>{
  const j=joints[name],par=j.parent
  return actor.set(name,j.offset.clone().applyQuaternion(par.q).add(par.p),par.q.clone().multiply(localQ))
 }
 actor.point=(name,point)=>{
  const j=joints[name]
  return point.clone().sub(j.bind).applyQuaternion(j.q).add(j.p)
 }
 actor.update=()=>{
  for(const j of order){
   const {parent,b}=j
   if(parent){
    b.position.subVectors(j.p,parent.p).applyQuaternion(parent.inverse)
    b.quaternion.multiplyQuaternions(parent.inverse,j.q)
   }else{b.position.copy(j.p);b.quaternion.copy(j.q)}
  }
  mesh.updateMatrixWorld(true);skeleton.update()
 }
 actor.destroy=()=>{mesh.removeFromParent();geo.dispose();material.dispose();skeleton.dispose();for(const t of pictures)t.dispose()}
 actor.update()
 return actor
}
export function faceAt(a,u,v,d){
 const t=a.yaw,p=a.face
 return V(p[0]+sin(t)*u-cos(t)*d,p[1]+v,p[2]+cos(t)*u+sin(t)*d)
}
