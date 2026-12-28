import * as T from './vendor/three/build/three.module.js'
import {min,max,mix,clamp,smooth,PI,cos,sin} from './rig.js'
import {names} from './play.js'
import {meowCaption,callStart} from './calls.js'

const cream='#fff8e9',paper='#fffaf0',glass='rgba(255,249,235,.93)',ink='#39291e',brown='#78523b',muted='#8c755e',sage='#255845',sage2='#477866',fire='#b64b27'
const labels=['耳朵','脸颊','后背','肚皮','前爪','后爪','屁股','尾巴']
const ways=['沿着猫背慢慢划','试试从肚皮下方靠近','按住脸颊，等它自己过来','拨一下毛线球，逗它出爪']
function countStars(v){let n=0;for(let i=0;i<8;i++)n+=(v>>i)&1;return n}

export function overlay(io,env,portraits){
 const he=document.createElement('canvas'),p=he.getContext('2d')
 let tex=null
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,8)
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat);cam.position.z=1;scene.add(plane)
 const interaction=[]
 let W,H,D,U,large,edge,safe,lastKey='',feed=false
 const api={book:false,audio:true,loading:'',pending:false}
 function resize(w,h,dpr,opts={}){
  safe=opts.safe||{top:0,bottom:0,left:0,right:0}
  feed=!!opts.feed
  W=w;H=h;D=clamp(dpr,1,1.5)
  large=W/H>1.09
  U=large?clamp(min(W/1090,H/723),.59,1.4):clamp(min(W/397,H/724),.68,1.5)
  U=min(U,(h-safe.top-safe.bottom-12)/440,w/324)
  edge=large?clamp(.031*W,13,52):max(12,18*U)
  const tw=Math.round(W*D),th=Math.round(H*D)
  if(!tex||he.width!==tw||he.height!==th){
   if(tex)tex.dispose()
   he.width=tw;he.height=th;tex=new T.CanvasTexture(he)
   tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
   mat.map=tex;mat.needsUpdate=true
  }
  lastKey=''
 }
 function box(x,y,w,h,r,fill,stroke=null,l=1){
  p.beginPath();r=min(r,h*.5,w*.5)
  p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath()
  if(fill){p.fillStyle=fill;p.fill()}
  if(stroke){p.lineWidth=l;p.strokeStyle=stroke;p.stroke()}
 }
 function text(t,x,y,size,col=ink,weight=600,align='center'){
  p.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
  p.textAlign=align;p.textBaseline='middle';p.fillStyle=col;p.fillText(t,x,y)
 }
 function shade(fn){
  p.save();p.shadowColor='rgba(60,25,8,.17)';p.shadowBlur=14*D*U;p.shadowOffsetY=3*D*U;fn();p.restore()
 }
 function oval(x,y,r,color,h=r,a=0){
  p.fillStyle=color;p.beginPath();p.ellipse(x,y,r,h,a,0,PI*2);p.fill()
 }
 function arc(x,y,r,c,w,f=1,start=-PI/2){
  p.strokeStyle=c;p.lineWidth=w;p.beginPath();p.arc(x,y,r,start,start+2*PI*f);p.stroke()
 }
 function line(points,c,w){
  p.strokeStyle=c;p.lineWidth=w;p.beginPath()
  for(let i=0;i<points.length;i+=2)if(i===0)p.moveTo(points[i],points[i+1]);else p.lineTo(points[i],points[i+1])
  p.stroke()
 }
 function paw(x,y,r,c,rot=0){
  p.save();p.translate(x,y);p.rotate(rot);p.scale(r,r)
  oval(0,3.5,5.96,c,4.41);oval(0,.93,4.58,c,3.08)
  for(let s of [-1,1]){oval(s*2.97,-5.53,2.07,c,3.06,s*.17);oval(s*7.59,-1.76,2.21,c,2.85,s*.51)}
  p.restore()
 }
 function portrait(k,x,y,r){
  const tile=portraits.width*.5
  p.drawImage(portraits,k%2*tile,(k>>1)*tile,tile,tile,x-r,y-r,2*r,2*r)
 }
 function hit(id,x,y,w,h){
  interaction.push({id,x,y,w,h})
 }
 function toggle(which,x,y){
  const r=21*U
  shade(()=>oval(x,y,r,glass))
  hit(which,x-23*U,y-23*U,46*U,46*U)
  p.save();p.translate(x,y);p.scale(U,U)
  if(which==='audio'){
   p.beginPath();p.moveTo(-10,-3);p.lineTo(-6,-3);p.lineTo(-.6,-8);p.lineTo(-.6,8);p.lineTo(-6,3);p.lineTo(-10,3);p.closePath();p.fillStyle=ink;p.fill()
   if(api.audio){arc(0,0,5,ink,1.9,.222,-.698);arc(0,0,9.3,ink,1.9,.227,-.714)}
   else{line([4,-3,10,3],ink,1.9);line([10,-3,4,3],ink,1.9)}
  }else if(which==='restart'){
   arc(0,0,8.2,ink,2.12,.85,-PI+.21);line([-9,-8,-9,-1,-2.5,-1],ink,2.13)
  }else{
   line([-6,-6,6,6],ink,2.12);line([6,-6,-6,6],ink,2.12)
  }
  p.restore()
 }
 function selector(g,y){
  const w=large?118*U:min(372*U,W-2*edge),h=large?268*U:79*U
  const x=large?edge+safe.left:(W-w)/2
  shade(()=>box(x,y,w,h,large?31*U:32*U,glass,'#fffbee96',U))
  const size=large?20.8*U:19.3*U,unit=large?(h-10*U)/4:(w-9*U)/4
  for(let i=0;i<4;i++){
   const on=g.k===i
   const left=x+(large?5*U:4.5*U+i*unit),top=y+(large?5*U+i*unit:4.5*U)
   const width=large?w-10*U:unit,height=large?unit:h-9*U
   const cx=large?left+30.5*U:left+width/2,cy=large?top+height/2:top+25.6*U
   if(on)box(left+1.4*U,top+1.6*U,width-2.8*U,height-3.2*U,27*U,sage)
   portrait(i,cx,cy,size)
   arc(cx,cy,size+.65*U,on?'#fff7e397':'#ffffffb8',1.31*U)
   if(g.timers[i]>1.5){
    arc(cx,cy,size+1.45*U,on?'#f9bd64':fire,2.48*U,clamp(g.timers[i]/60))
   }
   if((g.endings>>(2*i))&3){
    oval(cx+14.3*U,cy+13.81*U,7*U,cream)
    paw(cx+14.3*U,cy+13.81*U,.49*U,sage,-.23)
   }
   text(names[i],large?left+76*U:cx,large?cy+.3*U:top+55.2*U,(large?16:13.5)*U,on?cream:ink,700)
   hit('cat'+i,left,top,width,height)
  }
 }
 function book(g){
  p.fillStyle='rgba(50,33,20,.31)';p.fillRect(0,0,W,H)
  interaction.length=0
  const w=min(406*U,W-22),h=424*U,x=(W-w)*.5,y=(H-h)*.5
  shade(()=>box(x,y,w,h,27*U,paper))
  toggle('close',x+w-31*U,y+32*U)
  text('躲避图鉴',x+23*U,y+33*U,22*U,ink,800,'left')
  text('试着从不同位置摸它，每处记三次',x+23*U,y+65*U,14*U,brown,500,'left')
  for(let i=0;i<8;i++){
   const px=x+(i%4+.5)*w/4,py=y+(101+(i>>2)*54)*U
   text(labels[i],px,py,15*U,g.seen[i]?ink:muted,700)
   for(let j=0;j<3;j++)paw(px+(j-1)*15*U,py+17*U,.55*U,j<g.seen[i]?sage2:'#e3d5bd',-.16)
  }
  line([x+23*U,y+201*U,x+w-23*U,y+201*U],'#e2d6be',1)
  text('亲近它们',x+23*U,y+228*U,18*U,ink,800,'left')
  text(countStars(g.endings)+' / 8',x+w-23*U,y+228*U,15*U,sage,700,'right')
  for(let i=0;i<4;i++){
   const X=x+(i+.5)*w/4
   portrait(i,X,y+270*U,19*U)
   for(let j=0;j<2;j++){
    const ok=g.endings&(1<<(i*2+j))
    text(j?'抱球':'蹭脸',X,y+(307+j*21)*U,13*U,ok?sage:'#a99a89',ok?800:500)
    if(ok)oval(X-20*U,y+(307+j*21)*U,3.1*U,fire)
   }
  }
  box(x+17*U,y+352*U,w-34*U,53*U,16*U,'#efe7d5')
  text(g.discovered?'老吴现身过了':'还有个秘密',x+32*U,y+368*U,13*U,sage,800,'left')
  text(g.discovered?'换只猫，看看它会怎么炸毛':'陪同一只猫玩够一分钟，留意它的背',x+32*U,y+389*U,13*U,brown,500,'left')
 }
 function feedEntry(x,right,base){
  const width=min(221*U,right-x),height=48*U,px=(x+right-width)/2,py=min(base-height,H*.773)
  shade(()=>box(px,py,width,height,height*.5,sage))
  text('进来摸摸四只猫   ›',px+width*.5,py+height*.5,16.2*U,cream,760)
  hit('detail',px,py,width,height)
 }
 // Silent mode mirrors the two cats' actual turns.
 const caption=g=>api.audio?'':meowCaption(g)
 function paint(g,step){
  interaction.length=0
  p.setTransform(D,0,0,D,0,0);p.clearRect(0,0,W,H);p.lineCap='round';p.lineJoin='round'
  const x=edge+safe.left,right=W-edge-safe.right,top=max(safe.top+11,large?edge*.87:21*U)
  const base=H-max(edge*.84,safe.bottom+14)
  const titleY=top+(large?21:18)*U
  // Returning to Feed during a greeting must keep the same live transition
  // and the one Feed entry. Skip stays in detail, out of the host controls.
  if(g.exchange&&feed){feedEntry(x,right,base);tex.needsUpdate=true;return}
  if(g.exchange){
   const ry=base-22*U,cx=right-21*U
   toggle('audio',cx,titleY)
   const line=caption(g)
   if(line){
    shade(()=>box(W/2-44*U,ry-18*U,88*U,36*U,18*U,'#964422f5'))
    text(line,W/2,ry,17*U,cream,750)
   }
   const ww=large?94*U:78*U
   shade(()=>box(right-ww,ry-18*U,ww,36*U,18*U,glass))
   text('跳过  ›',right-ww/2,ry,(large?15:14)*U,ink,650)
   hit('skip',right-ww,ry-24*U,ww,48*U)
   tex.needsUpdate=true
   return
  }
  if(!feed){
   p.save()
   p.shadowColor='rgba(43,26,10,.39)';p.shadowBlur=9*U;p.shadowOffsetY=1.7*U
   text('偏不让你摸',x,titleY,(large?31:23)*U,'#fffbed',900,'left')
   p.restore()
   const cx=right-21*U
   toggle('audio',cx,titleY);toggle('restart',cx-51*U,titleY)
   const by=large?titleY:top+65*U
   const bx=large?cx-217*U:x
   const bw=(large?131:115)*U
   shade(()=>box(bx,by-18*U,bw,36*U,18*U,glass))
   paw(bx+18*U,by,.839*U,sage,-.34)
   text('图鉴  '+g.total+'/24',bx+34*U,by+.45*U,(large?15:13.8)*U,ink,690,'left')
   hit('book',bx,by-20*U,bw,40*U)
   selector(g,large?clamp((H-268*U)/2,top+58*U,H-282*U):base-80*U)
  }
  const band=large?base-23*U:base-118*U
  if(!g.won){
   const t=g.time
   let label=step
   if(g.jump)label=caption(g)||(t-g.jump.at<callStart?'它的背好像有点不对劲…':'老吴！  ·  脊背龙形态')
   else if(g.count===2&&t>=g.until)label='最后一次，它会抱住球吗'
   else if(t-g.lastPet<.62&&g.timers[g.k]>12&&t>=g.until)label='再陪'+names[g.k]+'玩 '+max(1,Math.ceil(60-g.timers[g.k]))+' 秒'
   const size=(g.jump?19:large?16:15)*U
   let py=feed?max(top+27*U,H*.211):band
   p.font='700 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
   const bw=min(W-2*edge,p.measureText(label).width+46*U)
   if(label){
    shade(()=>box(W/2-bw/2,py-20*U,bw,40*U,20*U,g.jump?'#964422f5':feed&&g.tried?sage:'#fff9eccf'))
    text(label,W/2,py+.5*U,size,g.jump||feed&&g.tried?cream:ink,700)
   }
   if(large&&!g.jump&&!feed&&W>644){
    p.save();p.shadowColor='#34281088';p.shadowBlur=5
    text('1 – 4  换猫    F  拨球    R  重来',x,band,12.6*U,cream,600,'left')
    if(W>902)text('按住空格，让它蹭蹭手心',x,band-21*U,12.6*U,cream,600,'left')
    p.restore()
   }
  }else{
   const replay=large?'再来一次   ↵':'再来一次',w=(large?345:311)*U,y=band-26*U,px=(W-w)/2
   shade(()=>box(px,y,w,52*U,26*U,glass))
   text(g.won==='ball'?'球归它了！':'它主动蹭你了',px+(large?94:86)*U,band,17*U,ink,800)
   const b=w-(large?148:127)*U
   box(px+b,y+4*U,w-b-4*U,44*U,24*U,sage)
   text(replay,px+(b+w-4*U)/2,band,16*U,cream,700)
   hit('again',px+b,y,w-b,52*U)
  }
  if(feed)feedEntry(x,right,base)
  if(api.loading){
   box(W/2-87*U,H/2-21*U,174*U,42*U,21*U,glass)
   text(api.loading,W/2,H/2,16*U,ink)
  }
  if(api.book)book(g)
  tex.needsUpdate=true
 }
 function show(g){
  let prompt=g.time<g.until?g.message:ways[(Math.floor((g.time-g.startTime)/7)+Math.floor(g.tried/2))%4]
  if(!g.tried&&g.time-g.startTime<7)prompt=large?'移动鼠标试试，别让它躲开':'沿着猫背滑，试试能不能摸到'
  if(feed)prompt=g.time<g.until?g.message:g.total?'躲开了 '+g.tried+' 次，换个地方试试':g.tried?'它发现你的手了':'点点它，看它怎么躲'
  const key=[g.k,g.exchange?.to??-1,g.won,g.total,g.count,api.audio,api.loading,api.book,caption(g),prompt,(g.time-g.lastPet<.62?1:0),g.jump?g.time-g.jump.at<callStart?1:2:0,...g.timers.map(x=>Math.floor(x*3))].join('|')
  if(key!==lastKey){paint(g,prompt);lastKey=key}
  const renderer=env.renderer
  renderer.autoClear=false;try{renderer.render(scene,cam)}finally{renderer.autoClear=true}
 }
 api.resize=resize;api.show=show
 api.destroy=()=>{tex?.dispose();plane.geometry.dispose();mat.dispose()}
 api.get=(x,y)=>interaction.find(r=>x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h)?.id||(api.book?'close':'')
 api.boxes=interaction
 return api
}
