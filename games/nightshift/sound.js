const tracks=[]
export function play(i){
 try{
 if(!dy.createInnerAudioContext)return
 let a=tracks[i]
 if(!a){a=dy.createInnerAudioContext();tracks[i]=a;a.src='assets/'+i+'.mp3';a.loop=i===0}
 if(i)a.stop()
 a.play()
 }catch(e){}
}
export function quiet(){for(const a of tracks)if(a)a.pause()}
