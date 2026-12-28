export const people=['吴叔','阿兰','老周','小梅','阿川','桂姨','我']
export const calls=['是我啊，快开门！','柴火都湿了，让我进屋。','我给鱼塘送饵，开一下。','奶奶还在等我回家。','末班车走了，借条道。','给你带了热汤，开门呀。','交班吧。你该回家了。']
export const rules=['灯在左边，人和路桩都该有右影','监控里应当只有一人、双脚着地','对照胸牌，姓名、号码和村名须相符','泥地上应有左右交替的来路脚印','测温须为 36～37°C 且两次相差不超 0.3','核对住址，门牌、巷名和户主须吻合','出村时间须早于现在，日期和钟面也要对']
export const clues=[
'脚下没有影子','人影朝向左侧灯光','一人拖着两道影子',
'肩上多了一颗头','雨衣下露出第三条腿','双脚悬在半空','背后还藏着一人',
'胸牌写的是隔壁村','照片下是另一个名字','胸牌号码多了一位','编号顺序被调换',
'泥里没有脚印','只留下左脚印','三排脚印通向一个人','脚印在半路中断',
'第一次低于正常体温','两次测温相差 0.8°C','第二次超过上限','屏幕显示零下体温','体温数字缺失',
'门牌错了一号','巷名多了一个字','户主是另一位村民','门牌被抹掉了','门牌数字颠倒',
'出村时间在未来','日期是明天','分钟走到了六十','出村和进村同一刻','钟面出现了第 25 小时']
export const starts=[0,3,7,11,15,20,25,30]
export function deal(seed){
 let out=[]
 function random(n){seed=seed*16807%2147483647;return Math.floor(n*seed/2147483647)}
 for(let night=0;night<7;night++){
  let pool=[]
  for(let i=starts[night];i<starts[night+1];i++)pool.push(i)
  while(pool.length<7)pool.push(-1)
  for(let k=0;k<7;k++){
   const id=pool.splice(!night&&!k?0:random(pool.length),1)[0]
   out.push({night,id,who:id>=0?id%6:(k+night*2)%6})
  }
 }
 const i=out.findIndex(e=>e.id===28);out[i]=out[48];out[48]={night:6,id:28,who:6};return out
}
export function ending(faults,egg){
 return faults>=3?'第八个值班人':faults?'雨停之前':egg?'鱼塘起航':'天亮请交班'
}
export function evidence(e){
 let a=e.id,p=e.who,num=['18','23','37','46','59','61','07'][p],rev=num[1]+num[0],name=people[p],other=people[(p+1)%6]
 let lane=['桃','井','荷','柳','竹','茶'][p]+'巷'
 if(e.night===2)return ['登记  吴家村 '+name+' '+num,'胸牌  '+(a===7?'伍家村':'吴家村')+' '+(a===8?other:name)+' '+(a===9?num+'0':a===10?rev:num)]
 if(e.night===4)return ['体温  36～37°C',(['35.7 / 36.0','36.1 / 36.9','36.9 / 37.2','-6.5 / -6.6','36.4 / --'][a-15]||'36.'+(p+1)+' / 36.'+(p+2))+'°C']
 if(e.night===5)return ['户籍  '+lane+num+' '+name,'自报  '+(a===21?'新':'')+lane+(a===20?String(Number(num)+1):a===23?'--':a===24?rev:num)+' '+(a===22?other:name)]
 if(e.night===6)return ['现在  今日 02:00','出村  '+(['今日 02:15','明日 01:24','今日 01:60','今日 02:00','昨日 25:10'][a-25]||'昨日 21:3'+p)]
 return []
}



