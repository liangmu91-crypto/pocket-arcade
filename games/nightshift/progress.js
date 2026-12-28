import {createCloudProgress} from './cloud-progress.js'
export const book={seen:[],ends:[],egg:false,run:null}
let notify,dirty=false
export function restore(data){
 if(!data)return
 for(const key of ['seen','ends'])if(Array.isArray(data[key]))for(const id of data[key])if(!book[key].includes(id))book[key].push(id)
 book.egg=book.egg||data.egg===true
 const r=data.run
 if(!dirty&&r&&Number.isInteger(r.seed)&&r.seed>0&&Array.isArray(r.log)&&r.log.length<=49&&r.log.every(x=>typeof x==='boolean'))book.run=r
 notify?.()
}
const cloud=createCloudProgress(()=>book,restore)
export function start(cb){notify=cb;cloud.start()}
export function save(){dirty=true;cloud.changed()}
