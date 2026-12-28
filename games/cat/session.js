import {V,Q,readActor,min,max,clamp} from './rig.js'
import {Play,names} from './play.js'
import {roomScene} from './room.js'
import {sleeve} from './palm.js'
import {groom} from './fur.js'
import {expression} from './face.js'
import {overlay} from './hud.js'
import {encounter} from './encounter.js'
import {yarnBall} from './wool.js'

const roster=['lihua','calico','ragdoll','ginger'],firstCat=3
export async function session(canvas,io){
 const signal=io.status||(()=>{})
 signal(.1)
 const [room,faces,lids,avatars,palm,first]=await Promise.all([io.load('room.jpg'),io.load('faces.jpg'),io.load('lids.jpg'),io.load('avatars.png'),readActor(io,'palm'),readActor(io,roster[firstCat])])
 signal(.54)
 const env=roomScene(io,canvas,room),hud=overlay(io,env,avatars)
 const {scene}=env,ball=yarnBall(scene)
 sleeve(palm);scene.add(palm.mesh)
 let active=null,index=firstCat,paused=false,loading=false,stamp=null,alive=true,feed=false,profile=null,loadingCat=-1
 let keys=new Set(),ignore=null,exchange=null,intent=-1
 const game=new Play(env,palm,value=>io.save(value),id=>{if(!hud.audio)return false;io.play(id);return true})
 const restore=value=>{if(Number.isInteger(value)&&value>=0&&value<=255)game.endings|=value}
 io.loadProgress(restore)
 function resize(){
  const info=io.size()
  if(!info.w||!info.h)return
  profile=info;feed=!!info.feed
  env.resize(info.w,info.h,info.dpr)
  hud.resize(info.w,info.h,info.dpr,info)
  if(game.cat)env.poseCamera(game.camera)
 }
 resize()
 function destroyCat(cat){
  cat.fibres?.dispose();cat.expression?.dispose();cat.destroy()
 }
 function prepare(cat,k){
  groom(cat,k,io.coatQuality||1)
  expression(cat,k,faces,lids)
  scene.add(cat.mesh)
 }
 function activate(cat,k){
  prepare(cat,k)
  game.bind(cat,k);active=cat;index=k
  io.selection?.(names[k])
  game.pulse(.016)
  signal(.92)
  draw(.017)
  stamp=null
 }
 function land(skip=false){
  if(!exchange)return
  if(skip)io.stop()
  const old=active
  active=exchange.frame.next;index=exchange.frame.to
  exchange.finish();exchange=null
  io.selection?.(names[index])
  destroyCat(old)
  ignore=null;stamp=null
  if(intent!==index&&intent>=0)choose(intent)
 }
 async function choose(k){
  if(k<0||k>3||!alive)return
  intent=k
  if(loading||exchange||k===index)return
  loading=true;loadingCat=k
  hud.loading=''
  game.cancel();io.stop()
  let cat
  try{
   cat=await readActor(io,roster[k])
   if(!alive||intent!==k){cat.destroy();return}
   prepare(cat,k)
   palm.mesh.visible=false
   exchange=encounter(env,game,active,cat,k)
   io.selection?.(names[index],names[k])
   stamp=null
  }catch(err){
   if(cat)destroyCat(cat)
   hud.loading='加载失败，请再选一次'
   io.error(err)
  }finally{
   loading=false;loadingCat=-1
   if(alive&&!exchange&&intent!==k)choose(intent)
  }
 }
 function draw(dt){
  if(!exchange)active.expression.tick(game.s,palm,dt)
  ball(game);env.render();try{hud.show(game)}catch(err){if(!hud.fault){hud.fault=true;io.error(err)}}
 }
 function frame(now){
  if(!alive)return
  const dt=stamp===null?.017:clamp((now-stamp)/1000,0,.094)
  stamp=now
  if(paused)return
  if(exchange){if(exchange.render(dt))land()}
  else if(!hud.book)game.tick(dt)
  draw(dt)
 }
 function interruptAudio(){
  if(exchange&&exchange.frame.t>0)exchange.frame.interrupted=true
  io.stop()
 }
 function doAction(button){
  if(button==='skip'){land(true);return}
  if(button==='detail'){io.enter?.();return}
  if(button==='audio'){
   hud.audio=!hud.audio;if(!hud.audio)interruptAudio();else io.play('tap')
  }else if(button==='restart'||button==='again'){
   game.restart(button==='restart');hud.book=false;io.stop()
  }else if(button==='book'||button==='close'){
   game.cancel();hud.book=button==='book';stamp=null
   if(hud.book)io.stop()
  }else if(button.startsWith('cat'))choose(Number(button.slice(-1)))
 }
 function down(x,y,id){
  if(paused||game.owner!==null&&game.owner!==id)return
  const b=hud.get(x,y)
  if(b){doAction(b);ignore=id;return}
  if(loading||exchange||game.won||hud.book)return
  game.begin(x,y,id)
 }
 function up(id,cancel=false){
  if(ignore===id){ignore=null;return}
  game.end(id,cancel)
 }
 function move(x,y,id,isMouse){
  if(feed||exchange||loading||paused||hud.book||ignore===id||game.won)return
  if(game.owner===null&&hud.get(x,y))return
  game.motion(x,y,id,isMouse)
 }
 function tap(x,y,id=0){
  down(x,y,id);up(id)
 }
 function key(code,pressed){
  if(feed||paused)return
  if(!pressed){
   keys.delete(code)
   if(code==='Space')up(400)
   return
  }
  if(keys.has(code))return
  keys.add(code)
  if(hud.book){if(['Escape','KeyB','Enter'].includes(code))doAction('close');return}
  if(/^Digit[1-4]$/.test(code)){choose(Number(code.slice(-1))-1);return}
  if(code==='KeyM'){doAction('audio');return}
  if(code==='ArrowRight'||code==='ArrowLeft'){
   const target=intent>=0?intent:index
   choose((target+(code==='ArrowRight'?1:3))%4);return
  }
  if(exchange){
   if(code==='Escape'||code==='Enter')land(true)
   if(code==='KeyR'){intent=exchange.frame.to;land(true);doAction('restart')}
   return
  }
  if(loading)return
  if(code==='KeyR')doAction('restart')
  else if(code==='KeyB')doAction('book')
  else if(code==='Enter'&&game.won)doAction('again')
  else if(code==='KeyF'&&!game.act&&!game.won&&!game.jump){
   const p=env.screen(game.ball);tap(p.x,p.y,410)
  }else if(code==='Space'){
   if(game.won){doAction('again');return}
   const p=env.screen(active.facePoint);down(p.x,p.y,400)
  }
 }
 function pause(on){
  paused=on;stamp=null
  if(on){keys.clear();game.cancel();interruptAudio();ignore=null}
 }
 function destroy(){alive=false;pause(true);if(exchange)destroyCat(exchange.frame.next);destroyCat(active);palm.destroy();hud.destroy();env.renderer.dispose()}
 activate(first,firstCat)
 signal(1)
 return {frame,resize,pause,destroy,down,up,move,tap,key,game,env,hud,get loading(){return loading},get paused(){return paused}}
}
