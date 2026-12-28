import * as T from './vendor/three/build/three.module.js'
import {calicoBib} from './ruff.js'
import {V,seed,sin,cos,exp,hypot,abs,PI,min,max,clamp,smooth,mix} from './rig.js'
// Fine coat fibres are rooted barycentrically in the skinned surface.
// Comb directions are defined in bind space and deform with the skeleton.
export function groom(actor,k,quality=1){
 const a=actor.info,g=actor.geo.attributes,ids=actor.geo.index.array
 const position=g.position.array,normal=g.normal.array,uv=g.uv.array,coat=g.groom.array,oc=g.color.array
 const {skinWeight,skinIndex}=g,M=actor.order.length
 const rand=seed(1951+k*2347),P=V(),N=V(),A=V(),B=V(),C=V(),axis=V(),guide=V()
 const curved=k===2,vertices=curved?5:3
 const full=Math.round([67000,62000,96100,69400][k]*quality)
 const count=full+Math.round([3010,3030,3720,3550][k]*quality),allocate=(n,kind=Float32Array)=>new kind(count*vertices*n)
 const index=curved?new Uint32Array(count*9):null
 const roots=allocate(3),Ns=allocate(3),I=allocate(4,Uint8Array),W=allocate(4),UV=allocate(2),color=allocate(3,Uint8Array)
 const hair=allocate(4),size=allocate(2),silk=allocate(2)
 const cdf=new Float32Array(ids.length/3)
 const muzzleCDF=new Float32Array(cdf.length)
 const sy0=sin(a.yaw),cy0=cos(a.yaw)
 const [mu,mv,md]=a.mouth
 const lipMask=(x,y,z)=>{
  const u=abs(x*sy0+z*cy0-mu),v=y-mv,d=z*sy0-x*cy0-md
  const fromLine=v-(a.lips?.elevation||0)+.094*smooth(.1,.843,u)
  const outside=max(smooth(.056,.36,abs(fromLine)),smooth(2.19,2.82,u))
  return smooth(3.43,2.03,u)*smooth(-3.4,-1.86,d)*smooth(.991,.295,v)*smooth(-2.7,-1.4,v)*outside
 }
 let total=0,local=0
 for(let i=0;i<ids.length;i+=3){
  A.fromArray(position,3*ids[i]);B.fromArray(position,3*ids[i+1]);C.fromArray(position,3*ids[i+2])
  const area=B.sub(A).cross(C.sub(A)).length()
  if(abs(A.y-a.face[1]-mv)<3.34&&abs(A.x-a.face[0])<10.5)local+=area*lipMask(A.x-a.face[0],A.y-a.face[1],A.z-a.face[2])
  muzzleCDF[i/3]=local
  const f=coat[4*ids[i]],tail=coat[4*ids[i]+2]
  total+=area*(.88+.4*f+.43*tail+(curved?.43*coat[4*ids[i]+1]:0))
  cdf[i/3]=total
 }
 const links=new Float32Array(M),used=new Int32Array(12)
 let j=0
 const tailGuides=a.tail.slice(1).map((p,i)=>V(...p).sub(V(...a.tail[i])).normalize())
 for(let step=0;step<count;step++){
  const detail=step>=full
  if(step===full)j=0
  const sample=detail?(step-full+rand())*local/(count-full):(step+rand())*total/full
  const fieldCDF=detail?muzzleCDF:cdf
  while(j<fieldCDF.length-1&&fieldCDF[j]<sample)j++
  const p=ids[j*3],q=ids[j*3+1],r=ids[j*3+2]
  const s=Math.sqrt(rand()),w=1-s,u=rand()*s,v=1-u-w
  const field=(arr,n,b)=>w*arr[n*p+b]+u*arr[n*q+b]+v*arr[n*r+b]
  const interpolate=(arr,l)=>{l.set(field(arr,3,0),field(arr,3,1),field(arr,3,2))}
  interpolate(position,P);interpolate(normal,N);N.normalize()
  const face=field(coat,4,0),leg=field(coat,4,1),plume=field(coat,4,2),raw=field(coat,4,3)
  const {x,y,z}=P,loft=k===2
  const away=k===1&&!a.shape&&face>.07?smooth(2.92,5.4,Math.abs(z-a.face[2]))+smooth(2.9,5.34,y-a.face[1]):1
  const cut=smooth(0,.36,raw)*clamp(away)
  const h1=sin(x*1.83+z*.72+2.7*sin(.66*y)+.49*sin(x*3.7-z*1.8))
  const h2=sin(z*2.9-y*.97+x*.63+1.5*sin(x*.724))
  const earCut=smooth(a.face[1]+2.39,a.face[1]+5.42,y)*face
  const sy=sin(a.yaw),cy=cos(a.yaw),faceH=y-a.face[1],faceU=(x-a.face[0])*sy+(z-a.face[2])*cy
  const faceD=(z-a.face[2])*sy-(x-a.face[0])*cy
  const muzzle=loft?smooth(3.04,4.94,faceD)*smooth(4.57,2.21,abs(faceU))*smooth(.49,-1.23,faceH)*smooth(-6.54,-4.25,faceH):0
  const bib=loft?smooth(-4.13,-14.81,x)*smooth(10.17,20.77,y)*smooth(a.face[1]-2.03,a.face[1]-7.4,y)*(1-.73*leg):0
  const mane=loft?smooth(-7.21,-13.14,x)*smooth(1.8,-1.97,faceH)*smooth(-11.83,-5.03,faceH)*smooth(2.64,5.58,abs(faceU)):0
  const throat=loft?smooth(-10,-15.62,x)*smooth(-3.03,-5.91,faceH)*smooth(-11.32,-7.61,faceH)*smooth(4.61,2.03,abs(faceU)):0
  const jaw=loft?smooth(1.36,3.75,faceD)*smooth(8.8,5.81,abs(faceU))*smooth(1.29,-.56,faceH)*smooth(-8.14,-5.71,faceH):0
  const chin=loft?smooth(4.03,1.54,abs(faceU))*smooth(.24,-2.95,faceH)*smooth(-10.21,-5.17,faceH):0
  const framing=loft?smooth(-8.8,-13.83,x)*smooth(3.39,-.21,faceH)*smooth(-12.67,-7.02,faceH):0
  const collar=k===1||k===3?smooth(-9.14,-15.74,x)*smooth(4.42,.86,faceD)*
   smooth(-.1,-2.96,faceH)*smooth(-14,-8.04,faceH)*smooth(-7.32,-3.58,faceD):0
  const baseLength=(a.length*raw+collar*(k===1?.64:.83)+max(1.91*bib,1.87*mane,.38*throat)+.41*bib*max(0,1-abs(z*.14)))*(1-.51*jaw)*(1-.48*chin)
  // The ruff flows into a shorter, downward-combed coat on each
  // forearm. Breeches are longest behind the stifle, above the hock.
  // Keep a short, close-growing coat over the toe pads.
  const limbs=loft?max(leg,smooth(16.2,10,y)*smooth(1.5,6.18,abs(x)))*(1-plume):0
  const foot=limbs*smooth(4.78,1.24,y)
  const hind=limbs*smooth(1.49,6.4,x)
  const rear=smooth(-.67,.55,N.x)
  const fluff=loft?smooth(4.11,10.33,y)*smooth(23.83,14.15,y)*smooth(5.83,11.67,x)*(1-plume):0
  const breeches=fluff*(.48+.52*rear)*(.91+.09*h1)
  const locks=limbs*(1-foot)*smooth(1.1,4.21,y)
  const plush=baseLength*(1-.415*foot)+locks*(.136+.417*rear+.137*hind)+1.25*breeches
  const length=loft?plush:baseLength
  const lip=detail?lipMask(x-a.face[0],faceH,z-a.face[2]):0
  const fineLength=detail?(loft?.235:.159)*lip*(.58+.66*rand())*mix(1.226,.63,smooth(-.83,.13,faceH-mv)):0
  const muzzleShort=smooth(-3.91,-1.34,faceD-md)*smooth(4.48,2.44,abs(faceU-mu))*smooth(1.28,.19,faceH-mv)*smooth(-3.56,-1.38,faceH-mv)
  const len=detail?fineLength:length*(.54+.59*rand()+.157*h1+.206*(rand()**8))*(1-(loft?.71:.36)*earCut)*(1-.87*muzzle)*(1-.81*muzzleShort)
  const back=smooth(a.back-6,a.back,y)
  guide.set(.8*(1-leg),mix(-.93,-.24,back)-leg*.46,.09*h1)
  if(face>.03){
   const ear=smooth(a.face[1]+2.26,a.face[1]+4.54,y)
   const s=sin(a.yaw),c=cos(a.yaw),dx=x-a.face[0],dz=z-a.face[2]
   const side=clamp((dx*s+dz*c)*.37,-1,1)
   const cheek=clamp((y-a.face[1]+.4)*.43,-1,1)
   guide.lerp(A.set(.38*c+.63*side*s,cheek+.26*ear,-.41*s+.57*side*c),face)
  }
  if(plume>.02){
   let j=0,d=Infinity
   for(let u=0;u<a.tail.length-1;u++){
    const [X,Y,Z]=a.tail[u],f=(x-X)**2+(y-Y)**2+(z-Z)**2
    if(f<d){d=f;j=u}
   }
   guide.lerp(tailGuides[j],plume)
   if(loft)guide.y-=.31*plume
  }
  if(limbs+fluff>.001){
   // Hairs on the toes lie over the paw instead of radiating vertically.
   const legGuide=B.set(.26+.22*rear+.125*h1,-1.09,.069*z+.095*h2)
   legGuide.lerp(A.set(-.97,-.22,.071*z),foot)
   guide.lerp(legGuide,clamp(max(limbs*.94,.85*fluff)))
  }
  if(collar>.001)guide.lerp(B.set(.88+.09*h2,-.69+.14*h1,.11*z+.19*h2),collar)
  if(bib+throat>.001)guide.lerp(B.set(.461+.24*h1,-1.04,.078*z+.14*h2),max(bib,throat))
  if(mane>.001)guide.lerp(B.set(-.13*cy+faceU*.26*sy,-.76,.02*sy+.248*faceU*cy),mane)
  if(detail){
   const side=clamp((faceU-mu)*.83,-1,1)
   const upslope=smooth(-.23,.38,faceH-mv)
   guide.set(.73*side*sy+.29*cy,-.84+upslope*.63,.73*side*cy-.29*sy)
  }
  const frizz=(loft?.105:.117)
  guide.x+=h1*.142+frizz*(2*rand()-1);guide.y+=frizz*(2*rand()-1)
  guide.z+=h2*.23+frizz*(2*rand()-1)
  guide.addScaledVector(N,-N.dot(guide)).normalize()
  guide.addScaledVector(N,(loft?.53-.103*bib+.29*mane:.36)+.194*h2+.328*rand()).normalize()
  if(detail){
   // Hairs at the symphysis must exit the moving chin, even when it
   // pitches down. Keep the fine hairs above the lip swept sideways.
   const below=smooth(-.144,-.485,faceH-mv)*smooth(2.48,1.19,abs(faceU-mu))
   const aft=smooth(-.6,-1.37,faceH-mv)
   const front=.896-.474*aft+.15*h1,side=.28*(faceU-mu)+.162*h2
   guide.lerp(B.set(side*sy-front*cy,-.224-.61*aft+.127*h2,side*cy+front*sy),below*.854).normalize()
  }
  if(loft&&limbs+fluff>.001){
   guide.y-=.26*locks+.27*breeches
   guide.x-=.39*foot
   guide.normalize()
  }
  if(loft&&max(mane,bib,throat)>.04){
   guide.y-=.18*mane+.27*bib+.31*throat
   guide.normalize()
  }
  // Skin each strand as a unit so bent wrist and ear seams cannot comb
  // a triangle into a long spike.
  let active=0
  for(let b=0;b<3;b++){
   const i=b===0?p:b===1?q:r,share=b===0?w:b===1?u:v
   for(let l=i*4;l<i*4+4;l++){
    const weight=skinWeight.array[l]*share,d=skinIndex.array[l]
    if(weight<=.000001)continue
    if(links[d]===0)used[active++]=d
    links[d]+=weight
   }
  }
  const first=step*vertices,lim=min(active,4)
  let sum=0
  for(let i=0;i<lim;i++){
   let l=i
   for(let t=i+1;t<active;t++)if(links[used[t]]>links[used[l]])l=t
   const tmp=used[i];used[i]=used[l];used[l]=tmp;sum+=links[used[i]]
  }
  const tone=.784+.219*rand()+.101*h1-.062*h2
  const width=detail?.023*(.46+.77*rand())*lip:.052*(.43+.73*rand())*cut*(1-.89*muzzle)*(1-.61*chin)*(1-.76*muzzleShort)
  const crest=smooth(a.back-11.86,a.back-2.5,y)*smooth(-17,-6,x)*smooth(19,10.2,x)*(1-plume)*.62+plume*1.04
  if(index)index.set([first,first+1,first+2,first+1,first+3,first+2,first+2,first+3,first+4],step*9)
  for(let l=0;l<vertices;l++){
   const i=first+l
   const t=l===vertices-1?1:l<2?0:.514
   const root=t*.046-.028
   roots[3*i]=x+N.x*root;roots[3*i+1]=y+N.y*root;roots[3*i+2]=z+N.z*root
   for(let m=0;m<lim;m++){I[4*i+m]=used[m];W[4*i+m]=links[used[m]]/sum}
   Ns[3*i]=N.x;Ns[3*i+1]=N.y;Ns[3*i+2]=N.z
   UV[2*i]=field(uv,2,0);UV[2*i+1]=field(uv,2,1)
   for(let h=0;h<3;h++)color[3*i+h]=min(255,field(oc,3,h)*(1+.137*t)*(tone+.078*mane+.16*throat))
   hair[i*4]=len*guide.x;hair[i*4+1]=len*guide.y;hair[i*4+2]=len*guide.z;hair[i*4+3]=t
   size[2*i]=t===1?0:(l%2?width:-width)*(1-t*.59)
   size[2*i+1]=crest*(.72+.28*h1)
   silk[2*i]=loft?clamp(max(.81*framing,.46*bib,.34*limbs,.39*breeches,.21*plume,.15))*(.66+.34*t):0
   silk[2*i+1]=loft?min(1,.18*bib+.51*mane+.38*throat+.078*locks+.12*breeches)*t:0
  }
  for(let i=0;i<active;i++)links[used[i]]=0
 }
 const geometry=new T.BufferGeometry()
 for(const [n,value,dim,normalize] of [['position',roots,3],['normal',Ns,3],['skinIndex',I,4],['skinWeight',W,4],['uv',UV,2],['color',color,3,true],['fibre',hair,4],['spread',size,2],['silk',silk,2]]){
  geometry.setAttribute(n,new T.BufferAttribute(value,dim,!!normalize))
 }
 if(index)geometry.setIndex(new T.BufferAttribute(index,1))
 const material=new T.MeshStandardMaterial({map:actor.pictures[0],vertexColors:true,side:T.DoubleSide,roughness:.922})
 const energy={value:0},breeze={value:0}
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{energy,breeze})
  s.vertexShader='varying vec2 fibreSilk;attribute vec2 silk;attribute vec4 fibre;attribute vec2 spread;uniform float energy;uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    fibreSilk=silk;
    float crest=energy*spread.y;
    float drift=.038*sin(breeze*3.5+position.x*.41+position.z*.83);
    vec3 tangent=fibre.xyz*(1.+.26*crest-.42*energy*fibreSilk.x);
    float strand=length(fibre.xyz);
    float fall=smoothstep(.88,3.7,strand);
    vec3 spike=normal*((1.82+.61*smoothstep(.5,.88,spread.y))*crest+drift)*min(1.,strand*3.0);
    // Curved ribbons on long hairs. The root exits the coat, the end
    // hangs down, the taper flexes with the same bone as the follicle.
    vec3 curve=(.42*(1.-fibre.w)*normal-vec3(0.,.135*fibre.w,0.))*strand*fall;
    curve.z+=.114*fall*sin(breeze*2.2+position.z+position.x*.81);
    vec3 wing=cross(tangent+spike,normal);
    wing*=inversesqrt(max(dot(wing,wing),.00001));
    vec3 transformed=position+fibre.w*(tangent+spike+curve)+spread.x*(1.+.48*crest)*wing;
  `)
  s.fragmentShader='varying vec2 fibreSilk;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','')).replace('#include <opaque_fragment>',`
    vec3 transmission=diffuseColor.rgb*vec3(1.066,1.053,1.08);
    outgoingLight=mix(outgoingLight,transmission,fibreSilk.x);
    outgoingLight=mix(outgoingLight,vec3(.731,.714,.687),fibreSilk.y*.604);
    #include <opaque_fragment>`)
 }
 calicoBib(material,k,a)
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.bind(actor.skeleton,new T.Matrix4());mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false
 actor.mesh.add(mesh)
 actor.fibres={mesh,energy,breeze,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
 return actor.fibres
}
