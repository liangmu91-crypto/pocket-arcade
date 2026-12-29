import * as T from './vendor/three/build/three.module.js'
import {coatColour} from './ruff.js'
import {palate} from './mouth.js'
import {V,Q,sin,cos,PI,abs,exp,mix,power,smooth,min,max,clamp,seed,faceAt,surface} from './rig.js'
const coatLid=[[0x9a784e,0xb69768],[0x292221,0xbe763f],[0x30221f,0x302324],[0xd69256,0xd38c4f]]
const colour=[0x858e57,0x9b864c,0x60859e,0x9f713a]
const shading=`
 varying vec3 furPoint;
 varying vec3 localFace;
 varying vec3 catWorld;
 uniform sampler2D faceAtlas;
 uniform sampler2D lidAtlas;
 uniform vec2 cell;
 uniform vec4 eyeL;
 uniform vec4 eyeR;
 uniform vec3 skinL;
 uniform vec3 skinR;
 uniform vec3 irisTint;
 uniform vec3 noseCentre;
 uniform vec3 jawCentre;
 uniform mat4 toMouth;
 uniform vec3 eyeAim;
 uniform vec3 eyelids;
 uniform float excited;
 uniform float muzzleStretch;
 uniform vec3 handPoint;
 uniform float portraitWeight;
 uniform vec2 temple;
 uniform float opening;
 uniform float fitted;
 uniform float longhair;
 float lidArea=0.;
 vec3 lidDiffuse;
 float grain(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float fall(float x,float start,float end){return 1.-smoothstep(start,end,x);}
 vec3 eye(vec3 surface,vec4 socket,vec3 skin,float dir,float blink){
   vec2 p=(localFace.xy-socket.xy)/socket.zw;
   p.y-=.174*dir*p.x;
   float x=p.x;
   float y=p.y;
   float r=length(p);
   float within=fall(r,1.044+.264*blink,1.351+.534*blink)*smoothstep(1.94,3.3,localFace.z);
   if(within<.003)return surface;
   // The outer and inner canthi stay in place. The heavier top lid
   // closes most of the aperture, the lower lid rises to meet it.
   float span=pow(max(.00001,1.-x*x),.669);
   float seam=-.253+.208*x*dir-.082*x*x;
   float top=mix(span*opening*(.816+.083*excited),seam,blink);
   float bottom=mix(-.886*span*opening,seam,blink);
   float e=min(top-y,y-bottom);
   float fibres=grain(floor(localFace.xy*vec2(32.,73.)+floor(y*26.)*vec2(.4,0.)));
   float highlight=.23*fall(abs(y-top-.13),.03,.18);
   float slide=y>seam?top-seam:bottom-seam;
   float taper=fall(r,1.06,1.77);
   vec2 src=localFace.xy-vec2(0.,slide*socket.w*taper);
   vec2 lookup=cell+vec2(.25)+src*vec2(.043526786,-.087053571);
   vec3 lidTex=texture2D(lidAtlas,lookup).rgb;
   vec3 lid=mix(lidTex,skin,.028)*(.786+.107*fibres+.41*highlight*(1.-blink));
   lid*=1.-.41*fall(abs(y-top),.019,.122)*(1.-blink);
   lid*=1.-.21*fall(abs(y-bottom),.006,.069)*(1.-blink);
   float cut=smoothstep(-.042,.041,e)*fall(abs(x),.94,1.01)*fall(blink,.887,1.);
   vec2 uv=vec2((p.x-eyeAim.x*.247)*1.035,(p.y-eyeAim.y*.21)*.888);
   float rot=atan(uv.y,uv.x),dist=length(uv);
   float streak=sin(rot*79.+.53*sin(rot*25.)+sin(dist*11.+1.1*rot));
   float stripe=sin(rot*127.+2.*sin(dist*5.+3.*rot));
   vec3 iris=irisTint*(.95+.133*streak+.098*stripe+.15*fibres+.2*abs(uv.x));
   float limbus=fall(length(vec2(p.x,p.y*1.07/opening)),.651,.988);
   vec2 radial=normalize(uv+vec2(.00001))*(.684+.09*clamp(dist,0.,1.));
   vec2 irisCoord=socket.xy+vec2(radial.x,radial.y*.89+radial.x*.14*dir)*socket.zw;
   vec3 rimSource=texture2D(faceAtlas,cell+vec2(.25)+irisCoord*vec2(.029017857,-.029017857)).rgb;
   iris=mix(iris,rimSource,.53)*mix(.082,1.,limbus)*(1.05-.39*y);
   iris+=irisTint*.138*fall(abs(dist-.5),.0,.18);
   vec2 rr=uv/vec2(.341+.261*eyeAim.z+.115*excited,.682*opening+.09*excited);
   float aperture=length(rr);
   vec3 globe=mix(vec3(.005,.007,.009),iris,smoothstep(.915,1.043,aperture));
   globe*=.39+.68*smoothstep(.02,.49,e);
   vec2 win=p-vec2(-.208+.082*eyeAim.x,.31+.036*eyeAim.y);
   float ref=fall(length(win*vec2(1.,.79)),.047,.164)+.54*fall(length(win-vec2(.177,-.066)),.026,.063);
   globe+=vec3(.023,.043,.064)*smoothstep(-.08,.42,y)*limbus+ref*vec3(.88,.919,.923);
   vec3 result=mix(lid,globe,cut);
   float smoothPad=within*fall(r,.98,1.65)*smoothstep(.18,.84,blink);
   lidArea=max(lidArea,smoothPad);
   return mix(surface,result,within);
 }
 // The three fitted skulls have measured, separate orbital maps. Keep
 // the lacquered lid margin and tear ducts fixed. The pigmented disc
 // rotates below them and the upper lid casts a moving occlusion band.
 vec3 orbit(vec3 coat,vec4 socket,float side,float blink){
   vec2 q=(localFace.xy-socket.xy)/socket.zw;
   // Ragdoll: soften the inner canthus and round the open lid. Sample
   // the same atlas as before so the natural reflections follow the gaze.
   q.y+=longhair*(.095*q.x*side-.085*q.y);
   q.x*=1.-.08*longhair;
   float d=length(q);
   if(d>2.12||localFace.z<2.28)return coat;
   float X=q.x*side;
   float Y=q.y-.115*X;
   float span=pow(max(.0001,1.-X*X*.866),.64);
   float seam=-.244+.214*X-.102*X*X;
   float tension=clamp(blink+.012,0.,1.);
   float offset=mix(.032,-.061,X);
   float top=mix(1.09*span+offset+.047, seam,tension);
   float bottom=mix(-1.09*span+offset-.071, seam,tension);
   float along=length(vec2(X,.935*Y));
   float roll=fall(along,.53,.994);
   vec2 aim=vec2(eyeAim.x*.243-.018*side,eyeAim.y*.187);
   vec2 disc=q-roll*aim;
   disc*=1.-.128*longhair*fall(length(disc),.32,.93);
   disc*=vec2(1.-roll*(.24*(eyeAim.z-.44)+.28*excited),1.-roll*.035*excited);
   vec2 openCoord=socket.xy+socket.zw*disc;
   vec3 wet=texture2D(faceAtlas,cell+vec2(.25)+openCoord*vec2(.029017857,-.029017857)).rgb;
   float irisBlue=longhair*roll*smoothstep(.025,.11,wet.b)*fall(min(wet.r,wet.g),.56,.86);
   wet=mix(wet,wet*vec3(.76,1.06,1.34)+vec3(.0,.022,.056),irisBlue*.88);
   // The catchlight in the measured iris stays soft, without a second
   // specular spot being applied by the rough fur material.
   float margin=min(top-Y,Y-bottom);
   wet*=1.-.38*fall(margin,.016,.19)*smoothstep(.025,.36,tension);
   float slide=Y>seam?top-seam:bottom-seam;
   float carry=slide*socket.w*fall(along,.77,1.67);
   vec2 lidCoord=localFace.xy-vec2(0.,carry);
   lidCoord.y+=longhair*socket.w*.095*X;
   vec3 lid=texture2D(lidAtlas,cell+vec2(.25)+lidCoord*vec2(.043526786,-.087053571)).rgb;
   float occ=fall(margin,-.063,.045)*smoothstep(.018,.204,tension);
   float hood=mix(fall(along,.981,1.34),fall(along,1.18,1.83),tension);
   occ=mix(occ,1.,smoothstep(.866,.988,tension));
   float edge=fall(abs(Y-top),.007,.074);
   lid*=1.-.47*edge*(1.-tension)*fall(abs(X),.82,1.05);
   vec3 shade=mix(wet,lid,occ*hood);
   float f=fall(along,1.23,1.89)*smoothstep(2.32,3.64,localFace.z);
   lidArea=max(lidArea,f*mix(.89,.58,occ));
   return mix(coat,shade,f);
 }
 vec3 expressive(vec3 original){
  vec3 base=original;
  // The head can turn over the breast while the latter stays with the
  // planted front feet. Continue the white undercoat across that flexion
  // so a part in the long guard hairs reveals more fur, not bare skin.
  if(longhair>.5 && furPoint.x<-10. && localFace.y< -4.3){
   float bib=fall(furPoint.x,-15.9,-10.)*smoothstep(16.6,20.9,furPoint.y)
     *fall(localFace.y,-6.14,-4.3)*fall(abs(localFace.x),4.25,7.12);
   float along=furPoint.y+sin(furPoint.z*1.32)*.41;
   float lock=furPoint.x+.35*furPoint.z+.14*along+.07*sin(along*1.41+furPoint.x);
   float tufts=grain(floor(vec2(lock*32.,along*1.67)));
   float fine=grain(floor(vec2((lock+.041*along)*64.,along*7.3)));
   base=mix(base,vec3(.74,.76,.775)*(.86+.17*tufts+.103*fine),.84*bib);
   lidArea=max(lidArea,.38*bib);
  }
  if(portraitWeight>.001&&localFace.z>-1.65&&abs(localFace.x)<8.2&&abs(localFace.y)<8.3){
    vec2 p=localFace.xy;
    vec2 uv=cell+vec2(.25)+p*vec2(.029017857,-.029017857);
    vec3 coat=texture2D(faceAtlas,uv).rgb;
    if(longhair>.5){
     float bridge=1.52-.40*p.y+.44*max(0.,-p.y);
     float edge=abs(p.x)+.048*sin(26.*p.x+11.*p.y)+.038*sin(17.*p.x-15.*p.y);
     float blaze=fall(edge,bridge-.20,bridge+.22)*smoothstep(-3.0,-1.8,p.y)*fall(p.y,2.85,3.6);
     coat=mix(coat,vec3(.75,.755,.765)+.18*coat,blaze*.82);
     float pink=fall(length((localFace-noseCentre)*vec3(1.,1.35,1.)),.35,.90);
     coat=mix(coat,coat*vec3(1.12,.86,.88)+vec3(.08,.01,.02),pink*.85);
    }
    float ear=smoothstep(2.6,4.24,p.y)*smoothstep(2.6,4.56,abs(p.x));
    float front=smoothstep(mix(.43,-1.55,ear),mix(3.41,1.54,ear),localFace.z);
    float margin=fall(abs(p.x),temple.x,temple.y)*smoothstep(-6.65,-3.26,p.y)*fall(p.y,5.19+1.53*ear,7.48+ear);
    float reveal=portraitWeight*front*margin;
    base=mix(original,coat*mix(.934,1.,fitted),reveal);
    float white=longhair*fall(abs(p.x),1.3,4.9)*fall(p.y,-5.8,-2.8)*front;
    base=mix(base,base*.34+vec3(.49,.495,.505),white*.82);
    lidArea=max(lidArea,white*.14);
    if(fitted>.5)lidArea=max(lidArea,.25*reveal*fall(p.y,1.71,4.26));
  }
  if(localFace.z>1.8&&abs(localFace.y)<2.4){
   if(fitted>.5){
    base=orbit(base,eyeL,-1.,eyelids.x);
    base=orbit(base,eyeR,1.,eyelids.y);
   }else{
    base=eye(base,eyeL,skinL,-1.,eyelids.x);
    base=eye(base,eyeR,skinR,1.,eyelids.y);
   }
  }
  if(localFace.z>3.1){
   vec2 jaw=localFace.xy-jawCentre.xy;
   float nose=fall(length((localFace-noseCentre)*vec3(1.21,1.64,1.32)),.61,.96);
   base+=vec3(.051,.031,.025)*nose*fall(abs(jaw.x+.134),.04,.28);
   // The whisker cushion and chin pull a short patch of skin over
   // several cm during a yawn. Keep its comb frequency in the moving
   // head frame, softening the stretched undercoat near the corners.
   float spread=muzzleStretch*smoothstep(-3.44,-1.21,localFace.z-jawCentre.z)
    *fall(abs(jaw.x),2.76,4.04)*fall(jaw.y,.14,1.093)*smoothstep(-2.38,-1.08,jaw.y);
   if(spread>.001){
    vec3 loc=(toMouth*vec4(catWorld,1.)).xyz;
    float u=abs(loc.x),distanceToNose=length(loc.yz*vec2(.87,.73));
    float fold=smoothstep(.76,1.92,distanceToNose);
    vec2 strand=vec2(.36*u-loc.z,-.164*u+loc.y-.26*loc.z);
    strand.y+=.034*sin(strand.x*2.16+strand.y*6.8)+.004*cos(strand.x*23.6);
    float fibre=grain(floor(strand*vec2(6.9,40.1)));
    float tips=grain(floor(strand*vec2(18.8,51.1)+vec2(1.5,2.67)));
    float light=.86+fibre*.15+.138*tips;
    float stubble=fold*(.45+.18*fall(abs(jaw.y),.16,.45));
    vec3 down=vec3(.591,.55,.496)+longhair*vec3(.066,.125,.209);
    vec3 roots=mix(base,down,stubble);
    float around=fall(abs(jaw.y+.16),.013,.248)*smoothstep(1.19,1.86,u);
    base=mix(base,roots*light*(1.-.41*around),spread);
    lidArea=max(lidArea,.29*spread*fold);
   }
   // Soft occlusion on the short fur that rolls into the lip fold.
   float rim=fall(abs(jaw.y+.12-.137*fall(abs(jaw.x),.016,.91)),.008,.41)
     *fall(abs(jaw.x),1.39,2.18)*smoothstep(-1.64,-.24,localFace.z-jawCentre.z);
   base*=1.-vec3(.31,.41,.38)*rim*muzzleStretch;
  }
  return base;
 }
`
function whiskers(cat,k){
 const a=cat.info,random=seed(357+k*369),v=[],c=[],idx=[]
 for(let side of [-1,1])for(let i=0;i<16;i++){
  const brow=i>12
  const [u,h,z]=brow?a.eyes[side>0?1:0]:a.nose
  const q=brow?i-13:i
  const startU=u+side*((brow?.12:1.24)+.89*random())
  const startV=h+(brow?.79+.28*random():-.59+.79*random())
  const startZ=z-(brow?.64:.98)+.27*random()
  const length=brow?1.58+random()*1.87:4.14+random()*3.25
  const lift=brow?2.9+.81*random():1.34-3.51*(q/12)+.39*(random()-.5)
  const at=v.length/3
  for(let j=0;j<=9;j++){
   const l=j/9
   const p=faceAt(a,startU+side*length*l,startV+lift*l+.42*Math.sin(l*PI)-.72*l*l,startZ+(.54+random()*.024)*sin(PI*l)+l*(brow?-.1:1.31))
   p.sub(cat.joints.Head.bind)
   const w=(brow?.022:.032)*(1.08-.96*l)*(k?.816:1)
   v.push(p.x,p.y-w,p.z,p.x,p.y+w,p.z)
   const shade=(q%4===1?.36:.99)*(k&&brow?.55:1)
   c.push(shade,shade*.961,shade*.904,shade,shade*.961,shade*.904)
   if(j){const t=at+j*2;idx.push(t-2,t-1,t,t,t-1,t+1)}
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(idx)
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.51,depthWrite:false})
 const mesh=new T.Mesh(geo,mat)
 // The outer rows sweep back before the jaw is fully open. Keep the
 // whisker roots in the pads and move the tips through a larger arc.
 const P=geo.attributes.position
 let last=0
 mesh.fan=(opening,roll)=>{
  const amount=opening+.2*roll
  if(amount===0&&last===0)return
  last=amount
  for(let i=0;i<P.count;i++){
   const strand=Math.floor(i/20),row=strand%16
   if(row>12)continue
   const u=(i%20>>1)/9,t=u*(.62+.38*u)
   const side=strand<16?-1:1
   const sweep=-.33*opening-t*(.57*opening+.38*roll)
   const rise=((.92-.102*row)*t+.581-.015*row)*opening+.37*t*roll
   const lateral=side*(.344+.39*t)*amount
   P.setXYZ(i,v[i*3]-cos(a.yaw)*sweep+sin(a.yaw)*lateral,
     v[i*3+1]+rise,v[i*3+2]+sin(a.yaw)*sweep+cos(a.yaw)*lateral)
  }
  P.needsUpdate=true
 }
 cat.joints.Head.b.add(mesh)
 return mesh
}
export function expression(cat,k,photo,lid){
 const a=cat.info,whisks=whiskers(cat,k),mouth=palate(cat)
 const left=a.eyes[0],right=a.eyes[1]
 const map=surface(photo),lidTex=surface(lid)
 const U={longhair:k===2?1:0,lidAtlas:lidTex,faceAtlas:map,cell:new T.Vector2((k%2)*.5,Math.floor(k/2)*.5),eyeL:new T.Vector4(left[0],left[1],left[3],left[4]),eyeR:new T.Vector4(right[0],right[1],right[3],right[4]),
  skinL:new T.Color(coatLid[k][0]),skinR:new T.Color(coatLid[k][1]),irisTint:new T.Color(a.eyeHue||colour[k]),
  eyeAim:V(0,0,.36),eyelids:V(),noseCentre:V(...a.nose),jawCentre:V(...a.mouth),toMouth:new T.Matrix4(),excited:0,muzzleStretch:0,
  fitted:k>0?1:0,opening:[.995,1.01,1.07,.99][k],portraitWeight:[.14,.97,.98,.96][k],temple:new T.Vector2(...[[4.4,6.2],[3.68,5.82],[4.63,7.21],[4.72,7.18]][k]),handPoint:V(108,110,106),faceOrigin:V(...a.face),faceXZ:V(sin(a.yaw),0,cos(a.yaw))}
 const uniforms={}
 for(let key in U)uniforms[key]={value:U[key]}
 const mat=cat.material
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='varying vec3 localFace;varying vec3 furPoint;varying vec3 catWorld;uniform vec3 faceOrigin;uniform vec3 faceXZ;\n'+s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    furPoint=position;
    vec3 delta=position-faceOrigin;
    localFace=vec3(dot(faceXZ,delta),delta.y,delta.z*faceXZ.x-delta.x*faceXZ.z);
    catWorld=transformed;
  `)
  s.fragmentShader=shading+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=expressive(diffuseColor.rgb);lidDiffuse=diffuseColor.rgb;
    vec3 dd=handPoint-catWorld;
    float shade=exp(-dot(dd,dd)*.021)*.245;
    diffuseColor.rgb*=(1.-shade)*(.54+.46*smoothstep(.05,3.34,catWorld.y));`).replace('#include <opaque_fragment>',`outgoingLight=mix(outgoingLight,lidDiffuse*vec3(1.09,.981,.91),lidArea*.98);
#include <opaque_fragment>`)
 }
 coatColour(mat,k,a)
 const random=seed(101809+k*3211)
 let next=2.55+k*.142,start=-100,pace=.31,hold=.07,soft=0,last=0
 function tick(s,palm,dt,override){
  const {time:t,arch,rub}=s,d=cat.dynamics
  if(t-last>2||t<last)next=t+1.58+random()*1.57
  last=t
  if(t>next&&!arch){
   start=t;pace=.27+random()*.116;hold=.028+random()*.09
   if(random()<.19&&s.idle>.32){pace=.69;hold=.22}
   next=start+pace+hold+2.43+random()*3.9
  }
  const close=(sec)=>smooth(0,.365*pace,sec)*(1-smooth(.365*pace+hold,pace+hold,sec))
  const content=clamp(.96*rub+.997*smooth(.025,.663,d.yawn)+.13*d.sniff+.039*s.w[2]+(k===2?.086:k===3?.043:0)*s.idle)
  soft+=(content-soft)*power(dt,.127)
  const strength=1-.97*arch
  for(let i=0;i<2;i++){
   const val=override??clamp(max(close(t-start-i*.012),soft)+.016)*strength
   U.eyelids.setComponent(i,val)
  }
  const look=clamp(s.near*1.45+s.stare)
  const shift=(t+.52*k)%13.76
  const glance=(n,len)=>smooth(n,n+.09,shift)*(1-smooth(n+len-.105,n+len,shift))
  const vx=mix(k?.14+.29*glance(1.97,1.73)-.47*glance(6.17,2.14)+.41*glance(10.36,.97):.42*sin(t*1.47+.64*k)+.07*sin(7*t),d.lookX,look)
  const vy=mix(k?.02-.29*glance(4.1,2.14)-.34*d.sniff+.15*glance(9.74,1.32):.32*sin(t*.868+.543*k)-.16*d.sniff,d.lookY,look)
  const gaze=V(mix(vx,.16*cos(2.23*s.guard),arch),mix(vy,.24+.092*sin(3.8*s.guard),arch),.376+.257*s.near+.084*sin(t*.79)+.185*arch)
  if(s.track?.sight){
   const gazeLine=s.track.sight.clone().applyQuaternion(cat.joints.Head.inverse)
   const weight=gazeLine.length()
   const lateral=gazeLine.x*sin(a.yaw)+gazeLine.z*cos(a.yaw)
   gaze.x=gaze.x*(1-weight)+clamp(lateral*1.52,-.96*weight,.96*weight)
   gaze.y=gaze.y*(1-weight)+clamp(gazeLine.y*1.51,-.74*weight,.74*weight)
  }
  U.eyeAim.lerp(gaze,power(dt,.063))
  mouth.tick(d)
  if(mouth.mesh?.visible)U.toMouth.copy(mouth.mesh.matrixWorld).invert()
  uniforms.muzzleStretch.value=d.padLift??smooth(.024,.385,d.jawOpen)
  whisks.fan(uniforms.muzzleStretch.value,d.tongueRoll||0)
  uniforms.excited.value=arch
  if(palm?.mesh.visible)U.handPoint.copy(palm.joints.Middle0.p)
  else U.handPoint.set(70,70,70)
  const f=cat.fibres
  if(f){f.energy.value=max(arch,s.bristle);f.breeze.value=t}
 }
 cat.expression={U,tick,dispose(){mouth.dispose();map.dispose();lidTex.dispose();whisks.geometry.dispose();whisks.material.dispose()}}
 return cat.expression
}
