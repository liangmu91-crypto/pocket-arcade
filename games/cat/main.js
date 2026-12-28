import * as T from './vendor/three/build/three.module.js'
import {host} from './host.js'
import {pointerToCanvasUV} from './pointer-coordinates.js'
import {safeBox,isPointInteractive,resolveSafeRegions} from './safe-layout.js'
import {feed} from './scenes/feed.js'
const ready=dy.deferFeedReady(),canvas=document.createElement('canvas')
document.body.appendChild(canvas)
let scene='feed',snapshot=null,regions=null,pressed=null,mode=feed
const size=()=>{
 const w=window.innerWidth,h=window.innerHeight,dpr=window.devicePixelRatio||1
 regions=resolveSafeRegions({left:0,top:0,right:w,bottom:h},snapshot,scene)
 const rect=safeBox(regions,snapshot,scene,{minWidth:w*.54,minHeight:h*.38})||regions.safe
 const safe={top:Math.max(0,rect.top),bottom:Math.max(0,h-rect.bottom),left:Math.max(0,rect.left),right:Math.max(0,w-rect.right)}
 return {w,h,dpr,safe,feed:scene==='feed'}
}
function image(src){
 return new Promise((ok,fail)=>{
  const p=new Image()
  p.onload=()=>ok(p);p.onerror=()=>fail(Error('图片未加载 '+src));p.src=src
 })
}
const io={
 size,create:()=>document.createElement('canvas'),
 bytes:n=>new T.FileLoader().setResponseType('arraybuffer').loadAsync('catArt/'+n),
 photo:(_,n,i)=>image('catArt/'+n+'-'+i+'.jpg'),
 load:n=>image('catArt/'+n),
 enter(){dy.enterDetail().catch(err=>{console.warn('进入详情',err);shell.game?.game.say('再点一下试试',1)})}
}
const shell=host(io,canvas,ready)
function point(e){
 const r=pointerToCanvasUV(e,canvas)
 if(!r||!regions)return
 const x=r.x*window.innerWidth,y=r.y*window.innerHeight
 if(!isPointInteractive({x,y},regions))return
 return {x,y,id:e.pointerId}
}
canvas.addEventListener('pointerdown',e=>{
 if(!shell.visible||e.isPrimary===false)return
 if(!shell.game){shell.retry();return}
 const q=point(e)
 if(!q)return
 if(scene==='feed'){pressed=q;return}
 canvas.setPointerCapture?.(e.pointerId)
 shell.game.down(q.x,q.y,q.id)
})
canvas.addEventListener('pointermove',e=>{
 if(!shell.game||!shell.visible||scene==='feed'||e.isPrimary===false)return
 const p=point(e)
 if(p)shell.game.move(p.x,p.y,p.id,e.pointerType==='mouse')
 else shell.game.up(e.pointerId,true)
})
canvas.addEventListener('pointerup',e=>{
 if(!shell.game||!shell.visible)return
 if(scene==='detail'){shell.game.up(e.pointerId);return}
 if(!pressed||pressed.id!==e.pointerId)return
 const q=point(e),prev=pressed;pressed=null
 if(q){
  feed.tap(shell.game,q,prev)
  console.info('Feed hit',shell.game.game.current,shell.game.game.tried)
 }
})
function cancel(e){pressed=null;shell.game?.up(e.pointerId,true)}
canvas.addEventListener('pointercancel',cancel)
canvas.addEventListener('lostpointercapture',cancel)
window.addEventListener('keydown',e=>{
 if(!shell.visible||!shell.game||scene==='feed')return
 const code=e.code
 if(code==='Escape'&&!(shell.game.hud.book||shell.game.game.exchange))return
 if(code==='Space'||code==='ArrowLeft'||code==='ArrowRight'||code==='Enter')e.preventDefault()
 shell.game.key(code,true)
})
window.addEventListener('keyup',e=>{
 if(!shell.visible||!shell.game||scene==='feed')return
 shell.game.key(e.code,false)
})
dy.watchSafeArea(s=>{snapshot=s;shell.resize()})
window.addEventListener('resize',shell.resize)
dy.onLifecycleChange(s=>{
 const shown=s.visible!==false&&s.type!=='hide'
 pressed=null
 if(s.scene&&s.scene!==scene){
  shell.game?.game.cancel()
  if(shell.game?.hud)shell.game.hud.book=false
  scene=s.scene
  if(scene==='detail')import('./scenes/detail.js').then(m=>{if(scene==='detail'){mode=m.detail;mode.enter(shell.game)}}).catch(err=>io.error(err))
  else mode=feed
 }
 shell.activate(shown)
})
shell.open()

