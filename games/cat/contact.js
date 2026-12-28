import {V,abs,min,max,clamp,hypot,smooth} from './rig.js'
// Broad phase envelope is the skinned mesh rasterised along the direction
// of approach (+Z toward the camera). One depth value every 5 mm. The
// exact hand vertices, including the thumb, never use screen-space hits.
const W=144,H=132,dx=67,dy=14,scale=2
export function skinData(actor){
 const A=actor.geo.attributes,N=A.position.count
 const pos=A.position.array,w=A.skinWeight.array,j=A.skinIndex.array
 const xyz=new Float32Array(N*3),depth=new Float32Array(N)
 function project(){
  const bind=actor.skeleton.boneMatrices
  for(let i=0,n=0,h=0;i<N;i++,n+=3,h+=4){
   const x=pos[n],y=pos[n+1],z=pos[n+2]
   let u=0,v=0,t=0
   for(let p=h;p<h+4;p++){
    const s=w[p]
    if(!s)continue
    const l=j[p]*16
    u+=s*(bind[l]*x+bind[l+4]*y+bind[l+8]*z+bind[l+12])
    v+=s*(bind[l+1]*x+bind[l+5]*y+bind[l+9]*z+bind[l+13])
    t+=s*(bind[l+2]*x+bind[l+6]*y+bind[l+10]*z+bind[l+14])
   }
   xyz[n]=u;xyz[n+1]=v;xyz[n+2]=t
  }
 }
 return {N,pos,xyz,project,depth}
}
export function contactField(cat){
 const {N,xyz,pos,project}=skinData(cat),I=cat.geo.index.array
 const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N)
 const height=new Float32Array(W*H),spread=new Float32Array(W*H),near=new Float32Array(W*H)
 const areas=new Uint8Array(N),a=cat.info,G=cat.geo.attributes.groom.array,index=cat.geo.attributes.skinIndex.array
 for(let i=0,j=0;i<N;i++,j+=3){
  const x=pos[j],y=pos[j+1],z=pos[j+2],b=4*i
  if(G[b+2]>.23||(index[b]>=29&&index[b]<29+a.tail.length))areas[i]=8
  else if(G[b]>.35||x<a.body[3][0]-5.5&&y>a.shoulder-1)areas[i]=y>a.face[1]+2.39?0:1
  else if(G[b+1]>.4||y<a.belly-.38)areas[i]=(x<0?4:6)+(z>0?0:1)
  else if(x>a.body[0][0]-1.37)areas[i]=9
  else if(y<a.belly+(a.back-a.belly)*.43)areas[i]=3
  else areas[i]=2
 }
 let base=null,ref=null
 function bake(){
  project()
  for(let i=0,j=0;i<N;i++,j+=3){X[i]=xyz[j]*scale+dx;Y[i]=xyz[j+1]*scale+dy;Z[i]=xyz[j+2]}
  height.fill(-100)
  for(let i=0;i<I.length;i+=3){
   const j=I[i],l=I[i+1],m=I[i+2]
   const x=X[j],y=Y[j],z=Z[j],bx=X[l]-x,by=Y[l]-y,cx=X[m]-x,cy=Y[m]-y
   const D=bx*cy-cx*by
   if(D<.00001)continue
   const left=max(0,Math.ceil(x+min(0,bx,cx))),right=min(W-1,x+max(0,bx,cx)),up=max(0,Math.ceil(y+min(0,by,cy))),bottom=min(H-1,y+max(0,by,cy))
   for(let v=up;v<=bottom;v++)for(let u=left;u<=right;u++){
    const f=((u-x)*cy-(v-y)*cx)/D,g=((v-y)*bx-(u-x)*by)/D
    if(f<0||g<0||f+g>1)continue
    const q=v*W+u
    height[q]=max(height[q],z+(Z[l]-z)*f+(Z[m]-z)*g)
   }
  }
  // A symmetric moat covers fur and sub-grid features at the silhouette.
  spread.fill(-100)
  for(let j=W+1;j<W*(H-1)-1;j++)spread[j]=max(height[j],height[j-1],height[j+1],height[j-W],height[j+W],height[j-W-1],height[j-W+1],height[j+W-1],height[j+W+1])
  // Use an approach ramp around the steep contour (notably at ears).
  // The safety field is Lipschitz in XY. A 1 mm sideways movement can
  // no longer cause the wrist to jump several centimetres in depth.
  near.set(spread)
  for(let j=W+1;j<near.length-W-1;j++)near[j]=max(near[j],near[j-1]-.41,near[j-W]-.41,near[j-W-1]-.58,near[j-W+1]-.58)
  for(let j=near.length-W-2;j>=W+1;j--)near[j]=max(near[j],near[j+1]-.41,near[j+W]-.41,near[j+W+1]-.58,near[j+W-1]-.58)
  if(!base){base=height.slice();ref=xyz.slice()}
 }
 function surface(x,y,fatten=true){
  const u=Math.round(x*scale+dx),v=Math.round(y*scale+dy)
  return u>=0&&v>=0&&u<W&&v<H?(fatten?spread:height)[v*W+u]:-100
 }
 function rim(x,sign,high,source=height){
  const u=Math.round(x*scale+dx)
  if(u<1||u>=W-1)return high
  const top=Math.round(a.belly*scale+dy),end=Math.round((a.back+12)*scale+dy)
  let k=sign>0?end:Math.max(1,top-8)
  for(;k<=(sign>0?end:top+30)&&k>=(sign>0?top-1:1);k-=sign){
   let z=source[k*W+u]
   if(z>-40)return (k-dy)/scale
  }
  return high
 }
 // Nearest resting or live surface in screen space. Skin coordinates
 // of a raised toe continue to address that toe even before it lands.
 function locate(env,x,y,keep=-1){
  const cam=env.camera,clip=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements
  const w=env.w*.5,h=env.h*.5,unit=env.unit
  let cost=1e9,hit=null
  for(let l=0;l<2;l++){
   const S=l?ref:xyz
   for(let i=0,j=0;i<N;i+=2,j+=6){
    const X=S[j],Y=S[j+1],Z=S[j+2],iz=1/(clip[3]*X+clip[7]*Y+clip[11]*Z+clip[15])
    const px=(1+(clip[0]*X+clip[4]*Y+clip[8]*Z+clip[12])*iz)*w,distX=(px-x)/unit
    if(abs(distX)>6)continue
    const py=(1-(clip[1]*X+clip[5]*Y+clip[9]*Z+clip[13])*iz)*h
    const distY=(py-y)/unit,d=distX*distX+distY*distY
    const value=d+(l?.42:0)-(areas[i]===keep?.31:0)+.032*(10-Z)
    if(value<cost){cost=value;hit={id:i,zone:areas[i],dist:d,x:X,y:Y,z:Z,rest:!!l}}
   }
  }
  return hit
 }
 const edge=new Float32Array(420),view=new Float32Array(16)
 function sight(hand,camera,zone){
  if(zone<0||zone===1||zone===10)return 0
  const lower=zone>=3&&zone<=7,dir=lower?-1:1
  const m=camera.matrixWorldInverse.elements
  const pZ=(x,y,z)=>-109/(m[2]*x+m[6]*y+m[10]*z+m[14])
  edge.fill(-190)
  for(let i=0,j=0;i<N;i++,j+=3){
   const part=areas[i]
   if(part===8&&zone!==8||zone===8&&part!==8||zone===3&&part!==3||zone>=4&&zone<=7&&part!==zone||zone===2&&(part===1||part===0))continue
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2],s=pZ(x,y,z)
   const at=210+Math.round((m[0]*x+m[4]*y+m[8]*z+m[12])*s*4)
   if(at<2||at>=418)continue
   const t=(m[1]*x+m[5]*y+m[9]*z+m[13])*s*dir
   edge[at]=max(edge[at],t)
   edge[at-1]=max(edge[at-1],t);edge[at+1]=max(edge[at+1],t)
   edge[at-2]=max(edge[at-2],t-.12);edge[at+2]=max(edge[at+2],t-.12)
  }
  const P=hand.xyz,B=hand.pos
  let d=-90
  for(let i=0;i<P.length;i+=6){
   if(B[i]<5.75)continue
   const x=P[i],y=P[i+1],z=P[i+2],s=pZ(x,y,z)
   const at=210+Math.round((m[0]*x+m[4]*y+m[8]*z+m[12])*s*4)
   if(at<0||at>=420)continue
   const t=(m[1]*x+m[5]*y+m[9]*z+m[13])*s*dir
   d=max(d,(edge[at]-t+.96+a.length*.66)/s)
  }
  return d<-20?0:dir*clamp(d,-.7,7.1)
 }
 function measure(hand){
  hand.project()
  let gap=99,floor=99,range=99
  const P=hand.xyz
  for(let n=0;n<P.length;n+=3){
   const x=P[n],y=P[n+1],z=P[n+2]
   floor=min(floor,y)
   gap=min(gap,z-surface(x,y))
   const X=x*scale+dx,Y=y*scale+dy,u=X|0,v=Y|0
   if(u<1||u>=W-2||v<1||v>=H-2)continue
   const q=u+v*W,f=X-u,l=near[q]+(near[q+1]-near[q])*f,r=near[q+W]+(near[q+W+1]-near[q+W])*f
   range=min(range,z-l-(r-l)*(Y-v))
  }
  return {gap,floor,range}
 }
 return {a,bake,locate,surface,rim,xyz,measure,sight,get rest(){return base},get reference(){return ref}}
}

