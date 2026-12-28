import {max,clamp,smooth} from './rig.js'

// The eyelids, sternum, head, tongue and jaw have independent timing.
// Phase offsets are in each cat’s idle clock. One weight for interruption.
export const pace=[1,1.18,.81,.89]
export const phase=(time,k)=>(time*pace[k]+.97*k)%24.8
export function restWindow(s,k,seconds,dt){
 const age=(phase(s.time,k)-13.72)/pace[k]
 const ready=seconds>2.84+max(0,age)
 // If we enter halfway through a cycle, or a palm interrupts it, skip
 // the rest of the cycle. Ease the interruption over more than ten frames.
 s.drowsy=clamp((s.drowsy??0)+(ready?1:-1)*dt/(ready?.5:.45))
}
export function yawnMotion(s,k){
 const t=phase(s.time,k)-13.72
 const weight=s.drowsy==null?s.idle:smooth(0,1,s.drowsy)
 if(!weight||t<-.18||t>2.83)return quiet
 const ease=(a,b)=>smooth(a,b,t)
 const beat=(a,b,c,d)=>weight*ease(a,b)*(1-ease(c,d))
 const delay=[-.046,.029,.103,0][k],width=[.054,-.083,.083,0][k]
 // Domestic profile study: an unhurried jaw drop before the eyes squeeze
 // closed, the nose lifts near the top, then the tongue hooks inward.
 const inhale=beat(-.17,.69+delay,.97+delay,2.16),sigh=beat(1.94+width,2.32,2.39,2.82)
 const lids=.24*beat(.09,.59,1.9,2.64)+.76*beat(.43+delay,.991+delay,2.081+width,2.71)
 const lift=.12*beat(.31,.89,1.67,2.35)+.88*beat(.79+delay,1.646+width,1.67+width,2.42)
 const start=1.646+width,relax=clamp((t-start)/.786)
 const end=relax<.18?relax*relax/.36:relax>.82?.82-(1-relax)**2/.36:relax-.09
 const close=1-end/.82
 const gape=weight*(.413*ease(.297,.988+delay)+.587*ease(.801+delay,1.642+width))*close
 const tip=beat(1.381+delay,1.878+width,1.906+width,2.21+width)*[.84,.74,.96,1][k]
 const sway=beat(.041,1.42,1.87,2.78)
 return {inhale,sigh,lids,lift,gape,tip,sway}
}
const quiet={inhale:0,sigh:0,lids:0,lift:0,gape:0,tip:0,sway:0}
