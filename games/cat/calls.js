// The resident is on the right. The visitor to the left answers it.
// Seconds relative to each animal's own trimmed recording (lab/catcalls21.py).
// Key the broad vowel shapes, not every ripple in the audio amplitude.
import {mix,smooth} from './rig.js'

export const callStart=.79
export const challenge=['duel','duelB','duelB','duel']
export const reply=['retort0','retort1','retort2','retort3']
export const challengeAt=[.843,.881,.871,.855]
export const replyAt=[2.664,2.673,2.707,2.679]
// Only the cat that owns the sound opens its mouth. The end of each
// long call closes into an oo before the last low resonance decays.
const voice={
 duel:[-.032,0,.086,.19,.271,.71,.394,.84,.664,.79,.804,.94,.92,.71,1.068,.32,1.26,.255,1.425,.128,1.567,0],
 duelB:[-.031,0,.124,.304,.283,.716,.454,.93,.649,.874,.85,.765,1.014,.649,1.123,.392,1.33,.286,1.455,.239,1.631,0],
 retort0:[.006,0,.106,.47,.24,.856,.37,.731,.533,.954,.742,.76,.941,.552,1.165,.457,1.369,.36,1.583,.413,1.744,.289,1.91,.234,2.09,.168,2.265,0],
 retort1:[.028,0,.14,.441,.222,.561,.274,.421,.386,.839,.482,.69,.569,0,.63,0,.741,.894,.83,.69,1.01,.344,1.118,0],
 retort2:[.008,0,.186,.177,.362,.291,.543,.62,.722,.775,.879,.882,.971,.653,1.136,.303,1.289,0],
 retort3:[.005,0,.126,.38,.243,.6,.34,.509,.569,.777,.746,.869,.851,.572,.994,0]
}
function opening(name,t){
 const a=voice[name]
 if(t<=a[0]||t>=a[a.length-2])return 0
 for(let i=2;i<a.length;i+=2){
  if(t<=a[i])return mix(a[i-1],a[i+1],smooth(a[i-2],a[i],t))
 }
 return 0
}
export function challengeJaw(k,visitor,t){
 return visitor?opening(reply[k],t-replyAt[k]):opening(challenge[k],t-challengeAt[k])
}
export function soloJaw(t){
 const u=t-callStart
 return opening('duel',u-.017)+opening('duelB',u-1.931)
}
export function meowCaption(g){
 if(g.exchange){
  const {from,to,t}=g.exchange
  const a=t-challengeAt[from],b=t-replyAt[to]
  if(a>=.035&&a<1.563)return '老吴～'
  if(b<.082)return ''
  if(to===0)return b<2.176?'嗷呜呜～':''
  if(to===1)return b<.554?'喵？':b>.673&&b<1.148?'喵！':''
  return to===2?(b<1.255?'喵呜～':''):(b<.975?'嗷！':'')
 }
 if(!g.jump)return ''
 const u=g.time-g.jump.at-callStart
 return (u>.057&&u<1.557)||(u>1.98&&u<3.531)?'老吴～':''
}

