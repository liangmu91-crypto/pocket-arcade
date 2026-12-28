import {book,save} from './progress.js'
import {play,quiet} from './sound.js'
const paper='#f6e8ca',mint='#8aead2',red='#ff795e',ink='#09131c'
function picture(id){const im=new Image();im.src='assets/'+id+'.png';return im}
const lane=picture('lane'),faces=[picture('p0')]
let first=null,session=null,muted=false
export function watch(D){
 const detail=!!D
 let app,c,t=0,age=0,press,hits=[],panel='',page=0,answer=null,e,idx,deck,run,mode='',result=0
 function resume(){
  if(session){run=session;mode=run.mode}
  else{
   run=book.run||{log:first===null?[]:[first],seed:1+Math.floor(Math.random()*1000000)}
   mode=run.mode??(run.log.length?'result':'');run.mode=mode
   session=run
  }
  deck=D.deal(run.seed)
  if(run.log.length){record(0);if(!book.run)commit()}
  if(mode==='end')result=run.result
 }
 function record(i){
  const entry=deck[i],id=entry.id<0?30+entry.who:entry.id
  if(!book.seen.includes(id))book.seen.push(id)
 }
 function commit(){run.mode=mode;book.run=run;save()}
 function faults(from=0,kind=0){
  let n=0
  for(let i=from;i<run.log.length;i++)if(run.log[i]!== (deck[i].id<0)&&(!kind||run.log[i]===(kind===1)))n++
  return n
 }
 function finish(no){result=no;run.result=no;mode='end';if(!book.ends.includes(no))book.ends.push(no);commit()}
 function next(){
  if(faults()>=3)return finish(0)
  mode=run.log.length%7===0?'note':''
  age=0;commit()
 }
 function proceed(){
  if(run.log.length===49)return finish(faults()?1:book.egg?3:2)
  mode='';age=0;commit()
 }
 function restart(retry){
  if(retry)run.log.length=Math.floor((run.log.length-1)/7)*7
  else{run.log=[];run.seed=1+Math.floor(Math.random()*1000000);deck=D.deal(run.seed)}
  mode='';panel='';age=0;commit()
 }
 function sound(i){if(!muted)play(i)}
 function choose(v){
  if(answer!==null)return
  answer=v;age=0;app.vibrate();sound(v?1:2)
  if(v!==(e.id<0))sound(3)
  if(detail){run.log.push(v);record(idx);mode='result';commit()}
  else first=v
 }
 function inspect(){
  if(!detail){answer=first;e={night:0,id:0,who:0};idx=0;return}
  idx=panel==='log'?page:Math.min(48,Math.max(0,run.log.length-(mode?1:0)))
  e=deck[idx];answer=run.log[idx]??null
 }

 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function label(s,x,y,size,col=paper,max=300){
  c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=size+'px '+app.font
  let len=c.measureText(s).width
  if(len>max)c.font=Math.floor(size*max/len)+'px '+app.font
  c.fillText(s,x,y)
 }
 function button(s,x,y,w,col,go){
  hits.push({x,y,w,go})
  rect(x-w/2,y-23,w,49,'#030b10');rect(x-w/2,y-23,w,45,col);rect(x-w/2+2,y-21,w-4,2,'#ffffff50')
  label(s,x,y,20,ink,w-8)
 }
 function art(img,x,y,w,h){if(img.width)c.drawImage(img,x,y,w,h)}
 function monitor(y){
  const a=e.id,n=e.night,info=detail?D.evidence(e):[],sh='#172632'
  rect(14,y-4,332,126,'#344b4e');rect(17,y-1,326,120,'#08141b')
  rect(21,y+3,318,111,'#386263')
  for(let i=0;i<9;i++)rect(21+i*12,y+19+i*4,318-24*i,95-4*i,'#ffffff0e')
  for(let i=0;i<40;i++)rect(26+i*71%289,y+28+i*37%83,i%14+4,1,'#caffeb48')
  rect(28,y+22,5,63,ink);rect(29,y+21,39,4,ink);rect(57,y+24,15,5,'#fff8bd')
  for(let i=0;i<6;i++)rect(54-i*4,y+29+i*7,21+i*9,7,'#ffffbc21')
  function shadow(x,z,dir,sz){
   for(let i=0;i<sz;i+=2)rect(x+i*dir,z+i*.33,i>sz*.75?9:6,i>sz*.41?9:6,sh)
  }
  shadow(88,y+82,1,39)
  rect(84,y+58,10,29,ink);rect(85,y+61,8,6,paper)
  let x=info.length?123:n===3?130:173,z=y+(a===5?-16:0)
  if(a!==0&&a!==5)shadow(x,y+83,a===1?-1:1,info.length||n===3?32:57)
  
  if(a===2)rect(x+4,y+81,65,6,sh)
  if(a===5)rect(x-9,y+96,54,7,sh)
  function person(x,z){
   rect(x-12,z+44,24,30,ink);rect(x-8,z+29,16,17,ink);if(e.who%2===0)rect(x-15,z+32,30,4,ink)
   rect(x-11,z+73,7,15,ink);rect(x+4,z+73,7,15,ink)
  }
  person(x,z)
  if(a===3){rect(x+11,z+28,16,20,ink);rect(x+7,z+44,13,9,ink)}
  if(a===4){rect(x-4,z+73,8,15,'#90bcb3');rect(x-2,z+73,4,15,ink)}
  if(a===6)person(x+29,z-9)
  if(n===3&&a!==11)for(let k=0;k<6;k++){
   if(a===14&&k<3)continue
   rect(178+k*23,y+37+(a===12?0:k%2*22),13,8,sh)
   rect(193+k*23,y+38+(a===12?0:k%2*22),3,6,sh)
   if(a===13){rect(178+k*23,y+79,13,8,sh);rect(178+k*23,y+37+(1-k%2)*22,13,8,sh)}
  }
  for(let i=0;i<28;i++)rect(21,y+3+i*4,318,1,'#07131827')
  rect(22,y+4,110,18,ink);label(answer===null?'●  监控 01   村口':'监控 01   定格',77,y+13,12,mint)
  if(info.length){rect(153,y+21,180,73,ink);label(info[0],243,y+42,16,mint,172);label(info[1],243,y+74,17,answer!==null&&a>=0?red:paper,172)}
  if(answer!==null&&a===0){rect(185,y+81,60,2,red);rect(185,y+106,60,2,red);label('缺影',215,y+93,14,ink)}
 }
 function tab(s,x,y,w,go,active=false){
  rect(x-w/2,y-22,w,44,active?'#42595a':'#192d36')
  label(s,x,y,15,active?paper:mint,w-5);hits.push({x,y,w,go})
 }
 function boat(y){
  for(let i=0;i<7;i++)rect(49+i*6,y+i*4,269-i*14,5,'#4a8891')
  rect(42,y-5,276,6,paper);rect(194,y-29,46,24,'#447380');rect(183,y-35,62,10,mint)
  rect(222,y-59,3,26,paper);rect(223,y-59,22,11,red)
  for(let i=0;i<6;i++)rect(82+i*32,y+6,9,4,paper)
  for(let i=0;i<15;i++)rect(25+(i*83+t*18)%270,y+29+i%3*4,23,2,mint)
 }
 function card(title,mid){
  rect(21,mid-154,318,305,'#10252c');rect(21,mid-154,318,4,mint)
  label(title,180,mid-116,25,paper,295)
 }
 function overlay(top,b){
  let mid=(b+top-36)/2,base=b-32
  if(panel==='intro'){
   card('七年前的洪水夜',mid)
   label('吴叔撑船送人，我留下看门。',180,mid-42,17)
   label('如今他去鱼塘清淤，托我值七夜班。',180,mid-6,16)
   label('两短一长。那是我俩的敲窗暗号。',180,mid+37,16,mint)
   label('水漫进岗亭，钟又停在了两点。',180,mid+79,16)
   button('查验来人',180,base,248,paper,()=>{panel=''})
  }else if(panel==='dex'){
   card('真假村民   /   '+(page+1)+' · 6',mid)
   art(faces[page],127,mid-91,106,106)
   let seen=book.seen.filter(id=>id<30&&deck.some(q=>q.id===id&&q.who===page))
   label(D.people[page]+'   '+(book.seen.includes(30+page)?'真人已见':'真人未见'),180,mid+35,19,mint)
   label('假身记录   '+seen.length+'   /   异常总计 '+book.seen.filter(x=>x<30).length+' / 30',180,mid+63,15)
   label(seen.length?D.clues[seen[seen.length-1]]:'尚无线索',180,mid+93,16,red)
   label('结局 '+book.ends.length+' / 4     '+(book.egg?'鱼塘航母已发现':'鱼塘里有什么？'),180,mid+126,14)
   pager(6,base)
  }else if(panel==='rules'){
   card('交班守则',mid)
   for(let k=0;k<=e.night;k++)label('第'+(k+1)+'夜  '+D.rules[k],180,mid-73+k*29,15,k===e.night?mint:paper,298)
   label('任一项不符就拒绝，错三次交班失败',180,mid+131,15,red)
   button('回到岗亭',180,base,248,paper,()=>{panel=''})
  }else{
   const note=mode==='note',row=note?D.diary[e.night]:D.finals[result],pond=note&&e.night===3||!note&&result===3
   card(row[0],mid)
   label(row[1],180,mid-72,17,paper,294);label(row[2],180,mid-41,16,mint,294)
   if(pond&&book.egg)boat(mid+49)
   else if(pond)button('查看鱼塘里的画',180,mid+32,234,mint,()=>{book.egg=true;commit();sound(2)})
   else{
    label(note?'第 '+(e.night+1)+' 夜交班':'结局  0'+(result+1)+'   /   04',180,mid+16,18,mint)
    let from=note?idx-6:0
    label('误放 '+faults(from,1)+'    误拒 '+faults(from,2)+'    累计错章 '+faults()+'/3',180,mid+55,16)
    if(note)label(faults(from,1)?'湿脚印一路伸到椅子下。':faults(from,2)?'窗缝里多了一张求助条。':'这一页，蓝墨水没有洇开。',180,mid+101,16)
   }
   if(note)button(e.night===6?'翻到最后一页':'接下一班',180,base,268,paper,proceed)
   else if(result===0){
    button('重值当夜',102,base,142,paper,()=>restart(true));button('从头开始',258,base,142,red,()=>restart(false))
   }else button('重新值班',180,base,260,paper,()=>restart(false))
  }
 }
 function pager(count,y){
  tab('上一条',77,y,94,()=>{page=(page+count-1)%count})
  tab('返回',180,y,90,()=>{panel=''},true)
  tab('下一条',283,y,94,()=>{page=(page+1)%count})
 }
 function render(ctx){
  c=ctx;hits=[];app.applyDesignTransform(c)
  if(detail&&!session)resume()
  if(detail&&book.run&&book.run!==run&&!run.log.length&&!mode){session=null;resume()}
  inspect()
  const H=app.H,b=Math.min(app.safe.bottom-7,H*(detail?.92:.78)),top=Math.max(app.safe.top+5,30),m=b-221
  rect(0,0,360,H,ink);art(lane,0,0,360,m)
  const w=Math.max(110,Math.min(253,m-top-(detail?78:13))),a=e.id,n=e.night,real=a<0
  let gate=answer===null?0:Math.min(age*2,1)*(answer?-1:1)
  if(panel==='log')gate=0
  if(gate>=.77&&!real){
   if(a===0&&faces[0].width)c.drawImage(faces[0],0,0,180,64,84,m-107,180,64)
  }else{
   const size=w*(1+Math.max(0,-gate)*(real?-.55:.24))
   if(e.who!==6)art(faces[e.who],174-size/2,m-size+3+Math.sin(t*2)*2,size,size)
   else{rect(121,m-188,106,145,ink);rect(100,m-198,148,24,ink);label('夜班保安',174,m-185,17);label('07',174,m-104,33,mint)}
  }
  for(let i=0;i<95;i++)rect(i*113%360,(i*83+t*(190+i%4*60))%m,1,4+i%16,'#b3e6ff55')
  if(gate<0&&!real)rect(0,0,360,m,'#b50c1436')
  for(let i=0;i<2;i++){
   let x=i?294-gate*114:-123+gate*114
   rect(x,m-171,188,10,ink);rect(x,m-60,188,12,ink)
   for(let k=0;k<8;k++){rect(x+k*25,m-171,9,157,ink);rect(x+k*25,m-171,2,157,'#425056')}
  }
  rect(0,top-4,360,34,'#06121cec')
  const night='第'+'一二三四五六七'[n]+'夜'
  label(detail?night+'  '+(idx%7+1)+'/7   02:00':'吴家村  /  夜班保安',86,top+12,15)
  label(detail?'错章  '+faults()+' / 3':night+'    02:00',243,top+12,15,mint)
  if(detail){
   const y=top+56
   tab('守则',54,y,72,()=>{panel='rules'},panel==='rules')
   tab(run.log.length?'回看':'前情',137,y,74,()=>{if(run.log.length){panel='log';page=run.log.length-1}else panel='intro'},panel==='log')
   tab('图鉴',220,y,74,()=>{panel='dex';page=0},panel==='dex')
   tab(muted?'静音':'有声',300,y,70,()=>{muted=!muted;if(muted)quiet();else play(0)})
   if(panel==='intro'||panel==='dex'||panel==='rules'||(!panel&&(mode==='note'||mode==='end'))){
    rect(0,top+82,360,H,'#08141b');overlay(top+82,b);return
   }
   if(m-top>260){
    rect(20,top+86,320,32,'#08141beb')
    label(panel==='log'?'回看   '+(page+1)+' / '+run.log.length+'    当时选择'+(answer?'开门':'拒绝'):D.memos[n][Math.floor(idx%7/3)],180,top+102,15)
   }
  }
  const x=detail?180:165,full=detail?316:275
  rect(0,m-43,360,43,'#07131af0')
  if(idx===0&&answer===null&&!detail){
   rect(33,top+43,65,27,ink)
   label('咚 咚  咚—',65,top+56,12,paper,61)
  }
  let call=detail?D.people[e.who]+'   “'+D.calls[e.who]+'”':'吴叔   “是我啊，快开门！”'
  if(detail&&idx>0&&idx%7!==0&&e.who!==6)call=D.people[e.who]+'  “'+D.lines[n][idx%7-1]+'”'
  let outcome=answer?(real?'闸开了。村民平安回家。':'闸开了。它在你身后滴水。'):real?'门外传来一声叹息，求助条塞进窗缝。':a===0?'门闩落下，窗外只剩一顶斗笠。':'铁闸合拢，雨衣瘪成一张纸。'
  label(answer===null?call:outcome,x,m-23,17,answer===null?paper:answer===real?mint:red,full)
  monitor(m)
  let clue=real?'信息相符，是真村民':detail?D.clues[a]:'吴叔脚下没有影子'
  let rule=detail?D.rules[n]:'灯在左边，人和路桩都该有右影'
  label(answer===null?rule:(real?answer?'放行':'误拒':answer?'误放':'拦截成功')+'  /  '+clue,x,b-78,16,paper,full)
  if(panel==='log')pager(run.log.length,b-31)
  else if(answer===null){
   button('拒 绝',x-69,b-31,124,red,()=>choose(false))
   button('开 门',x+70,b-31,124,mint,()=>choose(true))
  }else button(detail?faults()>=3?'查看结局':idx%7===6?'读交班条':'下一位':'继续值班   ·   七夜档案  >',x,b-31,259,paper,()=>detail?next():'enter-detail')
 }
 return {mount(a){app=a;age=1;if(detail){for(let i=1;i<6;i++)if(!faces[i])faces[i]=picture('p'+i);resume()}},unmount(){press=null},cancelPress(){press=null},update(dt){t+=dt;age+=dt;return true},render,
 onPointer(type,p){
 if(type==='pointerdown')press=p
 if(!press)return
 if(type==='pointercancel'||Math.abs(press.x-p.x)>12||Math.abs(press.y-p.y)>12){press=null;return}
 if(type==='pointerup'){press=null;if(!app.isPointInteractive(p))return
 for(const h of hits)if(Math.abs(h.x-p.x)<h.w/2&&Math.abs(h.y-p.y)<24){hits=[];sound(0);return h.go()}}
 }}
}


