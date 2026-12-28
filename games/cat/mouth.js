import * as T from './vendor/three/build/three.module.js'
import {V,faceAt,sin,cos,PI,smooth,mix,clamp,abs,max,min,sqrt,exp} from './rig.js'
const bell=x=>exp(-x*x)

// The opening is an extension of the skinned face. Follow BOTH deformed
// edges, even at a side view or when the player interrupts a yawn.
export function palate(cat){
 const a=cat.info,head=cat.joints.Head,shape=a.lips,k=a.shape||0
 if(!shape)return {tick(){},dispose(){}}
 const {radius:R,contour:lips}=shape
 const [warm,tint,wide,asym,pigment]=[
  [.93,.918,.489,-.069,.51],[1.023,1.051,.512,.074,.74],
  [.98,1.07,.503,-.063,.66],[1.032,.971,.492,.055,.43]
 ][k]
 const width=lips.length,rows=49,across=40,along=47,ring=13,levels=9
 const teeth=[-.411,.411,-.215,.215,-.124,.124,-.041,.041,-.435,.435]
 const tongueBase=width*rows,toothBase=tongueBase+across*along
 const count=toothBase+teeth.length*ring*levels
 const pos=new Float32Array(count*3),rgb=new Float32Array(count*3),meta=new Float32Array(count*3),idx=[]
 const geo=new T.BufferGeometry(),P=new T.BufferAttribute(pos,3),C=new T.BufferAttribute(rgb,3)
 const M=new T.BufferAttribute(meta,3),N=new T.BufferAttribute(new Float32Array(count*3),3)
 const sheet=(base,w,h,wrap=false)=>{
  for(let j=0;j<h-1;j++)for(let i=0;i<w-(wrap?0:1);i++){
   const a=base+j*w+i,b=base+j*w+(i+1)%w
   idx.push(a,b,a+w,b,b+w,a+w)
  }
 }
 sheet(0,width,rows)
 sheet(tongueBase,across,along,true)
 for(let i=0;i<teeth.length;i++)sheet(toothBase+i*ring*levels,ring,levels,true)
 geo.setIndex(idx)
 for(const [name,attr] of [['position',P],['color',C],['mucosa',M],['normal',N]])geo.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false})
 // Use a local frame for fine papillae and a view-dependent moist highlight
 // for the lip margin, enamel and the curved tongue. The throat stays dark.
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 mucosa; varying vec3 labial; varying vec3 tissue; varying vec3 tongueNormal;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n labial=mvPosition.xyz; tissue=mucosa; tongueNormal=normalMatrix*normal;')
  s.fragmentShader='varying vec3 labial; varying vec3 tissue; varying vec3 tongueNormal;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 n=normalize(cross(dFdx(labial),dFdy(labial))+vec3(1e-12));
    vec3 e=normalize(-labial),l=normalize(vec3(-.61,.83,.93));
    if(dot(tongueNormal,tongueNormal)>.01)n=normalize(tongueNormal)*sign(dot(e,tongueNormal));
    vec2 uv=tissue.xy;
    vec3 d=fract(floor(uv.xyx*vec3(53.,71.,31.))*vec3(.1031,.103,.0973));
    d+=dot(d,d.yzx+33.33);
    float grain=fract((d.x+d.y)*d.z);
    float spot=pow(max(0.,dot(n,normalize(l+e))),36.);
    float shine=pow(max(0.,dot(n,normalize(vec3(.34,.67,1.4)+e))),92.);
    diffuseColor.rgb*=.79+.21*max(0.,dot(n,l))+.143*(grain-.5);
    diffuseColor.rgb+=(.215*spot+.259*shine)*tissue.z*(.36+1.34*grain);`)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.name='palate';mesh.frustumCulled=false;mesh.visible=false
 mesh.position.copy(faceAt(a,...a.mouth)).sub(head.bind)
 mesh.rotation.y=a.yaw-PI*.5
 head.b.add(mesh)
 const inverse=new T.Matrix4(),base=cat.geo.attributes.position
 const top=lips.map(()=>V()),bottom=lips.map(()=>V())
 const nearest=f=>{
  let choice=0
  for(let i=1;i<width;i++)if(abs(lips[i][0]/R-f)<abs(lips[choice][0]/R-f))choice=i
  return choice
 }
 const roots=teeth.map(nearest),center=nearest(0)
 function paint(i,x,y,z,r,g,b){P.setXYZ(i,x,y,z);C.setXYZ(i,r,g,b)}
 let prior=-1,lastLip=-1,lastPads=-1,lastCurl=-1
 function tick(d){
  const angle=d.jawOpen,curl=d.tongueRoll||0,lift=d.padLift||0
  mesh.visible=angle>.0001
  if(!mesh.visible||(abs(prior-angle)<.00002&&abs(lastLip-d.lipAngle)<.00002&&abs(lastCurl-curl)<.0002&&abs(lastPads-lift)<.00002))return
  prior=angle;lastLip=d.lipAngle;lastCurl=curl;lastPads=lift
  inverse.copy(mesh.matrixWorld).invert()
  for(let i=0;i<width;i++){
   const pt=lips[i][6]
   cat.mesh.applyBoneTransform(pt,top[i].fromBufferAttribute(base,pt)).applyMatrix4(inverse)
   cat.mesh.applyBoneTransform(pt+1,bottom[i].fromBufferAttribute(base,pt+1)).applyMatrix4(inverse)
  }
  const A=top[center],B=bottom[center]
  const gap=max(0,A.y-B.y),stretch=smooth(.16,4.89,gap),open=smooth(.04,1.05,gap)
  // Concentric rings follow the *whole* labial contour. Both halves
  // converge behind the root of the tongue. The tucked mandibular lip
  // is several centimetres behind the upper lip at maximum rotation.
  const size=R/2.45
  const pharynxY=B.y+gap*.536,pharynxZ=B.z-min(size*3.95,gap*1.47)
  for(let i=0;i<width;i++){
   const a=top[i],b=bottom[i],q=lips[i][0]/R,u=abs(q)
   const h=max(0,a.y-b.y),rim=smooth(.012,.66,h)
   const side=smooth(.43,.958,u),corner=1-rim*(1-smooth(.644,.977,u))
   const socket=bell((u-.414)*9.89)
   for(let j=0;j<rows;j++){
    const v=j/(rows-1),low=v>.5,e=low?b:a
    const f=2*min(v,1-v),disturbance=smooth(.003,.039,f)
    const lip=1-smooth(.017,.106,f),gum=bell((f-.161)*10)
    const rise=bell((f-.041)*22)*disturbance
    const ridges=low?0:bell((f-.318)*5.13)*(.56+.44*cos(95*f+7*u*u))
    const closing=1-f
    const inset=1-closing**(1+(low?.17:.91)*(1-corner))
    const z=mix(e.z,pharynxZ,inset)+rim*(.056*rise+.032*gum+.026*ridges)*disturbance
    const pad=(low?-.079:.113)*rise+.029*ridges*disturbance
    const x=e.x*(1-f*f*(1.61-.61*f))*(1-.11*corner*f*closing*4)
    const ascent=mix(f,low?f**1.22:f**2.11,1-corner)
    const y=mix(e.y,pharynxY,ascent)+rim*min(1,h*.43)*(pad+(low?.055:.387)*sin(PI*f))
    const shadow=1-.941*smooth(.07,.582,f)
    const light=shadow*(.131+.059*ridges+.008*sin(q*16.8+v*8)+(.128+.042*v)*side+.03*gum)*open
    const socketTint=socket*gum*(.23+.67*stretch)
    const edge=.045+.093*(1-pigment)+.039*cos(11*q+2.18*side)
    const r=mix(.004+.831*light+.097*socketTint,edge,lip)
    const g=mix(.0016+.242*light+.061*socketTint,.331*edge,lip)
    const blue=mix(.0028+.23*light+.052*socketTint,.351*edge,lip)
    const jx=j*width+i
    paint(jx,x,y,z,warm*r,g*tint,blue);M.setXYZ(jx,q,v,open*rim*(.32*gum+.19*rise))
   }
  }
  // The broad root rises into the throat, the centre bears on the
  // floor of the mouth, the very tip bends back after the nose lifts.
  const reach=smooth(.72,2.35,gap)
  const roll=curl*smooth(1.17,3.07,gap)
  const visible=smooth(1.31,2.88,gap)
  // Carry the tongue along a constant-length arc. With a parabolic
  // setback the centreline used to reverse before the surface could
  // follow it, leaving a flat, folded end between the lower canines.
  const turn=1.57*roll,speed=size*(4.06-1.28*(1-stretch))
  const centerline=v=>{
   const t=max(0,v-.638),angle=t*turn/.362,arc=speed*t
   const advance=angle>.0001?sin(angle)/angle:1
   const rise=angle>.0001?(1-cos(angle))/angle:angle*.5
   const h=.149+.562*(1-smooth(.205,.68,v))+.055*bell((v-.363)*6.31)+.022*smooth(.71,1.09,v)
   return [B.y+h*gap+arc*rise,B.z-3.3*size+speed*v-arc*(1-advance)]
  }
  for(let j=0;j<along;j++){
   const f=j/(along-1),cap=max(0,(f-.62)/.38)
   const v=f+.38*cap*cap*(1-cap),t=smooth(.472,.856,v)
   const [h0,z0]=centerline(v),p=centerline(v-.009),q=centerline(v+.009)
   const phi=Math.atan2(q[0]-p[0],q[1]-p[1])
   const tip=sqrt(max(0,1-(max(0,(v-.728)/.272))**2))
   const width=R*wide*(.84+.238*bell((v-.37)*4.93)+.012*roll-.065*bell((v-.691)*6.9))*tip*reach
   const r=min(.488,gap*.122)*reach*(.312+.681*(1-t)+.038*roll+.257*bell((v-.412)*5.66))*tip
   const exposure=(.064+.924*smooth(.069,.754,v))*smooth(.46,.99,visible)*(.39+.61*stretch)
   for(let i=0;i<across;i++){
    const theta=i*2*PI/across,ex=sin(theta),ey=cos(theta)
    const edge=abs(ex),topSide=smooth(-.42,.962,ey)
    const groove=bell((ex+.025*sin(v*9.17))*5.91)*(.47+.53*topSide)*(1-.41*t)
    const span=ex*width+asym*reach*sin(PI*v)*(.82+.73*roll)
    const bulge=r*ey+(.128*edge**3-.129*groove+.115*ex*sin(PI*v))*tip*tip*reach
    const floor=min(gap*.205,1.04)*reach*(1-smooth(.487,.797,v))*min(0,ey)**2
    const y=h0+bulge*cos(phi)+reach*tip*tip*roll*t*(.072*ex*ex-.057*groove+.059*ex)-floor,z=z0-bulge*sin(phi)+reach*tip*tip*(.076*ex-.092*edge**2+.024*cos(5*v))
    const tinting=exposure*max(.09,1-.78*floor)*mix(.847,.505+.584*topSide-.243*groove-.117*edge+.039*sin(ex*86+v*29),tip)
    const ii=tongueBase+j*across+i
    // The inner floor rises as the jaw closes. Return all tongue rows
    // smoothly to the throat before that floor can clip the tip.
    paint(ii,span*visible,mix(pharynxY-.26*gap,y,visible),mix(pharynxZ-.09,z,visible),(.013+.655*tinting)*warm,.003+.239*tint*tinting,.007+.238*tinting)
    M.setXYZ(ii,ex*tip,v,exposure*(.43+.25*edge*tip))
   }
  }
  // Centre differences around each closed ring keep highlights continuous
  // through the curl. The last ring converges to one shared rounded pole.
  const end=toothBase-across
  for(let i=tongueBase;i<end;i++){
   const k=(i-tongueBase)%across
   const l=3*(k?i-1:i+across-1),r=3*(k===across-1?i+1-across:i+1)
   const lo=3*max(i-across,tongueBase+k),hi=3*(i+across)
   const x=pos[r]-pos[l],y=pos[r+1]-pos[l+1],z=pos[r+2]-pos[l+2]
   const u=pos[hi]-pos[lo],v=pos[hi+1]-pos[lo+1],w=pos[hi+2]-pos[lo+2]
   const a=v*z-w*y,b=w*x-u*z,c=u*y-v*x,len=max(.0000001,sqrt(a*a+b*b+c*c))
   N.setXYZ(i,a/len,b/len,c/len)
  }
  const [h,z]=centerline(1),[h1,z1]=centerline(.999),len=max(.00001,sqrt((h-h1)**2+(z-z1)**2))
  for(let i=end;i<toothBase;i++)N.setXYZ(i,0,(h-h1)/len,(z-z1)/len)
  N.needsUpdate=true
  // Keep short enamel crowns partly inside the gingival margin. The
  // lower pair follows the backward arc of the mandible.
  for(let i=0;i<roots.length;i++){
   const low=i>=8,canine=i<2||low,pt=roots[i]
   const p=low?bottom[pt]:top[pt],length=max(0,top[pt].y-bottom[pt].y)
   const exposed=canine?smooth(low?1.65:.92,low?3.38:3.91,length):smooth(1.43,3.85,length)
   const h=min(length*.28,(canine?(low?.513:.698):.102)*exposed)
   const socket=(low?.075:.111)*exposed
   for(let j=0;j<levels;j++)for(let l=0;l<ring;l++){
    const v=j/(levels-1),theta=l*2*PI/ring
    const r=(canine?(low?.121:.153):.089)*([.74,1,1,.947,.839,.687,.497,.282,.018][j]+(canine?0:.24*sin(PI*v)))*exposed
    const x=p.x*(1-(low?-.043:.063)*v*v)+r*cos(theta)
    const y=p.y+(low?1:-1)*(-.12*exposed+socket+h*v)
    const z=p.z+(-.142-(canine?0:.013)+(low?.12:-.199)*v*v)*exposed+.86*sin(theta)*r
    const ivory=exposed*(.128+.511*v+.182*cos(theta-1.41))*(canine?1:.49)
    const ii=toothBase+i*ring*levels+j*ring+l
    paint(ii,x,y,z,.024+.815*ivory,.009+.69*ivory,.008+.591*ivory)
    M.setXYZ(ii,theta,v,exposed*.616)
   }
  }
  P.needsUpdate=C.needsUpdate=M.needsUpdate=true
 }
 return {tick,mesh,lips,rows,across,along,tongueBase,toothBase,
  dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}}
}

