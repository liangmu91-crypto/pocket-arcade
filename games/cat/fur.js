import * as T from './vendor/three/build/three.module.js'
import {coatColour} from './ruff.js'
import {V,seed,sin,cos,exp,hypot,abs,PI,min,max,clamp,smooth,mix} from './rig.js'
// Fine coat fibres are rooted barycentrically in the skinned surface.
// Comb directions are defined in bind space and deform with the skeleton.
export function groom(actor,k,quality=1){
 const a=actor.info,g=actor.geo.attributes,ids=actor.geo.index.array
 const position=g.position.array,normal=g.normal.array,uv=g.uv.array,coat=g.groom.array,oc=g.color.array
 const {skinWeight,skinIndex}=g,M=actor.order.length
 const rand=seed(1951+k*2347),P=V(),N=V(),A=V(),B=V(),C=V(),axis=V(),guide=V()
 const curved=k===2,vertices=curved?5:3
 const full=Math.round([67000,62000,104800,69400][k]*quality)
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
  const chest=curved?smooth(-11,-15,A.x)*smooth(16.2,21.5,A.y)*smooth(26.5,24,A.y):0
  total+=area*(.88+.4*f+.43*tail+(curved?.71*coat[4*ids[i]+1]+1.65*chest:0))
  cdf[i/3]=total
 }
 const links=new Float32Array(M),used=new Int32Array(12)
 let j=0
 const tailGuides=a.tail.slice(1).map((p,i)=>V(...p).sub(V(...a.tail[i])).normalize())
 // The two hocks sweep back at quite different angles. Measure the
 // individual bind chains, then interpolate across the wrist and elbow.
 const legAxes=curved?a.legs.map(chain=>chain.slice(1).map((p,i)=>V(...p).sub(V(...chain[i])).normalize())):null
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
  const baseLength=(a.length*raw+collar*(k===1?.64:.83)+max(1.05*bib,.95*mane,.34*throat)+.2*bib*max(0,1-abs(z*.14)))*(1-.46*jaw)*(1-.42*chin)
  // The ruff flows into a shorter, downward-combed coat on each
  // forearm. Breeches are longest behind the stifle, above the hock.
  // Keep a short, close-growing coat over the toe pads.
  const limbs=loft?max(leg,smooth(16.2,10,y)*smooth(1.5,6.18,abs(x)))*(1-plume):0
  const foot=limbs*smooth(4.78,1.24,y)
  const hind=limbs*smooth(1.49,6.4,x)
  const rear=smooth(-.67,.55,N.x)
  const fluff=loft?smooth(4.11,10.33,y)*smooth(23.83,14.15,y)*smooth(5.83,11.67,x)*(1-plume):0
  const breeches=fluff*(.48+.52*rear)*(.91+.09*h1)*smooth(4.8,11.6,y)
  const locks=limbs*(1-foot)*smooth(1.1,4.21,y)
  const limbId=(x>0?2:0)+(z>0?0:1)
  const hock=loft?a.legs[limbId][2][1]:4
  const stem=loft?smooth(2.14,hock+1.75,y)*smooth(21.5,14.3,y)*limbs:0
  const fringeBack=stem*(.28+.72*rear)*smooth(3.5,10.2,y)
  const sleeve=loft?limbs*smooth(1.65,4.82,y)*smooth(19.2,12.4,y):0
  const tuft=loft?sin(x*2.06+z*1.39+y*.83+.5*sin(2.43*z-.64*y)):0
  // A semi-long coat parts along the spine and hangs off the flanks.
  // Neighbouring hairs share a comb and length wave, not just noise.
  const sideFall=loft?smooth(1.47,6.4,abs(z))*smooth(-13,-5,x)*smooth(18.9,11.8,x)*(1-face)*(1-plume)*(1-leg):0
  const fringe=loft?smooth(21,13.4,y)*smooth(5,10,y)*smooth(-13,-6,x)*smooth(15,7.4,x)*(1-leg):0
  const fan=loft?smooth(-6,-14.2,x)*smooth(-3.16,-6.02,faceH)*smooth(10.1,17.45,y)*(1-.74*leg):0
  const cheekFall=loft?framing*smooth(2.41,5.01,abs(faceU))*smooth(4.24,1.32,faceD)*smooth(-8.1,-4.1,faceH):0
  const down=loft?smooth(10.6,16.8,y)*smooth(26.41,23.31,y)*smooth(-6.9,-14.8,x)*(1-.54*leg):0
  const fanning=loft?smooth(-7.3,-11.5,x)*smooth(-12.18,-5.67,faceH)*smooth(1.22,-2.4,faceH)*smooth(2.54,5.73,abs(faceU)):0
  const brow=loft?smooth(1.52,3.96,faceD)*smooth(-1,.83,faceH)*smooth(4.92,2.6,faceH):0
  const earDown=loft?earCut*smooth(2.79,3.87,abs(faceU))*smooth(6.83,4.01,abs(faceU))*smooth(7.6,4.6,faceH)*smooth(-.74,.96,faceD):0
  const cascade=loft?smooth(-11.2,-7.5,faceH)*smooth(-3.97,-5.88,faceH)*smooth(-9.2,-14.6,x)*smooth(7.16,3.89,abs(faceU)):0
  const tangles=loft?sin(.88*x+.53*z+.69*y+.83*sin(1.24*z+.4*y)):0
  const flow=loft?sin(x*2.15+y*.78+z*1.45+.64*sin(x*.86-y*.36)):0
  const tip=loft?plume*smooth(26.41,33.1,x):0
  const legHair=.22*foot*smooth(.17,1.64,y)+sleeve*(.365+.21*rear)+stem*(.27+.09*hind)+fringeBack*(.78+.13*hind)
  const plush=baseLength*(1-.24*foot-.22*plume-.06*bib)+legHair*(1+.18*tuft)+.82*breeches+
   .68*sideFall+.72*fringe+.28*fan+.26*cheekFall+plume*(.68+.46*tip)+.58*down+.48*fanning+.95*earDown
  const length=loft?(plush*(1+.1*tangles*max(down,sideFall,fanning,stem))+.42*cascade)*(1-.76*brow):baseLength
  const lip=detail?lipMask(x-a.face[0],faceH,z-a.face[2]):0
  const fineLength=detail?(loft?.235:.159)*lip*(.58+.66*rand())*mix(1.226,.63,smooth(-.83,.13,faceH-mv)):0
  const muzzleShort=smooth(-3.91,-1.34,faceD-md)*smooth(4.48,2.44,abs(faceU-mu))*smooth(1.28,.19,faceH-mv)*smooth(-3.56,-1.38,faceH-mv)
  const variety=detail?0:loft?.695+.333*rand()+.058*h1+.097*flow+.169*(rand()**9):.54+.59*rand()+.157*h1+.206*(rand()**8)
  const len=detail?fineLength:length*variety*(1-(loft?.52:.36)*earCut+.32*earDown)*(1-.87*muzzle)*(1-.81*muzzleShort)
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
   if(loft)guide.y-=(.28-.19*tip)*plume
  }
  if(limbs+fluff>.001){
   // Hairs on the toes lie over the paw instead of radiating vertically.
   const axis=legAxes[limbId]
   const legGuide=B.copy(axis[2]).lerp(axis[1],smooth(hock-1.86,hock+2.81,y))
   legGuide.lerp(axis[0],smooth(a.legs[limbId][1][1]-2.61,17.41,y))
   legGuide.x+=.16+.29*rear+.14*tuft
   legGuide.y-=.13
   legGuide.z+=.033*z+.127*h2+.082*tuft
   legGuide.lerp(axis[3],foot)
   guide.lerp(legGuide,clamp(max(limbs*.98,.79*fluff)))
  }
  if(collar>.001)guide.lerp(B.set(.88+.09*h2,-.69+.14*h1,.11*z+.19*h2),collar)
  if(sideFall+fringe>.001)guide.lerp(B.set(.82+.18*flow,-.92,.05*z+.08*h2),max(sideFall,fringe))
  if(bib+throat+fan>.001)guide.lerp(B.set(.38+.36*smooth(-17,-8,x)+.1*flow,-.96,.12*z+.07*h2),max(bib,throat,fan))
  if(mane+cheekFall>.001)guide.lerp(B.set(.58*cy+faceU*.29*sy,-.68+.28*cheekFall,-.58*sy+.27*faceU*cy),max(mane,cheekFall))
  if(down>.01)guide.lerp(B.set(.34+.16*flow,-.94,.11*z+.09*h1),down)
  if(fanning>.01)guide.lerp(B.set(.56*cy+faceU*.24*sy,-.74,-.56*sy+.23*faceU*cy),fanning)
  if(earDown>.02)guide.lerp(B.set(-.62*cy-.18*faceU*sy,.62+.34*h1,.62*sy-.18*faceU*cy),min(1,earDown*1.35))
  if(detail){
   const side=clamp((faceU-mu)*.83,-1,1)
   const upslope=smooth(-.23,.38,faceH-mv)
   guide.set(.73*side*sy+.29*cy,-.84+upslope*.63,.73*side*cy-.29*sy)
  }
  const frizz=(loft?.061:.117)
  guide.x+=h1*(loft?.066:.142)+frizz*(2*rand()-1);guide.y+=frizz*(2*rand()-1)
  guide.z+=h2*(loft?.097:.23)+frizz*(2*rand()-1)
  guide.addScaledVector(N,-N.dot(guide)).normalize()
  const lift=loft?.334+.237*down+.152*fanning+.092*plume-.135*tip+.128*flow+.104*sleeve+.187*rand():.36+.194*h2+.328*rand()
  guide.addScaledVector(N,lift).normalize()
  if(detail){
   // Hairs at the symphysis must exit the moving chin, even when it
   // pitches down. Keep the fine hairs above the lip swept sideways.
   const below=smooth(-.144,-.485,faceH-mv)*smooth(2.48,1.19,abs(faceU-mu))
   const aft=smooth(-.6,-1.37,faceH-mv)
   const front=.896-.474*aft+.15*h1,side=.28*(faceU-mu)+.162*h2
   guide.lerp(B.set(side*sy-front*cy,-.224-.61*aft+.127*h2,side*cy+front*sy),below*.854).normalize()
  }
  if(loft&&limbs+fluff>.001){
   guide.y-=.143*locks+.18*breeches
   guide.x-=.27*foot
   guide.normalize()
  }
  if(loft&&max(mane,bib,throat)>.04){
   guide.y-=.12*mane+.19*bib+.22*throat
   guide.normalize()
  }
  if(!detail&&max(down,fanning)>.001){
   const c=max(down,fanning),flank=clamp((z-.97)*.17,-1,1)
   const cross=clamp(faceU*.22,-1,1)*fanning
   const dir=B.set(.18+.36*cross+.12*flow,-1.02,.32*flank+.28*cross+.08*h2).normalize()
   guide.lerp(dir,.42*c).normalize()
  }
  if(!detail&&cascade>.001){
   const dir=B.set(.14*cy+.12*faceU*sy+.08*flow,-1.04,-.14*sy+.14*faceU*cy+.08*tangles).normalize()
   guide.lerp(dir,.52*cascade).normalize()
   guide.addScaledVector(N,max(0,.16-N.dot(guide))*cascade).normalize()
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
  const tone=loft?.836+.169*rand()+.049*h1-.037*h2+.042*flow+sleeve*(.065*tuft-.052):.784+.219*rand()+.101*h1-.062*h2
  const width=detail?.023*(.46+.77*rand())*lip:.052*(.43+.73*rand())*max(cut,earDown,cascade)*(1-.89*muzzle)*(1-.61*chin*(1-cascade))*(1-.76*muzzleShort)
  const crest=smooth(a.back-11.86,a.back-2.5,y)*smooth(-17,-6,x)*smooth(19,10.2,x)*(1-plume)*.62+plume*1.04
  const pale=loft?(1-smooth(.01,.36,face))*(1-smooth(.01,.35,plume)):0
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
   // The base lifts out of the coat. Gravity bends the free end,
   // especially under the breast, on the trousers and beneath the tail.
   const bend=loft?(.5-t)*flow*.147*min(1,len*.59):0
   hair[i*4]=len*(guide.x+bend);hair[i*4+1]=len*(guide.y-(.13*plume+.16*fan+.16*sideFall+.09*breeches)*t);hair[i*4+2]=len*(guide.z+bend*.65);hair[i*4+3]=t
   size[2*i]=t===1?0:(l%2?width:-width)*(1-t*.59)
   size[2*i+1]=crest*(.72+.28*h1)
   silk[2*i]=loft?clamp(max(.26*framing,.22*fan,.16*limbs+.06*hind,.18*breeches,.12*plume,.34*brow,.08))*(.66+.34*t):0
   silk[2*i+1]=loft?min(1,.18*fan+.22*mane+.22*throat+.14*locks+.08*foot+.14*breeches+.16*fringe+.06*pale+.18*down+.24*fanning+earDown*.72+.28*chin)*t:0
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
    vec3 transmission=diffuseColor.rgb*vec3(1.04,1.04,1.06);
    outgoingLight=mix(outgoingLight,transmission,fibreSilk.x);
    outgoingLight=mix(outgoingLight,vec3(.78,.785,.80),fibreSilk.y*.28);
    #include <opaque_fragment>`)
  if(curved){
   // UV islands have dark padding. Clamp near-black padded texels across
   // the whole Ragdoll (including forehead/crown) and keep pale body/legs clean.
   s.vertexShader='varying float paleRoot;\n'+s.vertexShader.replace('#include <project_vertex>',`
    paleRoot=smoothstep(-13.,-8.,position.x)*(1.-smoothstep(14.6,19.8,position.x)*smoothstep(22.,28.,position.y));
    #include <project_vertex>`)
   s.fragmentShader='varying float paleRoot;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float rootLum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
    float padMask=1.-smoothstep(.04,.16,rootLum);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.286,.305),padMask*.95);
    diffuseColor.rgb=max(diffuseColor.rgb,vec3(.23,.235,.25)*paleRoot);`)
  }
 }
 coatColour(material,k,a)
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.bind(actor.skeleton,new T.Matrix4());mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false
 actor.mesh.add(mesh)
 actor.fibres={mesh,energy,breeze,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
 return actor.fibres
}
