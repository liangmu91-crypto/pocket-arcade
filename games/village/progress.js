import {createCloudProgress} from './cloud-progress.js'
export const unlockedIds=new Set(), clearedSpots=new Set()
let refresh
const cloud=createCloudProgress(()=>({items:[...unlockedIds],spots:[...clearedSpots]}),data=>{
 for(const [set,list] of [[unlockedIds,data?.items],[clearedSpots,data?.spots]])
  if(Array.isArray(list)) for(const key of list) if(typeof key==='string' && key.length<64)set.add(key)
 refresh?.()
})
export function start(cb){refresh=cb;cloud.start()}
export function saveDex(){cloud.changed()}
