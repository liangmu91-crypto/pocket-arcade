// Douyin hosts are an outer shell, independent of the game and scene.
import * as T from './vendor/three/build/three.module.js'
import {session} from './session.js'
import {createCloudProgress} from './cloud-progress.js'

function loadingPanel(io){
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
 const r=io.renderer,screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,5)
 eye.position.z=1
 const geo=new T.PlaneGeometry(2,2),mat=new T.MeshBasicMaterial({toneMapped:false})
 screen.add(new T.Mesh(geo,mat))
 let tex=null
 function draw(v,failed){
  const {w,h,dpr}=io.size()
  const k=Math.min(1.5,dpr||1),W=Math.round(w*k),H=Math.round(h*k),s=Math.max(.8,Math.min(w/374,h/620,1.3))
  if(!tex||W!==sheet.width||H!==sheet.height){
   if(tex)tex.dispose()
   sheet.width=W;sheet.height=H
   tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace
   tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
   mat.map=tex;mat.needsUpdate=true;r.setPixelRatio(k);r.setSize(w,h,false)
  }
  ctx.setTransform(k,0,0,k,0,0)
  ctx.fillStyle='#f1e2c8';ctx.fillRect(0,0,w,h)
  ctx.translate(.5*w,.5*h);ctx.scale(s,s)
  ctx.fillStyle='#295343'
  for(let [x,y,r] of [[0,-47,14],[-22,-59,5],[-10,-72,6],[6,-73,6],[19,-63,5]]){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  ctx.textAlign='center';ctx.fillStyle='#39291e'
  ctx.font='bold 19px "Microsoft YaHei",sans-serif'
  ctx.fillText(failed?'小猫没赶上，点这里重试':'猫咪正在伸懒腰  '+Math.round(v*100)+'%',0,10)
  ctx.fillStyle='#d8c9af';ctx.fillRect(-115,34,230,7)
  ctx.fillStyle=failed?'#984326':'#255845';ctx.fillRect(-115,34,Math.max(4,230*v),7)
  tex.needsUpdate=true
  r.render(screen,eye)
 }
 return {draw,dispose(){tex?.dispose();geo.dispose();mat.dispose()}}
}
export function host(io,canvas,ready){
 const renderer=io.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace
 let app=null,visible=true,progress=.04,failed=false,announced=false,raf=null
 const panel=loadingPanel(io)
 const loading=()=>{if(!app&&visible)panel.draw(progress,failed)}
 const notes={},voices=['tap','purr','bat','call','duel','duelB','retort0','retort1','retort2','retort3']
 for(let i=0;i<voices.length;i++){
  const n=voices[i]
  try{
   const sound=dy.createInnerAudioContext()
   sound.src=['tap.mp3','purr.mp3','bat.mp3','call.mp3','duel.mp3','duelB.mp3','retort0.mp3','retort1.mp3','retort2.mp3','retort3.mp3'][i]
   sound.volume=n==='tap'?.36:n==='bat'?.62:.83
   notes[n]=sound
  }catch(err){console.warn('声音资源',err)}
 }
 // An answer is a second cat. Do not reset the first decoder when its
 // last samples (or its ended event) are still in the host audio queue.
 // A skip, pause, mute or new encounter still stops the entire pair.
 const activeSounds=new Set()
 io.stop=()=>{
  for(const sound of activeSounds){
   try{sound.stop()}catch(e){console.warn('音频停止',e)}
  }
  activeSounds.clear()
 }
 io.play=id=>{
  if(!visible||!notes[id])return
  const sound=notes[id]
  if(!id.startsWith('retort'))io.stop()
  try{activeSounds.add(sound);sound.seek(0);sound.play()}catch(e){console.warn('音频',e)}
 }
 io.error=e=>console.error('猫咪',e)
 let flags=0,resume
 const snapshot=()=>({version:1,flags})
 function merge(s){
  if(!s||s.version!==1||!Number.isInteger(s.flags)||s.flags<0||s.flags>255)return
  flags|=s.flags;resume?.(flags)
 }
 const book=createCloudProgress(snapshot,s=>{merge(s);io.localWrite?.(snapshot())})
 io.loadProgress=fn=>{resume=fn;merge(io.localRead?.());book.start()}
 io.save=v=>{flags|=v;io.localWrite?.(snapshot());book.changed()}
 function loop(){
  raf=null
  if(!visible||!app)return
  app.frame(performance.now())
  raf=requestAnimationFrame(loop)
 }
 const report=()=>{if(!announced){announced=true;ready()}}
 function update(v){progress=v;loading()}
 async function open(){
  failed=false
  try{
   update(.035)
   if(io.bundle){report();await io.bundle(v=>update(.05+.55*v))}
   io.status=v=>{if(v<.95)update(.6+.38*v)}
   app=await session(canvas,io)
   panel.dispose()
   app.pause(!visible)
   if(visible){loop();report()}
  }catch(err){
   failed=true;io.error(err);loading();report()
  }
 }
 function retry(){if(failed)open()}
 function resize(){if(app)app.resize();else loading()}
 function activate(on){
  visible=on
  if(!visible&&raf!==null){cancelAnimationFrame(raf);raf=null}
  app?.pause(!visible)
  if(!visible)io.stop()
  if(visible){
   resize()
   if(app&&raf===null){loop();report()}
  }
 }
 return {open,activate,retry,resize,get game(){return app},get visible(){return visible}}
}
