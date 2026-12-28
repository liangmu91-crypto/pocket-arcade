import * as T from './vendor/three/build/three.module.js'
import {V,Q,clamp,min,max,mix,PI,smooth,surface} from './rig.js'

function patch(scene){
 const geo=new T.PlaneGeometry(2,2)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{strength:{value:.3}},
  vertexShader:`varying vec2 vCoord;
   void main(){vCoord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vCoord;
   uniform float strength;
   void main(){gl_FragColor=vec4(.204,.107,.049,strength*pow(max(0.,1.-dot(vCoord,vCoord)),2.5));}`})
 const mesh=new T.Mesh(geo,material)
 scene.add(mesh)
 mesh.rotation.x=-PI*.5
 mesh.renderOrder=-2
 return function(x,z,w,h,alpha,angle=0){
  mesh.position.set(x,.048,z);mesh.scale.set(w,h,1)
  mesh.rotation.z=angle
  material.uniforms.strength.value=alpha
 }
}
export function roomScene(io,canvas,photo){
 const renderer=io.renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!io.capture})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.VSMShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.4,540)
 const room=surface(photo,true,true)
 scene.background=room
 let width=1,height=1,aspect=1,scale=1,eye=V(),span=0
 const shade=new T.HemisphereLight(0xfff7f1,0xfdd4b5,1.89)
 scene.add(shade)
 const sun=new T.DirectionalLight(0xffead0,2.08)
 sun.position.set(-42,83,-31)
 sun.target.position.set(0,13,0)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-42,right:44,top:51,bottom:-42,near:1,far:220})
 sun.shadow.radius=7;sun.shadow.blurSamples=9;sun.shadow.normalBias=.097;sun.shadow.bias=-.00041
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xe0f0ff,1.17)
 fill.position.set(-14,32,48)
 scene.add(fill)
 const edge=new T.DirectionalLight(0xfff1d7,.55)
 edge.position.set(47,28,-7);scene.add(edge)
 const plane=new T.Mesh(new T.PlaneGeometry(280,270),new T.ShadowMaterial({color:0x462f21,opacity:.223,depthWrite:false}))
 plane.rotation.x=-PI/2
 plane.receiveShadow=true
 scene.add(plane)
 const paws=Array.from({length:8},()=>patch(scene)),under=[patch(scene),patch(scene)],toy=patch(scene),hand=patch(scene)
 let low=0,viewYaw=-.31,viewFocus=V(),baseY=20.2
 function resize(w,h,dpr=1){
  width=w;height=h;aspect=w/h
  renderer.setPixelRatio(clamp(dpr,1,1.5))
  renderer.setSize(w,h,false)
  camera.aspect=aspect
  const imgRatio=(photo.width||1672)/(photo.height||941)
  room.repeat.set(min(1,aspect/imgRatio),min(1,imgRatio/aspect))
  room.offset.set((1-room.repeat.x)*.478,(1-room.repeat.y)*.46)
  span=max(62.9,63.7*aspect)
  camera.fov=2*Math.atan((span/aspect)/(2*109))*180/PI
  camera.updateProjectionMatrix()
  scale=w/span
  poseCamera({})
 }
 function poseCamera({down=0,yaw=0,x=0,y=0,zoom=0,center=0}){
  const az=-.336+yaw,pitch=.178-down*.111
  const dist=109*(1-zoom)
  viewFocus.set(x+.92,baseY+y+center,0)
  eye.set(dist*Math.sin(az)*Math.cos(pitch),dist*Math.sin(pitch),dist*Math.cos(az)*Math.cos(pitch)).add(viewFocus)
  camera.position.copy(eye);camera.lookAt(viewFocus);camera.updateMatrixWorld(true)
 }
 function screen(p){
  const q=p.clone().project(camera)
  return {x:(.5+q.x*.5)*width,y:(.5-q.y*.5)*height,z:q.z}
 }
 function pointer(x,y,z=0){
  const direction=V(x/width*2-1,1-y/height*2,.1).unproject(camera).sub(eye)
  return direction.multiplyScalar((z-eye.z)/direction.z).add(eye)
 }
 function shadows(cat,palm,ball,other=null){
  const broad=!!other
  const extent=broad?99:62
  if(sun.shadow.camera.right!==extent+1){
   Object.assign(sun.shadow.camera,{left:1-extent,right:extent+1,top:broad?96:71,bottom:broad?-89:-64})
   sun.shadow.camera.updateProjectionMatrix()
  }
  for(let i=0;i<=1;i++){
  if(i&&!other){under[i](0,0,1,1,0);for(let j=4;j<8;j++)paws[j](0,0,1,1,0);break}
  const J=(i?other:cat).joints
  const a=J.Chest.p,b=J.Pelvis.p
  const az=Math.atan2(b.z-a.z,b.x-a.x)
  under[i]((a.x+b.x)*.5,(a.z+b.z)*.5,26,12,.315,-az)
  for(let j=0;j<4;j++){
   const p=J[['LF3','RF3','LH3','RH3'][j]].p
   const h=max(0,p.y-1.6)
   paws[i*4+j](p.x-.79*Math.cos(az)+.22*h,p.z-.79*Math.sin(az)+.26*h,4.44+h*.53,3.03+h*.48,.85/(1+h*.58),-az)
  }
  }
  if(ball)toy(ball.x+.24,ball.z+.15,5,3.88,.63/(1+.46*max(0,ball.y-2.66)))
  else toy(0,0,0,0,0)
  if(palm?.mesh.visible){
   const p=palm.joints.Middle0.p
   hand(p.x+1.8,p.z+2.4,11.78,7.12,.48*(1-smooth(3,15,p.y)),-.71)
  }else hand(0,0,0,0,0)
 }
 function render(){renderer.render(scene,camera)}
 return {scene,camera,renderer,room,resize,poseCamera,shadows,pointer,screen,render,get w(){return width},get h(){return height},get unit(){return scale}}
}

