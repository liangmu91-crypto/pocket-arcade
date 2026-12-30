import { createCloudProgress } from './cloud-progress.js';
import { resolveSafeRegions, centeredBand, isPointInteractive } from './safe-layout.js';
import feed from './scenes/feed.js';

const ready = dy.deferFeedReady();
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const ctx = canvas.getContext('2d');
const images = new Map();
function image(src) {
  if (!images.has(src)) {
    const im = new Image();
    im.onerror = () => console.warn('图片加载失败', src);
    im.src = src;
    images.set(src, im);
  }
  return images.get(src);
}
const imgBg = image('assets/0.jpg');
const imgPain1 = image('assets/1.png');
const imgPain2 = image('assets/2.png');
const imgPain3 = image('assets/3.png');
const imgPainHit = image('assets/4.png');
let font = 'sans-serif';
let scene = feed;
let snapshot = null;
let visible = true;
let started = false;
let touched = false;
let caption = null;
let captionEnd = 0;
let meme = false;
let movementId = null;
let currentVoice;
let currentVoiceActive = false;
let currentVoiceUntil = 0;
let currentVoicePriority = 0;
let shinraVoice = null;
let shinraVoiceActive = false;
let shinraVoiceUntil = 0;
const effects = new Map();

function stopCurrentVoice() {
  currentVoiceActive = false;
  currentVoiceUntil = 0;
  currentVoicePriority = 0;
  if (currentVoice) {
    try { currentVoice.stop(); } catch (_) {}
  }
}
function stopShinraVoice() {
  shinraVoiceActive = false;
  shinraVoiceUntil = 0;
  if (shinraVoice) {
    try { shinraVoice.stop(); } catch (_) {}
  }
}
function isShinraVoiceLocked() {
  return shinraVoiceActive && performance.now() < shinraVoiceUntil;
}
function ensureShinraVoice() {
  if (shinraVoice) return shinraVoice;
  const sound = dy.createInnerAudioContext();
  sound.src = VOICE_DATA.pain_shinra.src;
  sound.volume = 1;
  sound.onEnded?.(() => { shinraVoiceActive = false; shinraVoiceUntil = 0; });
  sound.onError?.(() => { shinraVoiceActive = false; shinraVoiceUntil = 0; });
  shinraVoice = sound;
  return sound;
}
function playShinraVoice() {
  const info = VOICE_DATA.pain_shinra;
  stopCurrentVoice();
  caption = info;
  captionEnd = elapsedMs + (info.duration || 2350);
  if (!visible || !touched) return;
  try {
    const sound = ensureShinraVoice();
    // stop() fires dystop synchronously in douyin-web-sdk, so reset state BEFORE marking active.
    sound.stop();
    shinraVoiceActive = true;
    shinraVoiceUntil = performance.now() + 2450;
    sound.play();
  } catch (error) {
    shinraVoiceActive = false;
    shinraVoiceUntil = 0;
    console.warn('神罗配音', error);
  }
}
function stopAudio() {
  stopCurrentVoice();
  stopShinraVoice();
  for (const sound of effects.values()) {
    try { sound.stop(); } catch (_) {}
  }
}
function playSfx(kind) {
  if (!visible || !touched) return;
  try {
    if (!effects.has(kind)) {
      const sound = dy.createInnerAudioContext();
      sound.src = 'assets/' + kind + '.mp3';
      sound.volume = 0.65;
      effects.set(kind, sound);
    }
    const sound = effects.get(kind);
    sound.stop();
    sound.play();
  } catch (error) { console.warn('音效', error); }
}
// Use game time so that tab switches and pauses never accumulate voice events.
let nextRiceMs = 7000;
function beginRoundAudio(skipOpening = false) {
  if (touched) return;
  touched = true;
  if (!skipOpening) {
    speakLine('rice_opening', false);
  }
}
function updateRiceVoice() {
  if (elapsedMs >= nextRiceMs) {
    const now = performance.now();
    if (isShinraVoiceLocked() || (currentVoiceActive && now < currentVoiceUntil && currentVoicePriority >= (VOICE_DATA.rice_opening.priority || 3))) {
      nextRiceMs = elapsedMs + 1000;
      return;
    }
    nextRiceMs += 10000;
    speakLine('rice_opening', false);
  }
}
function speakLine(key, force, override = false) {
  const info = VOICE_DATA[key];
  if (!info) return;
  if (gameState === 'playing' && !override && isShinraVoiceLocked()) return;
  const now = performance.now();
  const dur = info.duration || (key === 'pain_intro' ? 9700 : 2300);
  const priority = info.priority || 1;
  if (!override && currentVoiceActive && now < currentVoiceUntil) {
    if (!force) return;
    if (gameState === 'playing' && priority <= currentVoicePriority) return;
  }
  caption = info;
  captionEnd = elapsedMs + dur;
  if (!visible || !touched) return;
  try {
    if (override) stopShinraVoice();
    if (currentVoice) {
      try { currentVoice.destroy(); } catch (_) {}
      currentVoice = null;
    }
    const sound = dy.createInnerAudioContext();
    sound.src = info.src;
    sound.onEnded?.(() => {
      if (currentVoice === sound) {
        currentVoiceActive = false;
        currentVoiceUntil = 0;
        currentVoicePriority = 0;
      }
    });
    sound.onError?.(() => {
      if (currentVoice === sound) {
        currentVoiceActive = false;
        currentVoiceUntil = 0;
        currentVoicePriority = 0;
      }
    });
    currentVoice = sound;
    currentVoiceActive = true;
    currentVoiceUntil = now + dur;
    currentVoicePriority = priority;
    sound.play();
  } catch (error) {
    currentVoiceActive = false;
    currentVoiceUntil = 0;
    currentVoicePriority = 0;
    console.warn('配音', error);
  }
}


const SHINRA_CD_MS = 5000;
const SHINRA_BURST_MS = 380;
const MAX_HP = 100;

// --- Authentic Japanese Seiyuu Audio Assets (Inlined to base64 MP3 Data URIs) ---
const VOICE_DATA = {
  rice_opening: {
    src: "assets/rice-opening.mp3",
    speaker: "【天道 · 一袋米】",
    cn: "一袋米要扛几楼！",
    meme: "一袋米要扛几楼！",
    jp: "痛みを感じろ！",
    duration: 2200,
    priority: 3
  },
  pain_intro: {
    src: "assets/6.mp3",
    speaker: "【天道】",
    cn: "感受痛楚吧，思考痛楚吧，接受痛楚吧，知晓痛楚吧！",
    meme: "一袋米要扛几楼！一袋米要扛二楼！一袋米有好多累！一袋米要我洗嘞！",
    jp: "痛みを感じろ。痛みを考えろ。痛みを受け取れ。痛みを知れ。",
    duration: 9700,
    priority: 3
  },
  pain_shinra: {
    src: "assets/7.mp3",
    speaker: "【天道 · 轮回眼】",
    cn: "神罗天征！！",
    meme: "辛辣天森！！（全部给我弹飞！）",
    jp: "神羅天征！！",
    duration: 2350,
    priority: 6
  },
  pain_rice_short: {
    src: "assets/8.mp3",
    speaker: "【天道 · 一袋米】",
    cn: "感受痛楚吧！思考痛楚吧！（一袋米要扛几楼！）",
    meme: "一袋米要扛几楼！一袋米要扛二楼！！",
    jp: "痛みを感じろ！痛みを考えろ！",
    duration: 5100,
    priority: 4
  },
  pain_kami_2: {
    src: "assets/9.mp3",
    speaker: "【天道 · 神之威严】",
    cn: "跪下吧……我是神！",
    meme: "扛米也要跪下！我是神（私は神だ）！",
    jp: "ひざまずけ…私は、神だ。",
    duration: 4300,
    priority: 4
  },
  pain_kami: {
    src: "assets/10.mp3",
    speaker: "【天道 · 神之宣言】",
    cn: "我是神。",
    meme: "我就是神！（谁敢不服！）",
    jp: "私は、神だ。",
    duration: 2500,
    priority: 4
  },
  pain_sekai: {
    src: "assets/11.mp3",
    speaker: "【天道 · 超神罗】",
    cn: "从现在起——让世界感受痛楚！！",
    meme: "从现在起——扛米上天台感受痛楚！！",
    jp: "ここより、世界に痛みを！！",
    duration: 3300,
    priority: 4
  },
  pain_damage: {
    src: "assets/12.mp3",
    speaker: "【天道 · 晓袍破损】",
    cn: "不知晓痛楚之人，绝不会理解真正的和平！",
    meme: "衣服破了也要扛米！你根本不懂真正的痛楚！",
    jp: "痛みを知らぬ者に、本当の平和は分からん！",
    duration: 4200,
    priority: 5
  },
  pain_collapse: {
    src: "assets/13.mp3",
    speaker: "【天道 · 画风崩坏】",
    cn: "但我的痛苦，在你之上啊啊啊！！",
    meme: "但我的画风，在你之上啊啊啊！！",
    jp: "俺の痛みは、お前以上だ！！",
    duration: 3700,
    priority: 5
  },
  jutsu_katon: {
    src: "assets/14.mp3",
    speaker: "【暗部 · 火遁班】",
    cn: "火遁·豪火球之术！",
    meme: "火遁·豪火球之术！",
    jp: "火遁・豪火球の術！",
    duration: 2500,
    priority: 1
  },
  jutsu_raikiri: {
    src: "assets/15.mp3",
    speaker: "【雷遁上忍】",
    cn: "雷遁·雷切！",
    meme: "雷遁·雷切！",
    jp: "雷遁・雷切！",
    duration: 1850,
    priority: 1
  },
  jutsu_rasen: {
    src: "assets/16.mp3",
    speaker: "【风遁忍者】",
    cn: "风遁·螺旋手里剑！",
    meme: "风遁·螺旋手里剑！",
    jp: "風遁・螺旋手裏剣！",
    duration: 3300,
    priority: 3
  },
  jutsu_goryuka: {
    src: "assets/17.mp3",
    speaker: "【上忍】",
    cn: "火遁·豪龙火之术！",
    meme: "火遁·豪龙火之术！",
    jp: "火遁・豪龍火の術！",
    duration: 2800,
    priority: 1
  },
  jutsu_odama: {
    src: "assets/18.mp3",
    speaker: "【仙术忍者】",
    cn: "仙法·超大玉螺旋丸！",
    meme: "仙法·超大玉螺旋丸！",
    jp: "仙法・超大玉螺旋丸！",
    duration: 3200,
    priority: 2
  },
  jutsu_hosenka: {
    src: "assets/19.mp3",
    speaker: "【火遁精英】",
    cn: "火遁·凤仙火之术！",
    meme: "火遁·凤仙火连发！",
    jp: "火遁・鳳仙火の術！",
    duration: 1950,
    priority: 1
  },
  jutsu_haisekisho: {
    src: "assets/20.mp3",
    speaker: "【灰焰上忍】",
    cn: "火遁·灰积烧！",
    meme: "火遁·抽烟点灰积烧！",
    jp: "火遁・灰積焼！",
    duration: 2250,
    priority: 1
  },
  jutsu_gokamekkyaku: {
    src: "assets/21.mp3",
    speaker: "【火遁宗师】",
    cn: "火遁·豪火灭却！",
    meme: "火遁·全屏火海你起舞吗！",
    jp: "火遁・豪火滅却！",
    duration: 2800,
    priority: 2
  },
  jutsu_raiju: {
    src: "assets/22.mp3",
    speaker: "【雷遁上忍】",
    cn: "雷遁·雷兽追牙！",
    meme: "雷遁·放狗咬天道！",
    jp: "雷遁・雷獣追牙！",
    duration: 2400,
    priority: 1
  },
  jutsu_shinkugyoku: {
    src: "assets/23.mp3",
    speaker: "【风遁暗部】",
    cn: "风遁·真空玉！",
    meme: "风遁·根部空气炮！",
    jp: "風遁・真空玉！",
    duration: 3250,
    priority: 1
  },
  jutsu_suiryudan: {
    src: "assets/24.mp3",
    speaker: "【水遁宗师】",
    cn: "水遁·水龙弹之术！",
    meme: "水遁·44个印水龙弹！",
    jp: "水遁・水龍弾の術！",
    duration: 2700,
    priority: 1
  },
  jutsu_yominuma: {
    src: "assets/25.mp3",
    speaker: "【土遁豪杰】",
    cn: "土遁·黄泉沼！",
    meme: "土遁·全员陷泥潭！",
    jp: "土遁・黄泉沼！",
    duration: 1950,
    priority: 1
  },
  jutsu_kagemane: {
    src: "assets/26.mp3",
    speaker: "【影秘术忍者】",
    cn: "影子模仿术！",
    meme: "真麻烦啊·影子模仿术！",
    jp: "影真似の術！",
    duration: 1400,
    priority: 1
  },
  jutsu_nikudan: {
    src: "assets/27.mp3",
    speaker: "【倍化秘术忍者】",
    cn: "肉弹战车！",
    meme: "谁说我胖·肉弹战车！",
    jp: "肉弾戦車！",
    duration: 1800,
    priority: 1
  },
  jutsu_chobaika: {
    src: "assets/28.mp3",
    speaker: "【倍化秘术上忍】",
    cn: "超倍化之术！",
    meme: "如来神掌·超倍化之术！",
    jp: "超倍化の術！",
    duration: 2150,
    priority: 2
  },
  jutsu_kusho: {
    src: "assets/29.mp3",
    speaker: "【柔拳精英】",
    cn: "八卦空掌！",
    meme: "白眼锁敌·八卦空掌！",
    jp: "八卦空掌！",
    duration: 2000,
    priority: 1
  },
  jutsu_soshiken: {
    src: "assets/30.mp3",
    speaker: "【柔拳忍者】",
    cn: "柔步双狮拳！",
    meme: "全力出击·柔步双狮拳！",
    jp: "柔歩双獅拳！",
    duration: 2400,
    priority: 2
  },
  jutsu_kikaichu: {
    src: "assets/31.mp3",
    speaker: "【控虫秘术忍者】",
    cn: "秘术·寄坏虫之术。",
    meme: "别无视我·寄坏虫群！",
    jp: "秘術・寄壊蟲の術。",
    duration: 2950,
    priority: 1
  },
  jutsu_gatsuga: {
    src: "assets/32.mp3",
    speaker: "【兽牙秘术忍者】",
    cn: "牙通牙！！",
    meme: "人兽合一·双钻牙通牙！",
    jp: "牙通牙！！",
    duration: 1050,
    priority: 1
  },
  jutsu_shintenshin: {
    src: "assets/33.mp3",
    speaker: "【精神秘术忍者】",
    cn: "心转身之术！",
    meme: "方向反转·心转身之术！",
    jp: "心転身の術！",
    duration: 1800,
    priority: 1
  },
  jutsu_jukai: {
    src: "assets/34.mp3",
    speaker: "【木遁宗师】",
    cn: "木遁·树界降诞！",
    meme: "大地绿化·树界降诞！",
    jp: "木遁・樹界降誕！",
    duration: 2800,
    priority: 2
  },
  jutsu_goemon: {
    src: "assets/35.mp3",
    speaker: "【仙术豪杰】",
    cn: "仙法·五右卫门！",
    meme: "沸腾油锅·仙法五右卫门！",
    jp: "仙法・五右衛門！",
    duration: 2250,
    priority: 2
  },
  jutsu_yagai: {
    src: "assets/36.mp3",
    speaker: "【体术豪杰 · 八门】",
    cn: "夜凯！！",
    meme: "一脚踢出大结局·夜凯！！",
    jp: "夜ガイ！！",
    duration: 1150,
    priority: 2
  },
  jutsu_kamui: {
    src: "assets/37.mp3",
    speaker: "【瞳术上忍 · 空间】",
    cn: "神威！！",
    meme: "时空间吸尘器·神威！",
    jp: "神威！！",
    duration: 1100,
    priority: 2
  },
  jutsu_amaterasu: {
    src: "assets/38.mp3",
    speaker: "【瞳术精英 · 黑炎】",
    cn: "天照。",
    meme: "烧不灭的黑炎·天照。",
    jp: "天照。",
    duration: 1250,
    priority: 2
  },
  jutsu_hiraishin: {
    src: "assets/39.mp3",
    speaker: "【时空忍者 · 闪光】",
    cn: "飞雷神·二段！",
    meme: "黄色闪光瞬移砸顶！",
    jp: "飛雷神・二の段！",
    duration: 1900,
    priority: 2
  },
  jutsu_kirin: {
    src: "assets/40.mp3",
    speaker: "【雷遁精英】",
    cn: "雷遁·麒麟！！",
    meme: "随雷鸣一起消散吧·麒麟！",
    jp: "雷遁・麒麟！！",
    duration: 2200,
    priority: 2
  },
  jutsu_bijudama: {
    src: "assets/41.mp3",
    speaker: "【狂暴尾兽】",
    cn: "尾兽玉！！",
    meme: "暴走狂兽·尾兽玉！",
    jp: "尾獣玉！！",
    duration: 2250,
    priority: 2
  }
};
// --- Authentic 2D Anime VFX Sprite Atlas ---
const VFX_PATHS = {
  vfx_katon: "assets/42.png",
  vfx_goryuka: "assets/43.png",
  vfx_rasenshuriken: "assets/44.png",
  vfx_odama: "assets/45.png",
  vfx_fire_wall: "assets/46.png",
  vfx_gatsuga: "assets/47.png",
  vfx_raikiri: "assets/48.png",
  vfx_raiju: "assets/49.png",
  vfx_kirin: "assets/50.png",
  vfx_suiryudan: "assets/51.png",
  vfx_soshiken: "assets/52.png",
  vfx_bijudama: "assets/53.png",
  vfx_fuma: "assets/54.png",
  vfx_hiraishin: "assets/55.png",
  vfx_nikudan: "assets/56.png",
  vfx_jukai: "assets/57.png",
  vfx_amaterasu: "assets/58.png",
  vfx_yominuma: "assets/59.png",
  vfx_yagai: "assets/60.png",
  vfx_kamui: "assets/61.png",
  vfx_kusho: "assets/62.png",
  vfx_chobaika: "assets/63.png",
  vfx_shintenshin: "assets/64.png",
  vfx_haisekisho: "assets/65.png",
  vfx_rasen_crater: "assets/66.png",
  sheet_katon: "assets/67.png",
  sheet_rasen_boom: "assets/68.png",
  sheet_suiryudan: "assets/69.png",
  sheet_shinra: "assets/70.png"
};
const VFX_IMGS = {};
Object.keys(VFX_PATHS).forEach(function (k) {
  const im = image(VFX_PATHS[k]);
  VFX_IMGS[k] = im;
});
function drawVfxSprite(key, size, rot, flipYIfLeft, alpha) {
  const im = VFX_IMGS[key];
  if (!im || !im.complete || im.naturalWidth === 0) return false;
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (rot) ctx.rotate(rot);
  if (flipYIfLeft && Math.cos(rot) < 0) ctx.scale(1, -1);
  const aspect = im.naturalWidth / im.naturalHeight;
  let dw = size, dh = size;
  if (aspect > 1) dh = size / aspect;
  else dw = size * aspect;
  ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  return true;
}
function drawAnimSheet(key, frameIdx, drawW, drawH, rot, flipYIfLeft, alpha, additive) {
  const im = VFX_IMGS[key];
  if (!im || !im.complete || im.naturalWidth === 0) return false;
  const fi = ((Math.floor(frameIdx) % 8) + 8) % 8;
  const col = fi % 4;
  const row = Math.floor(fi / 4);
  const fw = im.naturalWidth / 4;
  const fh = im.naturalHeight / 2;
  ctx.save();
  if (additive) ctx.globalCompositeOperation = 'lighter';
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (rot) ctx.rotate(rot);
  if (flipYIfLeft && Math.cos(rot) < 0) ctx.scale(1, -1);
  ctx.drawImage(im, col * fw, row * fh, fw, fh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();
  return true;
}
// --- END VFX ATLAS ---

let painLineIdx = 0;
const PAIN_TAP_LINES = ['pain_kami', 'pain_rice_short', 'pain_kami_2', 'pain_intro', 'pain_sekai'];
const JUTSU_CATALOG = [
  { id: 'kunai', cat: 'elem', name: '苦无连弹', jp: 'クナイ連弾', caster: '下忍', voice: null, tip: '高速直线忍具 · 神罗天征全弹飞' },
  { id: 'fuma', cat: 'elem', name: '影手里剑·风魔手里剑', jp: '風魔手裏剣', caster: '中忍', voice: null, tip: '大号旋转手里剑 · 神罗天征反弹碎敌' },
  { id: 'katon', cat: 'elem', name: '火遁·豪火球之术', jp: '火遁・豪火球の術', caster: '火遁班', voice: 'jutsu_katon', tip: '喷射膨胀巨型火球+地面焦痕 · 神罗天征正面弹飞' },
  { id: 'hosenka', cat: 'elem', name: '火遁·凤仙火之术', jp: '火遁・鳳仙火の術', caster: '火遁/瞳术精英', voice: 'jutsu_hosenka', tip: '5连扇形散射火球(暗藏手里剑) · 神罗天征清场' },
  { id: 'goryuka', cat: 'elem', name: '火遁·豪龙火之术', jp: '火遁・豪龍火の術', caster: '上忍', voice: 'jutsu_goryuka', tip: '咆哮火龙头微追踪 · 神罗天征弹飞' },
  { id: 'haisekisho', cat: 'elem', name: '火遁·灰积烧', jp: '火遁・灰積焼', caster: '灰焰上忍', voice: 'jutsu_haisekisho', tip: '烟灰云延时爆燃 · 爆前神罗天征吹散' },
  { id: 'gokamekkyaku', cat: 'elem', name: '火遁·豪火灭却', jp: '火遁・豪火滅却', caster: '火遁宗师', voice: 'jutsu_gokamekkyaku', tip: '全屏赤红火海墙 · 神罗天征正面撕开安全通道' },
  { id: 'raikiri', cat: 'elem', name: '雷遁·雷切', jp: '雷遁・雷切', caster: '精英上忍', voice: 'jutsu_raikiri', tip: '瞄准线后瞬发雷刺 · 预警期可神罗震断' },
  { id: 'raiju', cat: 'elem', name: '雷遁·雷兽追牙', jp: '雷遁・雷獣追牙', caster: '精英上忍', voice: 'jutsu_raiju', tip: '带尾链蓝白雷狼折线扑咬 · 神罗震碎' },
  { id: 'shinkugyoku', cat: 'elem', name: '风遁·真空玉', jp: '風遁・真空玉', caster: '风遁暗部', voice: 'jutsu_shinkugyoku', tip: '高速压缩气弹碰壁反弹 · 神罗弹飞' },
  { id: 'suiryudan', cat: 'elem', name: '水遁·水龙弹之术', jp: '水遁・水龍弾の術', caster: '水遁宗师', voice: 'jutsu_suiryudan', tip: '蜿蜒蛇行多段水龙 · 神罗震散龙头' },
  { id: 'yominuma', cat: 'elem', name: '土遁·黄泉沼', jp: '土遁・黄泉沼', caster: '土遁豪杰', voice: 'jutsu_yominuma', tip: '地面泥沼减速45% · 绕开或用神罗清周边弹幕' },

  { id: 'rasenshuriken', cat: 'clan', name: '风遁·螺旋手里剑', jp: '風遁・螺旋手裏剣', caster: '风遁忍者', voice: 'jutsu_rasen', tip: '锁定定点范围爆破并留下深坑 · 飞行途中可用神罗弹飞！' },
  { id: 'odama', cat: 'clan', name: '仙法·超大玉螺旋丸', jp: '仙法・超大玉螺旋丸', caster: '仙术忍者', voice: 'jutsu_odama', tip: '巨型高伤查克拉球 · 神罗天征震飞' },
  { id: 'kagemane', cat: 'clan', name: '影子模仿术', jp: '影真似の術', caster: '影秘术忍者', voice: 'jutsu_kagemane', tip: '贴地黑影追踪触碰定身 · 神罗震断影带' },
  { id: 'nikudan', cat: 'clan', name: '肉弹战车', jp: '肉弾戦車', caster: '倍化秘术忍者', voice: 'jutsu_nikudan', tip: '大体积肉球撞墙反弹2次 · 神罗弹飞出屏' },
  { id: 'chobaika', cat: 'clan', name: '超倍化之术', jp: '超倍化の術', caster: '倍化秘术上忍', voice: 'jutsu_chobaika', tip: '红圈预警巨掌砸地+碎石环 · 远离或神罗弹偏' },
  { id: 'kusho', cat: 'clan', name: '八卦空掌', jp: '八卦空掌', caster: '柔拳精英', voice: 'jutsu_kusho', tip: '冰蓝真空掌印高速三连射 · 神罗全数弹散' },
  { id: 'soshiken', cat: 'clan', name: '柔步双狮拳', jp: '柔歩双獅拳', caster: '柔拳忍者', voice: 'jutsu_soshiken', tip: '双电光蓝狮头弧线夹击 · 神罗震散虚影' },
  { id: 'kikaichu', cat: 'clan', name: '寄坏虫之术', jp: '秘術・寄壊蟲の術', caster: '控虫秘术忍者', voice: 'jutsu_kikaichu', tip: '深紫黑虫群软追踪 · 神罗一键大面积吹散' },
  { id: 'gatsuga', cat: 'clan', name: '牙通牙', jp: '牙通牙', caster: '兽牙秘术忍者', voice: 'jutsu_gatsuga', tip: '双龙卷钻头对角交叉冲锋 · 神罗弹偏' },
  { id: 'shintenshin', cat: 'clan', name: '心转身之术', jp: '心転身の術', caster: '精神秘术忍者', voice: 'jutsu_shintenshin', tip: '极速紫光精神束命中方向混乱 · 神罗震碎免疫' },
  { id: 'jukai', cat: 'clan', name: '木遁·树界降诞', jp: '木遁・樹界降誕', caster: '木遁宗师', voice: 'jutsu_jukai', tip: '木藤障碍墙切割地形 · 神罗震碎近身树根' },
  { id: 'goemon', cat: 'clan', name: '仙法·五右卫门', jp: '仙法・五右衛門', caster: '仙术豪杰', voice: 'jutsu_goemon', tip: '宽幅炽橙火油海推进 · 神罗正面劈开缺口' },

  { id: 'yagai', cat: 'boss', name: '夜凯', jp: '夜ガイ', caster: '体术豪杰', voice: 'jutsu_yagai', tip: '血红蒸汽巨龙高速锁轴突刺 · 须极限横向走位' },
  { id: 'kamui', cat: 'boss', name: '神威', jp: '神威', caster: '精英上忍', voice: 'jutsu_kamui', tip: '紫黑空间漩涡强力吸扯 · 神罗打破引力脱困' },
  { id: 'amaterasu', cat: 'boss', name: '天照', jp: '天照', caster: '火遁/瞳术精英', voice: 'jutsu_amaterasu', tip: '写轮眼锁定后残留5.5s不灭黑炎 · 须绕行避开' },
  { id: 'hiraishin', cat: 'boss', name: '飞雷神·二段', jp: '飛雷神・二の段', caster: '时空忍者', voice: 'jutsu_hiraishin', tip: '金光苦无插地后瞬移砸螺旋丸 · 提前神罗弹走苦无' },
  { id: 'kirin', cat: 'boss', name: '雷遁·麒麟', jp: '雷遁・麒麟', caster: '雷遁精英', voice: 'jutsu_kirin', tip: '积雨云压暗天色+天降青蓝雷龙 · 紧盯落雷圈撤离' },
  { id: 'bijudama', cat: 'boss', name: '尾兽玉', jp: '尾獣玉', caster: '狂暴尾兽', voice: 'jutsu_bijudama', tip: '黑紫阴阳查克拉巨球 · 神罗可强行弹偏轨迹' }
];
const encounteredJutsu = new Set();
function fmtTime(ms) {
  const s = Math.max(0, ms / 1000);
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const t = Math.floor((s * 10) % 10);
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + t;
}
// --- Arena Dimensions & Game State ---
let W = 390;
let H = 693;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

// 0.5s Instant Start on Load (Douyin Xiaozhan standard!)
let gameState = 'playing'; // playing, paused, gameover, gallery, poster
let rafId = null;
let lastTs = 0;

let joystick = null;
let pointerFollow = false;

const player = {
  x: 195,
  y: 360,
  vx: 0,
  vy: 0,
  targetX: null,
  targetY: null,
  hitboxR: 12,
  baseSpeed: 390,
  hp: MAX_HP,
  trailHp: MAX_HP,
  visualStage: 1, // 1: Full, 2: <=66% Torn Cloak, 3: <=33% Stage 3 Facial Collapse
  invulnMs: 0,
  hitTremorMs: 0,
  shinraCdMs: 0,
  shinraActiveMs: 0,
  shinraWaveR: 0,
  shinraWaveMaxR: 820,
  shinraOriginX: 195,
  shinraOriginY: 360,
  shinraClearedCount: 0,
  shinraRadius: 96,
  bobPhase: 0,
  stretchX: 1,
  stretchY: 1,
  skewAngle: 0,
  ghosts: [],
  slowMs: 0,
  rootMs: 0,
  confuseMs: 0,
  hitRecoilMs: 0,
  kbVx: 0,
  kbVy: 0,
  hitDir: 1
};

let kamiSpoken = false;
let elapsedMs = 0;
let waveLv = 1;
let deflectedTotal = 0;
const streakGoal = 2;
let streak = 0;
let goldEarned = false;
let detailCast = false;
let feedbackUntil = 0;
let lastKillerJutsu = '火遁·豪火球之术';
let spawnTimerMs = 900;
let ambushTimerMs = 13500;
let shakeMs = 0;
let shakePower = 0;
let impactFlashMs = 0;
let hitStopMs = 0;
let impactStars = [];

let projectiles = [];
let telegraphs = [];
let hazards = [];
let particles = [];
let clothScraps = [];
let shockwaves = [];
let targetRipples = [];
let callouts = [];
let craterCracks = [];
let terrainCraters = [];
let scorchMarks = [];
let waterPuddles = [];
let rain = [];

function initRain() {
  rain = [];
  for (let i = 0; i < 48; i++) {
    rain.push({
      x: Math.random() * W,
      y: Math.random() * H,
      len: 11 + Math.random() * 14,
      spd: 460 + Math.random() * 200
    });
  }
}

function resizeStage() {
  W = window.innerWidth;
  H = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Spacious dodge balance: repulsion dome ~24% of width, tiny character ~13.5% of width
  player.shinraRadius = Math.max(82, Math.min(126, W * 0.245));
  player.baseSpeed = Math.max(350, W * 0.98);
  player.hitboxR = Math.max(10, Math.min(14, W * 0.031));

  clampPlayerPos();
  if (rain.length === 0) initRain();
  drawScene();
}

function getSafeBounds() {
  // Keep character inside the spacious open crater floor
  return {
    minX: W * 0.09,
    maxX: W * (scene.drag ? 0.91 : 0.78),
    minY: Math.min(layout().top + 188,layout().skillY - 108),
    maxY: layout().skillY - 68
  };
}

function clampPlayerPos() {
  const b = getSafeBounds();
  player.x = Math.max(b.minX, Math.min(b.maxX, player.x));
  player.y = Math.max(b.minY, Math.min(b.maxY, player.y));
}

function surroundPlayer() {
  const { top, skillY } = layout();
  const centerY = (top + 162 + skillY - 54) / 2;
  player.y = centerY;
  player.startY = centerY;
  const radiusX = Math.min(W * 0.28, 116);
  const radiusY = Math.min(96, Math.max(44, centerY - top - 183));
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * Math.PI / 4;
    const dx = Math.cos(angle) * radiusX;
    const dy = Math.sin(angle) * radiusY;
    projectiles.push({
      kind: i % 2 ? 'fuma' : 'hosenka', title: i % 2 ? '风魔手里剑' : '凤仙火之术',
      x: player.x + dx, y: centerY + dy, vx: -dx / 3.8, vy: -dy / 3.8,
      angle: Math.atan2(-dy, -dx), spin: angle, r: 13, dmg: 7,
      openingVolley: true, homing: 0, deflected: false, lifeMs: 8000
    });
  }
}

function resetMatch() {
  nextRiceMs = 7000;
  stopCurrentVoice();
  stopShinraVoice();
  caption = null;
  captionEnd = 0;
  kamiSpoken = false;
  cancelMovement();
  elapsedMs = 0;
  waveLv = 1;
  deflectedTotal = 0;
  streak = 0;
  goldEarned = false;
  feedbackUntil = 0;
  detailCast = false;
  lastKillerJutsu = '火遁·豪火球之术';
  spawnTimerMs = 1600;
  ambushTimerMs = 13500;
  shakeMs = 0;
  impactFlashMs = 0;

  player.x = W * 0.5;
  player.y = H * 0.52;
  player.vx = 0;
  player.vy = 0;
  player.targetX = null;
  player.targetY = null;
  player.hp = MAX_HP;
  player.trailHp = MAX_HP;
  player.visualStage = 1;
  player.invulnMs = 700;
  player.hitTremorMs = 0;
  player.shinraCdMs = 0;
  player.shinraActiveMs = 0;
  player.shinraWaveR = 0;
  player.shinraClearedCount = 0;
  player.stretchX = 1;
  player.stretchY = 1;
  player.skewAngle = 0;
  player.ghosts = [];

  player.slowMs = 0;
  player.rootMs = 0;
  player.confuseMs = 0;
  player.hitRecoilMs = 0;
  player.kbVx = 0;
  player.kbVy = 0;
  hitStopMs = 0;
  impactStars = [];
  projectiles = [];
  telegraphs = [];
  hazards = [];
  particles = [];
  clothScraps = [];
  shockwaves = [];
  targetRipples = [];
  callouts = [];
  craterCracks = [];
  terrainCraters = [];
  scorchMarks = [];
  waterPuddles = [];
  surroundPlayer();
}

// --- Check & Trigger Stage 2 (<=66% Torn Cloak) & Stage 3 (<=33% Facial Collapse) ---
function checkVisualStageTransitions() {
  if (player.hp <= 66.6 && player.visualStage === 1) {
    player.visualStage = 2;
    speakLine('pain_damage', true);

    // Torn Akatsuki Cloak Fabric Burst (Clean 2D anime scraps, zero blood!)
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 190;
      clothScraps.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        rot: Math.random() * 6,
        vRot: (Math.random() - 0.5) * 14,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: i % 3 === 0 ? '#dc2626' : '#18181b',
        life: 720,
        maxLife: 720
      });
    }
    callouts.push({
      x: player.x,
      y: player.y - 42,
      text: '晓袍撕裂！黑棒显现',
      color: '#fde68a',
      life: 900,
      maxLife: 900,
      size: 14
    });
  }

  if (player.hp <= 33.4 && player.visualStage < 3) {
    player.visualStage = 3;
    player.invulnMs = Math.max(player.invulnMs, 650);
    impactFlashMs = 240;
    shakeMs = 380;
    shakePower = 11;
    speakLine('pain_collapse', true);

    // Slam Stage 3 Cut-in Banner

    callouts.push({
      x: player.x,
      y: player.y - 48,
      text: '画风崩坏觉醒！移速提升！',
      color: '#fdba74',
      life: 1150,
      maxLife: 1150,
      size: 15
    });
  }
}

// --- Cast 神罗天征 (5.0s Cooldown · Full-Screen Anime Repulsion Clear!) ---
function triggerShinraTensei() {
  if (gameState !== 'playing') return;

  if (player.shinraCdMs > 0) {
    callouts.push({
      x: player.x,
      y: player.y - 36,
      text: '冷却 ' + (player.shinraCdMs / 1000).toFixed(1) + 's',
      color: '#d8b4fe',
      life: 420,
      maxLife: 420,
      size: 12
    });
    return;
  }

  player.shinraCdMs = SHINRA_CD_MS;
  detailCast = scene.drag;
  dy.vibrateShort?.({});
  player.shinraActiveMs = 520;
  player.shinraWaveR = 18;
  player.shinraWaveMaxR = Math.hypot(W, H) * 1.05;
  player.shinraOriginX = player.x;
  player.shinraOriginY = player.y;
  player.shinraClearedCount = 0;
  player.invulnMs = Math.max(player.invulnMs, 680);
  player.rootMs = 0;
  player.confuseMs = 0;
  player.slowMs = 0;
  hitStopMs = 45;
  impactFlashMs = 240;
  shakeMs = 460;
  shakePower = 13;
  playSfx('shinra');

  // Multi-layer Full-Screen Anime Repulsion Shockwaves
  shockwaves.push({
    x: player.x, y: player.y, r: 16, maxR: player.shinraWaveMaxR,
    life: 520, maxLife: 520, stroke: '#ffffff', lw: 8, fullScreen: true
  });
  shockwaves.push({
    x: player.x, y: player.y, r: 10, maxR: player.shinraWaveMaxR * 0.88,
    life: 480, maxLife: 480, stroke: '#d8b4fe', lw: 14, fullScreen: true
  });
  shockwaves.push({
    x: player.x, y: player.y, r: 6, maxR: player.shinraWaveMaxR * 0.62,
    life: 400, maxLife: 400, stroke: '#9333ea', lw: 5, fullScreen: true
  });

  craterCracks.push({
    x: player.x,
    y: player.y + 12,
    r: Math.min(W * 0.42, 160),
    spokes: Array.from({ length: 12 }, function (_, k) {
      return (k / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
    })
  });
  if (craterCracks.length > 6) craterCracks.shift();

  // Radial air-pressure debris & violet chakra streaks blasted across the entire arena!
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const s = 340 + Math.random() * 440;
    particles.push({
      x: player.x + Math.cos(a) * 14,
      y: player.y + Math.sin(a) * 14,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      r: 2.5 + Math.random() * 4,
      color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#d8b4fe' : '#a855f7'),
      life: 420,
      maxLife: 420
    });
  }

  repelProjectilesInDome(player.shinraWaveR);

  // Play Shinra Tensei on its own dedicated protected channel so nothing cuts it short.
  playShinraVoice();
}

function segDist(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function repelProjectilesInDome(waveRadius) {
  const ox = player.shinraOriginX || player.x;
  const oy = player.shinraOriginY || player.y;
  const rad = waveRadius || player.shinraWaveMaxR;
  let hitCount = 0;

  for (let i = telegraphs.length - 1; i >= 0; i--) {
    const tg = telegraphs[i];
    if (segDist(ox, oy, tg.x1, tg.y1, tg.x2, tg.y2) <= rad) {
      telegraphs.splice(i, 1);
      hitCount++;
    }
  }
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (p.deflected) continue;
    const dx = p.x - ox;
    const dy = p.y - oy;
    const d = Math.hypot(dx, dy);
    if (d <= rad + p.r) {
      p.deflected = true;
      const ang = d > 0.1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
      const spd = Math.max(720, Math.hypot(p.vx, p.vy) * 2.8);
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.angle = ang;
      p.homing = 0;
      p.lifeMs = 560;
      hitCount++;
      burstParticles(p.x, p.y, '#e9d5ff', 6);
    }
  }
  // Full-Screen Clear sweeps away EVERY active area hazard as the repulsion dome overtakes it!
  for (let i = hazards.length - 1; i >= 0; i--) {
    const hz = hazards[i];
    const d = Math.hypot(hz.x - ox, hz.y - oy);
    if (d <= rad + (hz.r || 40)) {
      burstParticles(hz.x, hz.y, '#d8b4fe', 12);
      hazards.splice(i, 1);
      hitCount++;
    }
  }
  if (hitCount && !player.shinraClearedCount) playSfx('deflect');
  deflectedTotal += hitCount;
  player.shinraClearedCount += hitCount;
  return hitCount;
}

// --- Spawning Authentic Arena Ninjutsu ---
function randomEdgeOrigin(pad) {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: 20 + Math.random() * (W - 40), y: -pad };
  if (side === 1) return { x: W + pad, y: 100 + Math.random() * (H - 190) };
  if (side === 2) return { x: 20 + Math.random() * (W - 40), y: H + pad };
  return { x: -pad, y: 100 + Math.random() * (H - 190) };
}

function spawnJutsu(forcedKind, customOrigin, silentVoice) {
  const sec = elapsedMs / 1000;
  let kind = forcedKind;
  if (!kind) {
    // 6-Stage Escalating Wave Progression covering all 30 authentic Naruto Jutsu!
    const bag = ['katon', 'rasenshuriken', 'suiryudan', 'kunai', 'fuma', 'hosenka', 'kusho', 'nikudan'];
    if (sec >= 5) bag.push('katon', 'raikiri', 'raiju', 'shinkugyoku', 'suiryudan', 'haisekisho', 'yominuma');
    if (sec >= 14) bag.push('kagemane', 'gatsuga', 'kikaichu', 'shintenshin', 'soshiken', 'chobaika', 'goryuka');
    if (sec >= 24) bag.push('rasenshuriken', 'odama', 'jukai', 'goemon', 'hiraishin');
    if (sec >= 36) bag.push('kamui', 'amaterasu', 'yagai', 'gokamekkyaku');
    if (sec >= 48) bag.push('kirin', 'bijudama', 'bijudama', 'yagai');
    kind = bag[Math.floor(Math.random() * bag.length)];
  }

  encounteredJutsu.add(kind);
  const orig = customOrigin || randomEdgeOrigin(24);
  const aimSpread = (Math.random() - 0.5) * 32;
  const tx = player.x + aimSpread;
  const ty = player.y + aimSpread;
  const ang = Math.atan2(ty - orig.y, tx - orig.x);
  const mult = 1 + Math.min(0.46, sec * 0.0055);
  const b = getSafeBounds();
  const randInArena = function (margin) {
    const m = margin || 38;
    return {
      x: b.minX + m + Math.random() * Math.max(20, (b.maxX - b.minX) - m * 2),
      y: b.minY + m + Math.random() * Math.max(20, (b.maxY - b.minY) - m * 2)
    };
  };

  if (kind === 'kunai') {
    const spd = 235 * mult;
    projectiles.push({ kind: 'kunai', title: '苦无连弹', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 9, dmg: 7, homing: 0, deflected: false, lifeMs: 7000 });
  } else if (kind === 'fuma') {
    const spd = 210 * mult;
    projectiles.push({ kind: 'fuma', title: '影手里剑·风魔手里剑', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: Math.random() * 3, r: 15, dmg: 11, homing: 0, deflected: false, lifeMs: 7500 });
  } else if (kind === 'katon') {
    const spd = 168 * mult;
    if (!silentVoice) speakLine('jutsu_katon', false);
    playSfx('fireball');
    projectiles.push({ kind: 'katon', title: '火遁·豪火球之术', ageMs: 0, ox: orig.x, oy: orig.y, x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: Math.random() * 6, r: 27, dmg: 17, homing: 0, deflected: false, lifeMs: 8200 });
  } else if (kind === 'raikiri') {
    const diag = Math.hypot(W, H) + 80;
    if (!silentVoice) speakLine('jutsu_raikiri', false);
    telegraphs.push({ kind: 'raikiri', x1: orig.x, y1: orig.y, x2: orig.x + Math.cos(ang) * diag, y2: orig.y + Math.sin(ang) * diag, angle: ang, ms: 660, maxMs: 660, mult: mult });
  } else if (kind === 'rasenshuriken') {
    const spd = 275 * mult;
    if (!silentVoice) speakLine('jutsu_rasen', true);
    playSfx('rasen_fly');
    const rtx = Math.max(b.minX + 55, Math.min(b.maxX - 55, player.x + (Math.random() - 0.5) * 44));
    const rty = Math.max(b.minY + 55, Math.min(b.maxY - 55, player.y + (Math.random() - 0.5) * 44));
    const rang = Math.atan2(rty - orig.y, rtx - orig.x);
    projectiles.push({ kind: 'rasenshuriken', title: '风遁·螺旋手里剑', targetX: rtx, targetY: rty, x: orig.x, y: orig.y, vx: Math.cos(rang) * spd, vy: Math.sin(rang) * spd, angle: rang, spin: 0, r: 22, dmg: 22, homing: 0, deflected: false, lifeMs: 6500 });
  } else if (kind === 'goryuka') {
    const spd = 212 * mult;
    if (!silentVoice) speakLine('jutsu_goryuka', false);
    projectiles.push({ kind: 'goryuka', title: '火遁·豪龙火之术', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 19, dmg: 17, homing: 0.25, deflected: false, lifeMs: 7500 });
  } else if (kind === 'odama') {
    const spd = 148 * mult;
    if (!silentVoice) speakLine('jutsu_odama', false);
    projectiles.push({ kind: 'odama', title: '仙法·超大玉螺旋丸', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 28, dmg: 24, homing: 0.28, deflected: false, lifeMs: 9000 });
  } else if (kind === 'hosenka') {
    if (!silentVoice) speakLine('jutsu_hosenka', false);
    const spd = 218 * mult;
    for (let k = -2; k <= 2; k++) {
      const a = ang + k * 0.16;
      projectiles.push({ kind: 'hosenka', title: '火遁·凤仙火之术', hiddenKunai: (k === 0), x: orig.x, y: orig.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, angle: a, spin: Math.random() * 5, r: 11, dmg: 9, homing: 0, deflected: false, lifeMs: 6500 });
    }
  } else if (kind === 'haisekisho') {
    if (!silentVoice) speakLine('jutsu_haisekisho', false);
    const pt = { x: player.x + (Math.random() - 0.5) * 90, y: player.y + (Math.random() - 0.5) * 90 };
    hazards.push({ kind: 'haisekisho', title: '火遁·灰积烧', x: Math.max(b.minX + 35, Math.min(b.maxX - 35, pt.x)), y: Math.max(b.minY + 35, Math.min(b.maxY - 35, pt.y)), r: 44, phase: 'cloud', ms: 1650, maxMs: 1650, dmg: 18, hitDone: false });
  } else if (kind === 'gokamekkyaku') {
    if (!silentVoice) speakLine('jutsu_gokamekkyaku', false);
    const spd = 128 * mult;
    const cols = 7;
    const gapIdx = Math.floor(Math.random() * cols);
    for (let c = 0; c < cols; c++) {
      if (c === gapIdx) continue;
      const px = W * (0.1 + (c / (cols - 1)) * 0.8);
      projectiles.push({ kind: 'gokamekkyaku', title: '火遁·豪火灭却', x: px, y: -26, vx: 0, vy: spd, angle: Math.PI / 2, spin: c * 0.8, r: 25, dmg: 20, homing: 0, deflected: false, lifeMs: 9000 });
    }
  } else if (kind === 'raiju') {
    if (!silentVoice) speakLine('jutsu_raiju', false);
    const spd = 250 * mult;
    projectiles.push({ kind: 'raiju', title: '雷遁·雷兽追牙', ox: orig.x, oy: orig.y, x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 16, dmg: 16, homing: 1.15, deflected: false, lifeMs: 5600 });
  } else if (kind === 'shinkugyoku') {
    if (!silentVoice) speakLine('jutsu_shinkugyoku', false);
    const spd = 275 * mult;
    for (let k = -1; k <= 1; k += 2) {
      const a = ang + k * 0.14;
      projectiles.push({ kind: 'shinkugyoku', title: '风遁·真空玉', bounces: 1, x: orig.x, y: orig.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, angle: a, spin: 0, r: 13, dmg: 12, homing: 0, deflected: false, lifeMs: 7000 });
    }
  } else if (kind === 'suiryudan') {
    if (!silentVoice) speakLine('jutsu_suiryudan', false);
    playSfx('water_dragon');
    const spd = 205 * mult;
    // Water pillar splash burst at origin edge!
    burstParticles(orig.x, orig.y, '#7dd3fc', 14);
    shockwaves.push({ x: orig.x, y: orig.y, r: 10, maxR: 52, life: 360, maxLife: 360, stroke: '#bae6fd', lw: 3 });
    projectiles.push({ kind: 'suiryudan', title: '水遁·水龙弹之术', wavePhase: 0, baseAng: ang, x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 22, dmg: 18, homing: 0.42, deflected: false, lifeMs: 8600 });
  } else if (kind === 'yominuma') {
    if (!silentVoice) speakLine('jutsu_yominuma', false);
    const pt = { x: player.x + (Math.random() - 0.5) * 85, y: player.y + (Math.random() - 0.5) * 85 };
    hazards.push({ kind: 'yominuma', title: '土遁·黄泉沼', x: Math.max(b.minX + 42, Math.min(b.maxX - 42, pt.x)), y: Math.max(b.minY + 42, Math.min(b.maxY - 42, pt.y)), r: 52, phase: 'active', ms: 5500, maxMs: 5500, dmg: 0 });
  } else if (kind === 'kagemane') {
    if (!silentVoice) speakLine('jutsu_kagemane', false);
    const startY = H - 20;
    const startX = 40 + Math.random() * (W - 80);
    hazards.push({ kind: 'kagemane', title: '影子模仿术', ox: startX, oy: startY, x: startX, y: startY, r: 16, phase: 'creep', ms: 3400, maxMs: 3400, spd: 175 * mult, dmg: 6, hitDone: false });
  } else if (kind === 'nikudan') {
    if (!silentVoice) speakLine('jutsu_nikudan', false);
    const spd = 240 * mult;
    projectiles.push({ kind: 'nikudan', title: '肉弹战车', bounces: 2, x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 22, dmg: 16, homing: 0, deflected: false, lifeMs: 8000 });
  } else if (kind === 'chobaika') {
    if (!silentVoice) speakLine('jutsu_chobaika', false);
    hazards.push({ kind: 'chobaika', title: '超倍化之术', x: player.x, y: player.y, r: 58, phase: 'warn', ms: 1050, maxMs: 1050, dmg: 22, hitDone: false });
  } else if (kind === 'kusho') {
    if (!silentVoice) speakLine('jutsu_kusho', false);
    const spd = 290 * mult;
    for (let k = 0; k < 3; k++) {
      const distBack = k * 34;
      projectiles.push({ kind: 'kusho', title: '八卦空掌', x: orig.x - Math.cos(ang) * distBack, y: orig.y - Math.sin(ang) * distBack, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 15, dmg: 11, homing: 0, deflected: false, lifeMs: 6500 });
    }
  } else if (kind === 'soshiken') {
    if (!silentVoice) speakLine('jutsu_soshiken', false);
    const spd = 228 * mult;
    for (let s = -1; s <= 1; s += 2) {
      const a = ang + s * 0.36;
      projectiles.push({ kind: 'soshiken', title: '柔步双狮拳', curveDir: -s, x: orig.x, y: orig.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, angle: a, spin: 0, r: 18, dmg: 17, homing: 0.55, deflected: false, lifeMs: 6800 });
    }
  } else if (kind === 'kikaichu') {
    if (!silentVoice) speakLine('jutsu_kikaichu', false);
    const spd = 118 * mult;
    projectiles.push({ kind: 'kikaichu', title: '寄坏虫之术', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 24, dmg: 12, homing: 1.45, deflected: false, lifeMs: 6800 });
  } else if (kind === 'gatsuga') {
    if (!silentVoice) speakLine('jutsu_gatsuga', false);
    const spd = 310 * mult;
    const leftOrig = { x: -20, y: Math.max(150, player.y - 90) };
    const rightOrig = { x: W + 20, y: Math.max(150, player.y - 90) };
    const a1 = Math.atan2(player.y - leftOrig.y, player.x - leftOrig.x);
    const a2 = Math.atan2(player.y - rightOrig.y, player.x - rightOrig.x);
    projectiles.push({ kind: 'gatsuga', title: '牙通牙', x: leftOrig.x, y: leftOrig.y, vx: Math.cos(a1) * spd, vy: Math.sin(a1) * spd, angle: a1, spin: 0, r: 16, dmg: 15, homing: 0, deflected: false, lifeMs: 5500 });
    projectiles.push({ kind: 'gatsuga', title: '牙通牙', x: rightOrig.x, y: rightOrig.y, vx: Math.cos(a2) * spd, vy: Math.sin(a2) * spd, angle: a2, spin: 0, r: 16, dmg: 15, homing: 0, deflected: false, lifeMs: 5500 });
  } else if (kind === 'shintenshin') {
    if (!silentVoice) speakLine('jutsu_shintenshin', false);
    const spd = 330 * mult;
    projectiles.push({ kind: 'shintenshin', title: '心转身之术', x: orig.x, y: orig.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, angle: ang, spin: 0, r: 13, dmg: 8, confuse: true, homing: 0, deflected: false, lifeMs: 5500 });
  } else if (kind === 'jukai') {
    if (!silentVoice) speakLine('jutsu_jukai', false);
    const yRow = b.minY + 60 + Math.random() * (b.maxY - b.minY - 120);
    const gapX = b.minX + 50 + Math.random() * (b.maxX - b.minX - 100);
    for (let k = 0; k < 5; k++) {
      const rx = b.minX + (k / 4) * (b.maxX - b.minX);
      if (Math.abs(rx - gapX) < 55) continue;
      hazards.push({ kind: 'jukai', title: '木遁·树界降诞', x: rx, y: yRow, r: 24, phase: 'active', ms: 4400, maxMs: 4400, dmg: 14, hitCd: 0 });
    }
  } else if (kind === 'goemon') {
    if (!silentVoice) speakLine('jutsu_goemon', false);
    const spd = 142 * mult;
    const baseX = Math.max(W * 0.22, Math.min(W * 0.78, player.x));
    for (let k = -1; k <= 1; k++) {
      projectiles.push({ kind: 'goemon', title: '仙法·五右卫门', x: baseX + k * 42, y: -28, vx: 0, vy: spd, angle: Math.PI / 2, spin: k, r: 26, dmg: 19, homing: 0, deflected: false, lifeMs: 8500 });
    }
  } else if (kind === 'yagai') {
    if (!silentVoice) speakLine('jutsu_yagai', false);
    const diag = Math.hypot(W, H) + 90;
    telegraphs.push({ kind: 'yagai', x1: orig.x, y1: orig.y, x2: orig.x + Math.cos(ang) * diag, y2: orig.y + Math.sin(ang) * diag, angle: ang, ms: 780, maxMs: 780, mult: mult });
  } else if (kind === 'kamui') {
    if (!silentVoice) speakLine('jutsu_kamui', false);
    const pt = randInArena(55);
    hazards.push({ kind: 'kamui', title: '神威', x: pt.x, y: pt.y, r: 30, pullR: 150, suppressedMs: 0, phase: 'active', ms: 3400, maxMs: 3400, dmg: 18, hitCd: 0 });
  } else if (kind === 'amaterasu') {
    if (!silentVoice) speakLine('jutsu_amaterasu', false);
    hazards.push({ kind: 'amaterasu', title: '天照', x: player.x, y: player.y, r: 30, phase: 'lock', ms: 620, maxMs: 620, burnMs: 5200, dmg: 14, hitCd: 0 });
  } else if (kind === 'hiraishin') {
    if (!silentVoice) speakLine('jutsu_hiraishin', false);
    const px = Math.max(b.minX + 35, Math.min(b.maxX - 35, player.x + (Math.random() - 0.5) * 65));
    const py = Math.max(b.minY + 35, Math.min(b.maxY - 35, player.y + (Math.random() - 0.5) * 65));
    hazards.push({ kind: 'hiraishin', title: '飞雷神·二段', x: px, y: py, r: 44, phase: 'kunai', ms: 880, maxMs: 880, dmg: 22, hitDone: false });
  } else if (kind === 'kirin') {
    if (!silentVoice) speakLine('jutsu_kirin', false);
    hazards.push({ kind: 'kirin', title: '雷遁·麒麟', x: player.x, y: player.y, r: 54, phase: 'warn', ms: 1050, maxMs: 1050, dmg: 26, hitDone: false });
  } else if (kind === 'bijudama') {
    if (!silentVoice) speakLine('jutsu_bijudama', false);
    const bx = W * (0.25 + Math.random() * 0.5);
    const by = -28;
    const ba = Math.atan2(player.y - by, player.x - bx);
    const spd = 165 * mult;
    projectiles.push({ kind: 'bijudama', title: '尾兽玉', x: bx, y: by, vx: Math.cos(ba) * spd, vy: Math.sin(ba) * spd, angle: ba, spin: 0, r: 30, dmg: 28, homing: 0.22, deflected: false, lifeMs: 9000 });
  }
}

function spawnArenaAmbush() {
  const total = Math.min(10, 5 + waveLv);
  callouts.push({
    x: W * 0.5,
    y: 162,
    text: ' 忍军第 ' + waveLv + ' 波合围齐射！',
    color: '#fda4af',
    life: 1400,
    maxLife: 1400,
    size: 14
  });
  const pool = waveLv <= 1 ? ['kunai', 'fuma', 'kusho'] : (waveLv <= 3 ? ['katon', 'hosenka', 'shinkugyoku', 'nikudan', 'fuma'] : ['goryuka', 'suiryudan', 'soshiken', 'raiju', 'rasenshuriken']);
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    const dist = Math.max(W, H) * 0.56;
    const orig = { x: W * 0.5 + Math.cos(a) * dist, y: H * 0.52 + Math.sin(a) * dist };
    const kind = pool[i % pool.length];
    spawnJutsu(kind, orig, i > 0);
  }
}

function triggerRasenshurikenDetonation(dx, dy) {
  playSfx('rasen_boom');
  shakeMs = 420;
  shakePower = 12;
  impactFlashMs = 150;
  const domeMaxR = Math.max(88, Math.min(112, W * 0.26));
  hazards.push({
    kind: 'rasen_dome',
    title: '风遁·螺旋手里剑（定点爆破）',
    x: dx, y: dy,
    r: domeMaxR, curR: 26, maxR: domeMaxR,
    ms: 960, maxMs: 960,
    dmg: 16, hitCd: 0
  });
  shockwaves.push({ x: dx, y: dy, r: 18, maxR: domeMaxR * 1.35, life: 480, maxLife: 480, stroke: '#e0f2fe', lw: 5 });
  shockwaves.push({ x: dx, y: dy, r: 12, maxR: domeMaxR * 1.08, life: 380, maxLife: 380, stroke: '#38bdf8', lw: 3 });
  // Permanently carve a deep Wind-Sliced Terrain Crater into the Arena battlefield!
  terrainCraters.push({
    x: dx, y: dy,
    r: domeMaxR * 0.96,
    rot: Math.random() * Math.PI * 2
  });
  if (terrainCraters.length > 6) terrainCraters.shift();
  callouts.push({ x: dx, y: dy - 38, text: '螺旋手里剑·范围爆破！', color: '#bae6fd', life: 950, maxLife: 950, size: 14 });
}

// --- Simulation Tick ---
function stepGame(dtMs) {
  const dt = dtMs / 1000;
  elapsedMs += dtMs;
  updateRiceVoice();
  if (!kamiSpoken && elapsedMs > 12000 && gameState === 'playing') {
    kamiSpoken = true;
    speakLine('pain_kami', true);
  }

  const nextWave = 1 + Math.floor(elapsedMs / 10000);
  if (nextWave > waveLv) {
    waveLv = nextWave;
    if (nextWave % 2 !== 0) {
      speakLine(nextWave % 3 === 0 ? 'pain_kami_2' : 'pain_kami', true);
    }
  }

  if (player.shinraCdMs > 0) {
    player.shinraCdMs = Math.max(0, player.shinraCdMs - dtMs);
  }
  if (player.shinraActiveMs > 0) {
    player.shinraActiveMs = Math.max(0, player.shinraActiveMs - dtMs);
    const prog = 1 - (player.shinraActiveMs / 520);
    player.shinraWaveR = 18 + (player.shinraWaveMaxR - 18) * (1 - Math.pow(1 - prog, 2.4));
    repelProjectilesInDome(player.shinraWaveR);
    if (player.shinraActiveMs === 0) {
      feedbackUntil = elapsedMs + 1300;
      if (!goldEarned) {
        streak = detailCast && player.shinraClearedCount ? streak + 1 : 0;
        goldEarned = streak >= streakGoal;
      }
    }
  }
  if (player.invulnMs > 0) player.invulnMs = Math.max(0, player.invulnMs - dtMs);
  if (player.hitTremorMs > 0) player.hitTremorMs = Math.max(0, player.hitTremorMs - dtMs);
  if (player.hitRecoilMs > 0) {
    player.hitRecoilMs = Math.max(0, player.hitRecoilMs - dtMs);
    player.x += player.kbVx * dt;
    player.y += player.kbVy * dt;
    player.kbVx *= Math.pow(0.08, dt);
    player.kbVy *= Math.pow(0.08, dt);
    if (Math.random() < 0.65) {
      particles.push({
        x: player.x + (Math.random() - 0.5) * 16,
        y: player.y + 18,
        vx: -player.kbVx * 0.12 + (Math.random() - 0.5) * 35,
        vy: -12 + (Math.random() - 0.5) * 20,
        r: 3 + Math.random() * 4,
        color: 'rgba(214, 211, 209, 0.55)',
        life: 240, maxLife: 240
      });
    }
  }
  for (let i = impactStars.length - 1; i >= 0; i--) {
    impactStars[i].life -= dtMs;
    if (impactStars[i].life <= 0) impactStars.splice(i, 1);
  }
  if (shakeMs > 0) shakeMs = Math.max(0, shakeMs - dtMs);
  if (impactFlashMs > 0) impactFlashMs = Math.max(0, impactFlashMs - dtMs);

  if (player.trailHp > player.hp) {
    player.trailHp = Math.max(player.hp, player.trailHp - dt * 30);
  }

  if (player.slowMs > 0) player.slowMs = Math.max(0, player.slowMs - dtMs);
  if (player.rootMs > 0) player.rootMs = Math.max(0, player.rootMs - dtMs);
  if (player.confuseMs > 0) player.confuseMs = Math.max(0, player.confuseMs - dtMs);

  let curSpeed = player.visualStage === 3 ? player.baseSpeed * 1.16 : player.baseSpeed;
  if (player.slowMs > 0) curSpeed *= 0.55;
  if (player.rootMs > 0) curSpeed = 0;

  if (joystick) {
    const speed = player.confuseMs > 0 ? -curSpeed : curSpeed;
    player.vx = joystick.dx * speed;
    player.vy = joystick.dy * speed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
  } else if (player.targetX !== null && player.targetY !== null) {
    const dx = player.targetX - player.x;
    const dy = player.targetY - player.y;
    const dist = Math.hypot(dx, dy);
    const step = curSpeed * dt;
    if (dist <= step || dist < 3) {
      player.x = player.targetX;
      player.y = player.targetY;
      player.vx = 0;
      player.vy = 0;
      if (!pointerFollow) {
        player.targetX = null;
        player.targetY = null;
      }
    } else {
      player.vx = (dx / dist) * curSpeed;
      player.vy = (dy / dist) * curSpeed;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    }
  } else {
    player.vx *= 0.78;
    player.vy *= 0.78;
  }
  clampPlayerPos();
  player.bobPhase += dt * (player.visualStage === 3 ? 9.5 : 4.2);

  // Stage 3 Stage 3 Dynamic Rubber-Putty Facial Squash & Stretch!
  const speedNorm = Math.min(1, Math.hypot(player.vx, player.vy) / Math.max(1, curSpeed));
  if (player.visualStage === 3) {
    const wobble = Math.sin(elapsedMs * 0.026) * 0.11;
    const targetSX = 1 + speedNorm * 0.34 + wobble;
    const targetSY = 1 - speedNorm * 0.22 - wobble * 0.8;
    const targetSkew = (player.vx / Math.max(1, curSpeed)) * 0.36 + Math.cos(elapsedMs * 0.021) * 0.09;
    player.stretchX += (targetSX - player.stretchX) * Math.min(1, dt * 15);
    player.stretchY += (targetSY - player.stretchY) * Math.min(1, dt * 15);
    player.skewAngle += (targetSkew - player.skewAngle) * Math.min(1, dt * 15);

    if (speedNorm > 0.2) {
      player.ghosts.unshift({ x: player.x, y: player.y, sx: player.stretchX, sy: player.stretchY, sk: player.skewAngle, a: 0.38 });
    }
    if (player.ghosts.length > 4) player.ghosts.pop();
    for (let g = player.ghosts.length - 1; g >= 0; g--) {
      player.ghosts[g].a -= dt * 1.9;
      if (player.ghosts[g].a <= 0) player.ghosts.splice(g, 1);
    }
  } else {
    player.stretchX = 1;
    player.stretchY = 1;
    player.skewAngle = (player.vx / Math.max(1, curSpeed)) * 0.1;
    player.ghosts = [];
  }

  // Stage 2 & 3 subtle battle dust puffs
  if (player.visualStage >= 2 && Math.random() < 0.25) {
    particles.push({
      x: player.x + (Math.random() - 0.5) * 18,
      y: player.y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 24,
      vy: -25 - Math.random() * 25,
      r: 2.5 + Math.random() * 3,
      color: player.visualStage === 3 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(161, 161, 170, 0.45)',
      life: 280,
      maxLife: 280
    });
  }

  // Escalating Jutsu Spawn Cadence
  spawnTimerMs -= dtMs;
  if (spawnTimerMs <= 0) {
    const sec = elapsedMs / 1000;
    const interval = Math.max(230, 960 * Math.pow(0.977, sec));
    spawnTimerMs = interval * (0.82 + Math.random() * 0.36);
    const count = (sec > 46 && Math.random() < 0.32) ? 2 : 1;
    for (let c = 0; c < count; c++) spawnJutsu(null, null, c > 0);
  }

  ambushTimerMs -= dtMs;
  if (ambushTimerMs <= 0) {
    spawnArenaAmbush();
    ambushTimerMs = Math.max(8200, 14500 - waveLv * 650);
  }

  // Update Raikiri Lock-on Telegraphs
  for (let i = telegraphs.length - 1; i >= 0; i--) {
    const tg = telegraphs[i];
    tg.ms -= dtMs;
    if (tg.ms <= 0) {
      if (tg.kind === 'yagai') {
        const spd = 650 * tg.mult;
        playSfx('shinra');
        shakeMs = 220; shakePower = 8;
        projectiles.push({
          kind: 'yagai',
          title: '夜凯',
          x: tg.x1, y: tg.y1,
          vx: Math.cos(tg.angle) * spd, vy: Math.sin(tg.angle) * spd,
          angle: tg.angle, spin: 0, r: 22, dmg: 28, homing: 0, deflected: false, lifeMs: 2800
        });
      } else {
        const spd = 590 * tg.mult;
        playSfx('chidori');
        projectiles.push({
          kind: 'raikiri',
          title: '雷遁·雷切',
          x: tg.x1, y: tg.y1,
          vx: Math.cos(tg.angle) * spd, vy: Math.sin(tg.angle) * spd,
          angle: tg.angle, spin: 0, r: 13, dmg: 17, homing: 0, deflected: false, lifeMs: 3200
        });
      }
      telegraphs.splice(i, 1);
    }
  }

  // Update Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.lifeMs -= dtMs;
    if (p.lifeMs <= 0 || p.x < -140 || p.x > W + 140 || p.y < -140 || p.y > H + 140) {
      projectiles.splice(i, 1);
      continue;
    }

    // 走位后沿原弹道加速穿过包围中心，已弹飞的忍术沿用反弹速度。
    if (p.openingVolley && !p.deflected && Math.hypot(player.x - W/2, player.y - player.startY) > 8) {
      const speed = 280;
      p.vx = Math.cos(p.angle) * speed;
      p.vy = Math.sin(p.angle) * speed;
      p.openingVolley = false;
    }
    if (p.homing > 0 && !p.deflected) {
      const want = Math.atan2(player.y - p.y, player.x - p.x);
      let diff = want - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = p.homing * dt;
      p.angle += Math.max(-turn, Math.min(turn, diff));
      const spd = Math.hypot(p.vx, p.vy);
      p.vx = Math.cos(p.angle) * spd;
      p.vy = Math.sin(p.angle) * spd;
    }

    if (p.kind === 'suiryudan' && !p.deflected) {
      p.wavePhase = (p.wavePhase || 0) + dt * 8.5;
      const perp = p.angle + Math.PI / 2;
      p.x += (p.vx + Math.cos(perp) * Math.sin(p.wavePhase) * 140) * dt;
      p.y += (p.vy + Math.sin(perp) * Math.sin(p.wavePhase) * 140) * dt;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.bounces > 0 && !p.deflected) {
      if ((p.x < p.r + 8 && p.vx < 0) || (p.x > W - p.r - 8 && p.vx > 0)) {
        p.vx = -p.vx;
        p.angle = Math.atan2(p.vy, p.vx);
        p.bounces--;
        burstParticles(p.x, p.y, p.kind === 'nikudan' ? '#fb923c' : '#e0f2fe', 7);
      }
    }
    p.spin += dt * (p.kind === 'rasenshuriken' || p.kind === 'nikudan' || p.kind === 'gatsuga' ? 22 : 14);
    if (!p.trail) p.trail = [];
    p.trail.unshift({ x: p.x, y: p.y });
    const maxTrail = p.kind === 'suiryudan' ? 22 : 10;
    if (p.trail.length > maxTrail) p.trail.pop();
    if (p.kind === 'suiryudan' && !p.deflected) {
      if (Math.random() < 0.72) {
        particles.push({
          x: p.x + (Math.random() - 0.5) * 26,
          y: p.y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 65,
          vy: (Math.random() - 0.5) * 65,
          r: 2.2 + Math.random() * 2.8,
          color: Math.random() < 0.45 ? '#ffffff' : '#38bdf8',
          life: 240, maxLife: 240
        });
      }
      if (Math.random() < 0.16) {
        waterPuddles.push({ x: p.x, y: p.y + 10, r: 14 + Math.random() * 14, alpha: 0.32 });
        if (waterPuddles.length > 18) waterPuddles.shift();
      }
    }
    p.ageMs = (p.ageMs || 0) + dtMs;

    // Katon leaves charred scorch marks & billowing smoke on the Arena ground!
    if (p.kind === 'katon' && !p.deflected && Math.random() < 0.24) {
      scorchMarks.push({ x: p.x, y: p.y + 12, r: 16 + Math.random() * 14, alpha: 0.34 });
      if (scorchMarks.length > 26) scorchMarks.shift();
    }

    // Rasenshuriken Targeted Area Detonation (定点范围爆破 + 留下地形深坑!)
    if (p.kind === 'rasenshuriken' && !p.deflected && p.targetX !== undefined) {
      if (Math.hypot(p.x - p.targetX, p.y - p.targetY) < 22) {
        triggerRasenshurikenDetonation(p.targetX, p.targetY);
        projectiles.splice(i, 1);
        continue;
      }
    }

    // Authentic Anime Jutsu Particle Trails
    if ((p.kind === 'katon' || p.kind === 'goryuka') && Math.random() < 0.7) {
      particles.push({
        x: p.x - Math.cos(p.angle) * p.r * 0.6 + (Math.random() - 0.5) * 10,
        y: p.y - Math.sin(p.angle) * p.r * 0.6 + (Math.random() - 0.5) * 10,
        vx: -p.vx * 0.16 + (Math.random() - 0.5) * 26,
        vy: -p.vy * 0.16 + (Math.random() - 0.5) * 26,
        r: 3.5 + Math.random() * 5,
        color: Math.random() < 0.35 ? 'rgba(63, 63, 70, 0.65)' : (Math.random() < 0.5 ? '#f97316' : '#fde047'),
        life: 240,
        maxLife: 240
      });
    } else if (p.kind === 'raikiri' && Math.random() < 0.85) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 12,
        y: p.y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 70,
        vy: (Math.random() - 0.5) * 70,
        r: 2 + Math.random() * 2,
        color: '#67e8f9',
        life: 160,
        maxLife: 160
      });
    } else if ((p.kind === 'rasenshuriken' || p.kind === 'odama') && Math.random() < 0.65) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * p.r,
        y: p.y + (Math.random() - 0.5) * p.r,
        vx: (Math.random() - 0.5) * 45,
        vy: (Math.random() - 0.5) * 45,
        r: 2.5,
        color: p.kind === 'odama' ? '#93c5fd' : '#e0f2fe',
        life: 190,
        maxLife: 190
      });
    }

    // Deflected Jutsu shatters incoming Jutsu!
    if (p.deflected) {
      for (let j = projectiles.length - 1; j >= 0; j--) {
        if (i === j || projectiles[j].deflected) continue;
        const o = projectiles[j];
        if (Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r) {
          burstParticles(o.x, o.y, '#d8b4fe', 10);
          projectiles.splice(j, 1);
          if (j < i) i--;
          break;
        }
      }
      continue;
    }

    // Tight Fair Core Hitbox Collision Check
    if (Math.hypot(p.x - player.x, p.y - player.y) < player.hitboxR + p.r * 0.72) {
      if (player.invulnMs <= 0) {
        if (p.confuse) player.confuseMs = 1900;
        if (p.kind === 'kikaichu') player.slowMs = Math.max(player.slowMs, 1400);
        takeHit(p.dmg, p.title, p.x, p.y);
      }
      if (p.kind === 'rasenshuriken') {
        triggerRasenshurikenDetonation(p.x, p.y);
      } else {
        burstParticles(p.x, p.y, '#c084fc', 12);
      }
      projectiles.splice(i, 1);
    }
  }

  // Update Ground & Area Hazards (Ash Cloud, Swamp, Shadow, Palm Slam, Wood Roots, Kamui, Amaterasu, Hiraishin, Kirin)
  for (let i = hazards.length - 1; i >= 0; i--) {
    const hz = hazards[i];
    hz.ms -= dtMs;
    if (hz.hitCd > 0) hz.hitCd = Math.max(0, hz.hitCd - dtMs);
    if (hz.suppressedMs > 0) hz.suppressedMs = Math.max(0, hz.suppressedMs - dtMs);

    const distP = Math.hypot(hz.x - player.x, hz.y - player.y);

    if (hz.kind === 'haisekisho') {
      if (hz.phase === 'cloud' && hz.ms <= 0) {
        hz.phase = 'boom';
        hz.ms = 340; hz.maxMs = 340;
        shakeMs = 180; shakePower = 6;
        burstParticles(hz.x, hz.y, '#f97316', 18);
        if (distP < hz.r + player.hitboxR && player.invulnMs <= 0) takeHit(hz.dmg, hz.title, hz.x, hz.y);
      } else if (hz.phase === 'boom' && hz.ms <= 0) {
        hazards.splice(i, 1);
      }
    } else if (hz.kind === 'yominuma') {
      if (distP < hz.r) player.slowMs = Math.max(player.slowMs, 160);
      if (hz.ms <= 0) hazards.splice(i, 1);
    } else if (hz.kind === 'kagemane') {
      const angK = Math.atan2(player.y - hz.y, player.x - hz.x);
      hz.x += Math.cos(angK) * hz.spd * dt;
      hz.y += Math.sin(angK) * hz.spd * dt;
      if (!hz.hitDone && distP < hz.r + player.hitboxR) {
        hz.hitDone = true;
        player.rootMs = 850;
        if (player.invulnMs <= 0) takeHit(hz.dmg, hz.title, hz.x, hz.y);
        hazards.splice(i, 1);
        continue;
      }
      if (hz.ms <= 0) hazards.splice(i, 1);
    } else if (hz.kind === 'chobaika') {
      if (hz.phase === 'warn' && hz.ms <= 0) {
        hz.phase = 'slam';
        hz.ms = 380; hz.maxMs = 380;
        shakeMs = 260; shakePower = 9;
        burstParticles(hz.x, hz.y, '#d6d3d1', 20);
        if (distP < hz.r + player.hitboxR && player.invulnMs <= 0) takeHit(hz.dmg, hz.title, hz.x, hz.y);
      } else if (hz.phase === 'slam' && hz.ms <= 0) {
        hazards.splice(i, 1);
      }
    } else if (hz.kind === 'jukai') {
      if (distP < hz.r + player.hitboxR && hz.hitCd <= 0 && player.invulnMs <= 0) {
        hz.hitCd = 750;
        takeHit(hz.dmg, hz.title, hz.x, hz.y);
      }
      if (hz.ms <= 0) hazards.splice(i, 1);
    } else if (hz.kind === 'kamui') {
      if (hz.suppressedMs <= 0 && distP < hz.pullR && distP > 6) {
        const pull = (1 - distP / hz.pullR) * 215 * dt;
        const pa = Math.atan2(hz.y - player.y, hz.x - player.x);
        player.x += Math.cos(pa) * pull;
        player.y += Math.sin(pa) * pull;
        clampPlayerPos();
      }
      if (distP < hz.r * 0.72 + player.hitboxR && hz.hitCd <= 0 && player.invulnMs <= 0) {
        hz.hitCd = 850;
        takeHit(hz.dmg, hz.title, hz.x, hz.y);
      }
      if (hz.ms <= 0) hazards.splice(i, 1);
    } else if (hz.kind === 'amaterasu') {
      if (hz.phase === 'lock' && hz.ms <= 0) {
        hz.phase = 'burn';
        hz.ms = hz.burnMs; hz.maxMs = hz.burnMs;
        burstParticles(hz.x, hz.y, '#18181b', 14);
      } else if (hz.phase === 'burn') {
        if (distP < hz.r + player.hitboxR && hz.hitCd <= 0 && player.invulnMs <= 0) {
          hz.hitCd = 800;
          takeHit(hz.dmg, hz.title, hz.x, hz.y);
        }
        if (hz.ms <= 0) hazards.splice(i, 1);
      }
    } else if (hz.kind === 'hiraishin') {
      if (hz.phase === 'kunai' && hz.ms <= 0) {
        hz.phase = 'flash';
        hz.ms = 360; hz.maxMs = 360;
        shakeMs = 200; shakePower = 7;
        playSfx('chidori');
        burstParticles(hz.x, hz.y, '#fde047', 18);
        if (distP < hz.r + player.hitboxR && player.invulnMs <= 0) takeHit(hz.dmg, hz.title, hz.x, hz.y);
      } else if (hz.phase === 'flash' && hz.ms <= 0) {
        hazards.splice(i, 1);
      }
    } else if (hz.kind === 'rasen_dome') {
      const prog = 1 - hz.ms / hz.maxMs;
      hz.curR = 24 + (hz.maxR - 24) * Math.min(1, prog * 2.1);
      if (distP < hz.curR * 0.86 + player.hitboxR && hz.hitCd <= 0 && player.invulnMs <= 0) {
        hz.hitCd = 380;
        takeHit(hz.dmg, hz.title, hz.x, hz.y);
      }
      if (Math.random() < 0.85) {
        const a = Math.random() * Math.PI * 2;
        particles.push({
          x: hz.x + Math.cos(a) * hz.curR * 0.9,
          y: hz.y + Math.sin(a) * hz.curR * 0.9,
          vx: Math.cos(a) * 140, vy: Math.sin(a) * 140,
          r: 2.5 + Math.random() * 2.5, color: '#e0f2fe', life: 220, maxLife: 220
        });
      }
      if (hz.ms <= 0) hazards.splice(i, 1);
    } else if (hz.kind === 'kirin') {
      if (hz.phase === 'warn' && hz.ms <= 0) {
        hz.phase = 'strike';
        hz.ms = 420; hz.maxMs = 420;
        shakeMs = 340; shakePower = 11;
        playSfx('chidori');
        burstParticles(hz.x, hz.y, '#38bdf8', 24);
        if (distP < hz.r + player.hitboxR && player.invulnMs <= 0) takeHit(hz.dmg, hz.title, hz.x, hz.y);
      } else if (hz.phase === 'strike' && hz.ms <= 0) {
        hazards.splice(i, 1);
      }
    }
  }

  // Cloth Scraps
  for (let i = clothScraps.length - 1; i >= 0; i--) {
    const cs = clothScraps[i];
    cs.life -= dtMs;
    if (cs.life <= 0) clothScraps.splice(i, 1);
    else {
      cs.x += cs.vx * dt;
      cs.y += cs.vy * dt;
      cs.vy += 260 * dt;
      cs.rot += cs.vRot * dt;
    }
  }

  // Target Tap Ripples
  for (let i = targetRipples.length - 1; i >= 0; i--) {
    targetRipples[i].life -= dtMs;
    if (targetRipples[i].life <= 0) targetRipples.splice(i, 1);
  }

  // Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= dtMs;
    if (sw.life <= 0) shockwaves.splice(i, 1);
    else {
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 14 + (sw.maxR - 14) * (1 - Math.pow(1 - prog, 3));
    }
  }

  // Particles & Callouts
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dtMs;
    if (pt.life <= 0) particles.splice(i, 1);
    else {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }
  for (let i = callouts.length - 1; i >= 0; i--) {
    const c = callouts[i];
    c.life -= dtMs;
    if (c.life <= 0) callouts.splice(i, 1);
    else c.y -= 28 * dt;
  }

  // Rain
  for (let i = 0; i < rain.length; i++) {
    const r = rain[i];
    r.x -= r.spd * 0.14 * dt;
    r.y += r.spd * dt;
    if (r.y > H + 16 || r.x < -16) {
      r.x = Math.random() * (W + 80);
      r.y = -16;
    }
  }

}

function takeHit(dmg, jutsuTitle, srcX, srcY) {
  player.hp = Math.max(0, player.hp - dmg);
  player.invulnMs = 480;
  player.hitTremorMs = 280;
  player.hitRecoilMs = 340;
  hitStopMs = dmg >= 16 ? 52 : 28;
  const dx = (srcX !== undefined) ? (player.x - srcX) : 0;
  const dy = (srcY !== undefined) ? (player.y - srcY) : 1;
  const d = Math.max(1, Math.hypot(dx, dy));
  const kbForce = 240 + Math.min(220, dmg * 7);
  player.kbVx = (dx / d) * kbForce;
  player.kbVy = (dy / d) * kbForce;
  player.hitDir = dx >= 0 ? 1 : -1;
  player.targetX = null;
  player.targetY = null;
  impactStars.push({ x: player.x - (dx / d) * 10, y: player.y - (dy / d) * 10, r: 22 + dmg * 0.8, rot: Math.random() * 6, life: 220, maxLife: 220 });
  burstParticles(player.x, player.y, '#f3e8ff', 10);
  burstParticles(player.x, player.y, '#fde047', 6);
  lastKillerJutsu = jutsuTitle;
  shakeMs = 240;
  shakePower = Math.min(12, 6 + dmg * 0.25);
  playSfx('hit');

  callouts.push({
    x: player.x,
    y: player.y - 30,
    text: '-' + dmg + ' ' + jutsuTitle,
    color: '#e9d5ff',
    life: 650,
    maxLife: 650,
    size: 12
  });

  checkVisualStageTransitions();

  if (player.hp <= 0) {
    triggerGameOver();
  }
}

const COLLAPSE_RICE_ENDINGS = [
  {
    frames: ["assets/5.jpg"],
    headline: "我的大米，在你之上！！",
    quote: "「俺の痛みは、お前以上だ！！（原版崩坏·单肩死扛）」",
    voice: "pain_collapse"
  },
  {
    frames: ["assets/71.jpg"],
    headline: "让世界感受两袋大米！！",
    quote: "「ここより、世界に痛みを！！（双手托举上天台）」",
    voice: "pain_sekai"
  },
  {
    frames: ["assets/72.jpg"],
    headline: "一袋米要扛二楼…有好多累！",
    quote: "「痛みを感じろ！痛みを考えろ！（三袋压背爬楼梯）」",
    voice: "pain_rice_short"
  },
  {
    frames: ["assets/73.jpg"],
    headline: "一袋米要我洗嘞…米漏光了！",
    quote: "「私は、神だ。（狂风漏米·极速冲刺）」",
    voice: "pain_kami"
  },
  {
    frames: [
      "assets/74.jpg",
      "assets/75.jpg",
      "assets/76.jpg",
      "assets/77.jpg"
    ],
    headline: "四连崩坏：一袋米要扛几楼！！",
    quote: "「ひざまずけ…私は、神だ。」",
    voice: "pain_kami_2"
  }
];
let lastRiceEndingIdx = -1;
let galleryIndex = -1;
function burstParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 170;
    particles.push({
      x: x, y: y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      r: 2 + Math.random() * 3.5,
      color: color,
      life: 230, maxLife: 230
    });
  }
}

function drawScene() {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  if (shakeMs > 0) {
    const mag = (shakeMs / 380) * shakePower;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  // 1. 9:16 Wide Top-Down 2D Anime Arena Crater Background
  if (imgBg.complete && imgBg.naturalWidth > 0) {
    const ir = imgBg.naturalWidth / imgBg.naturalHeight;
    const vr = W / H;
    let dw, dh, dx, dy;
    if (vr > ir) {
      dw = W; dh = W / ir; dx = 0; dy = (H - dh) * 0.5;
    } else {
      dh = H; dw = H * ir; dx = (W - dw) * 0.5; dy = 0;
    }
    ctx.drawImage(imgBg, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = '#574c3f';
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle arena readability vignette (Douyin-safe dark purple/ink — ZERO red blood flash!)
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.52, W * 0.25, W * 0.5, H * 0.52, H * 0.65);
  vig.addColorStop(0, 'rgba(9, 9, 13, 0.04)');
  vig.addColorStop(1, 'rgba(9, 9, 13, 0.42)');
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 1.7 Wet Water Splashes from Suiton: Suiryudan
  for (let i = 0; i < waterPuddles.length; i++) {
    const wp = waterPuddles[i];
    ctx.save();
    ctx.fillStyle = 'rgba(14, 165, 233, ' + wp.alpha + ')';
    ctx.strokeStyle = 'rgba(224, 242, 254, ' + (wp.alpha * 0.9) + ')';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(wp.x, wp.y, wp.r * 1.2, wp.r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 1.8 Charred Ground Scorch Marks from Katon Fireballs
  for (let i = 0; i < scorchMarks.length; i++) {
    const sm = scorchMarks[i];
    ctx.save();
    const sg = ctx.createRadialGradient(sm.x, sm.y, 2, sm.x, sm.y, sm.r);
    sg.addColorStop(0, 'rgba(24, 24, 27, ' + sm.alpha + ')');
    sg.addColorStop(0.6, 'rgba(124, 45, 18, ' + (sm.alpha * 0.6) + ')');
    sg.addColorStop(1, 'rgba(24, 24, 27, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(sm.x, sm.y, sm.r * 1.15, sm.r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 1.9 Persistent Deep Wind-Sliced Terrain Craters left by Rasenshuriken Detonations!
  for (let i = 0; i < terrainCraters.length; i++) {
    const tc = terrainCraters[i];
    ctx.save();
    ctx.translate(tc.x, tc.y);
    if (!drawVfxSprite('vfx_rasen_crater', tc.r * 2.15, tc.rot, false, 0.94)) {
      ctx.fillStyle = 'rgba(41, 37, 36, 0.72)';
      ctx.beginPath(); ctx.arc(0, 0, tc.r * 0.85, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 2. Ground Crater Cracks from Shinra Tensei
  for (let i = 0; i < craterCracks.length; i++) {
    const c = craterCracks[i];
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.r, c.r * 0.65, 0, 0, Math.PI * 2);
    for (let s = 0; s < c.spokes.length; s++) {
      const a = c.spokes[s];
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r * 0.65);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Tap-to-Move Ground Target Ripples
  for (let i = 0; i < targetRipples.length; i++) {
    const tr = targetRipples[i];
    const prog = 1 - tr.life / tr.maxLife;
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, ' + (1 - prog) * 0.85 + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tr.x, tr.y, 7 + prog * 18, (7 + prog * 18) * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3.5 Ground & Area Hazards (Under Chibi Pain for clarity!)
  for (let i = 0; i < hazards.length; i++) {
    drawHazard(hazards[i]);
  }

  // 4. Raikiri & Yagai Lock-on Telegraph Lines
  for (let i = 0; i < telegraphs.length; i++) {
    const tg = telegraphs[i];
    const p = 1 - tg.ms / tg.maxMs;
    ctx.save();
    if (tg.kind === 'yagai') {
      ctx.strokeStyle = p > 0.65 ? 'rgba(239, 68, 68, 0.96)' : 'rgba(220, 38, 38, 0.62)';
      ctx.lineWidth = 2.6 + p * 3.2;
    } else {
      ctx.strokeStyle = p > 0.68 ? 'rgba(103, 232, 249, 0.95)' : 'rgba(56, 189, 248, 0.62)';
      ctx.lineWidth = 1.5 + p * 2.2;
    }
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(tg.x1, tg.y1);
    ctx.lineTo(tg.x2, tg.y2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. 2D Chibi Deva Path Pain (3 Stages + Stage 3 Smear Distortion!)
  drawChibiPain();

  // 6. Torn Cloth Scraps
  for (let i = 0; i < clothScraps.length; i++) {
    const cs = clothScraps[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, cs.life / cs.maxLife);
    ctx.translate(cs.x, cs.y);
    ctx.rotate(cs.rot);
    ctx.fillStyle = cs.color;
    ctx.fillRect(-cs.w / 2, -cs.h / 2, cs.w, cs.h);
    ctx.restore();
  }

  // 7. Authentic Naruto Ninjutsu Projectiles
  for (let i = 0; i < projectiles.length; i++) {
    drawAuthenticJutsu(projectiles[i]);
  }

  // 8. Shinra Tensei Full-Screen Anime Repulsion Dome + Rinnegan Ripple Rays
  if (player.shinraActiveMs > 0) {
    const sp = player.shinraActiveMs / 520;
    const sProg = Math.max(0, Math.min(0.999, 1 - sp));
    const sFrame = Math.min(7, Math.floor(sProg * 8));
    const ox = player.shinraOriginX || player.x;
    const oy = player.shinraOriginY || player.y;
    ctx.save();
    // 8-frame hand-designed anime Rinnegan Repulsion Shockwave expanding across the entire arena!
    ctx.save();
    ctx.translate(ox, oy);
    const sSize = Math.max(W, H) * (0.55 + sProg * 1.25);
    drawAnimSheet('sheet_shinra', sFrame, sSize, sSize, sProg * 0.35, false, Math.min(1, sp * 1.45), true);
    ctx.restore();
    // Glowing translucent gravity compression dome fill
    const domeG = ctx.createRadialGradient(ox, oy, Math.max(4, player.shinraWaveR * 0.45), ox, oy, Math.max(10, player.shinraWaveR));
    domeG.addColorStop(0, 'rgba(168, 85, 247, 0)');
    domeG.addColorStop(0.75, 'rgba(192, 132, 252, ' + (sp * 0.24) + ')');
    domeG.addColorStop(0.94, 'rgba(255, 255, 255, ' + (sp * 0.52) + ')');
    domeG.addColorStop(1, 'rgba(216, 180, 254, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(ox, oy, player.shinraWaveR, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Rinnegan ripple rings radiating from Pain
    ctx.strokeStyle = 'rgba(216, 180, 254, ' + (sp * 0.72) + ')';
    ctx.lineWidth = 2;
    for (let rr = 1; rr <= 4; rr++) {
      ctx.beginPath();
      ctx.arc(ox, oy, player.shinraWaveR * (rr * 0.22), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 24 High-speed anime radial repulsion pressure rays
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (sp * 0.65) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let ray = 0; ray < 24; ray++) {
      const ra = (ray / 24) * Math.PI * 2 + (1 - sp) * 0.15;
      const rInner = Math.max(24, player.shinraWaveR * 0.55);
      const rOuter = player.shinraWaveR * 1.04;
      ctx.moveTo(ox + Math.cos(ra) * rInner, oy + Math.sin(ra) * rInner);
      ctx.lineTo(ox + Math.cos(ra) * rOuter, oy + Math.sin(ra) * rOuter);
    }
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < shockwaves.length; i++) {
    const sw = shockwaves[i];
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = sw.stroke;
    ctx.lineWidth = sw.lw;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();

    const g = ctx.createRadialGradient(sw.x, sw.y, sw.r * 0.35, sw.x, sw.y, sw.r);
    g.addColorStop(0, 'rgba(168, 85, 247, 0)');
    g.addColorStop(1, 'rgba(192, 132, 252, 0.28)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  // 8.5 Anime Hit Impact Star Bursts
  for (let i = 0; i < impactStars.length; i++) {
    const st = impactStars[i];
    const prog = 1 - st.life / st.maxLife;
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.rot + prog * 0.4);
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const rad = (k % 2 === 0 ? st.r * (0.7 + prog * 0.8) : st.r * 0.26);
      if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 9. Particles
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Anime Rain & Stage 3 Sakuga Speed Lines
  ctx.save();
  ctx.strokeStyle = 'rgba(228, 228, 231, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < rain.length; i++) {
    const r = rain[i];
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x - r.len * 0.14, r.y + r.len);
  }
  ctx.stroke();
  ctx.restore();

  // Monochrome Anime Impact Frame on 1/3 HP Collapse Awakening
  if (impactFlashMs > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (impactFlashMs / 240) * 0.8 + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let a = 0; a < 28; a++) {
      const ang = (a / 28) * Math.PI * 2;
      ctx.moveTo(player.x + Math.cos(ang) * 70, player.y + Math.sin(ang) * 70);
      ctx.lineTo(player.x + Math.cos(ang) * Math.max(W, H), player.y + Math.sin(ang) * Math.max(W, H));
    }
    ctx.stroke();
    ctx.restore();
  }

  // 11. Floating Callouts
  for (let i = 0; i < callouts.length; i++) {
    const c = callouts[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
    ctx.font = '800 ' + c.size + 'px ' + font;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090b';
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  ctx.restore();
}

function getActivePainSprite() {
  if (player.hitRecoilMs > 0 && player.visualStage < 3 && imgPainHit && imgPainHit.complete && imgPainHit.naturalWidth > 0) {
    return imgPainHit;
  }
  if (player.visualStage === 3) return imgPain3;
  if (player.visualStage === 2) return imgPain2;
  return imgPain1;
}

function drawChibiPain() {
  const sprite = getActivePainSprite();
  const baseSize = Math.max(48, Math.min(62, W * 0.142));
  // Enlarge Stage 3 slightly so the hilarious Stage 3 collapsed putty face pops clearly!
  const drawSize = player.visualStage === 3 ? baseSize * 1.22 : baseSize;
  const bob = Math.sin(player.bobPhase) * 3.2;

  ctx.save();

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + baseSize * 0.42, baseSize * 0.27, baseSize * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Exact Core Hitbox & 5.0s Shinra Cooldown Indicator Ring beneath feet
  const ready = player.shinraCdMs <= 0;
  const cdPct = ready ? 1 : 1 - (player.shinraCdMs / SHINRA_CD_MS);
  ctx.beginPath();
  ctx.arc(player.x, player.y + 4, player.hitboxR + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdPct);
  ctx.strokeStyle = ready ? 'rgba(192, 132, 252, 0.85)' : 'rgba(253, 224, 71, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stage 3 Smear-Frame Ghost Afterimages
  if (player.visualStage === 3 && sprite.complete && sprite.naturalWidth > 0) {
    for (let g = player.ghosts.length - 1; g >= 0; g--) {
      const gh = player.ghosts[g];
      ctx.save();
      ctx.globalAlpha = gh.a * 0.55;
      ctx.translate(gh.x, gh.y + bob);
      ctx.transform(gh.sx, 0, gh.sk, gh.sy, 0, 0);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }
  }

  // Main Chibi Sprite with Hit-Recoil Animation & Stage 3 Rubber-Putty Deformation!
  ctx.translate(player.x, player.y + bob);
  if (player.hitRecoilMs > 0) {
    const rp = player.hitRecoilMs / 340;
    const recoilLean = player.hitDir * rp * 0.34;
    const squashX = 1 + rp * 0.22;
    const squashY = 1 - rp * 0.16;
    ctx.rotate(recoilLean);
    ctx.scale(player.hitDir < 0 ? -squashX : squashX, squashY);
  } else {
    ctx.transform(player.stretchX, 0, player.skewAngle, player.stretchY, 0, 0);
  }

  if (player.hitTremorMs > 0) {
    ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  }

  if (sprite.complete && sprite.naturalWidth > 0) {
    ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  } else {
    ctx.fillStyle = '#9333ea';
    ctx.beginPath();
    ctx.arc(0, 0, player.hitboxR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Douyin-safe Purple/White Gravity Shield Flicker on Hit (Zero red blood!)
  if (player.hitTremorMs > 0) {
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.hitboxR + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// --- High-Craft Japanese Anime Sakuga Ninjutsu VFX Helpers ---
function drawJaggedLightning(x1, y1, x2, y2, segs, jitter, color, lw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const mx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter;
    const my = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawRibbonTrail(trail, widthStart, colorOuter, colorInner) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < trail.length - 1; i++) {
    const frac = 1 - i / trail.length;
    ctx.globalAlpha = frac * 0.72;
    ctx.strokeStyle = colorOuter;
    ctx.lineWidth = Math.max(1.5, widthStart * frac);
    ctx.beginPath();
    ctx.moveTo(trail[i].x, trail[i].y);
    ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
    ctx.stroke();
    if (colorInner) {
      ctx.strokeStyle = colorInner;
      ctx.lineWidth = Math.max(1, widthStart * frac * 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAnimeFireBlob(r, seed, deflected, palette) {
  const outer = deflected ? '#9333ea' : (palette ? palette[0] : '#dc2626');
  const mid = deflected ? '#c084fc' : (palette ? palette[1] : '#f97316');
  const core = deflected ? '#f3e8ff' : (palette ? palette[2] : '#fef08a');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(2, 0, r * 0.15, -3, 0, r * 1.45);
  g.addColorStop(0, core);
  g.addColorStop(0.45, mid);
  g.addColorStop(0.8, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(-2, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // Cel-shaded turbulent outer licks
  ctx.fillStyle = outer;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const tailBoost = (a > Math.PI * 0.55 && a < Math.PI * 1.45) ? 1.48 : 0.94;
    const wave = Math.sin(seed * 2.4 + k * 2.1) * (r * 0.22);
    const rad = r * tailBoost + wave;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad * 0.86;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mid flame tongues
  ctx.fillStyle = mid;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const rad = r * 0.72 + Math.cos(seed * 3 + k * 1.9) * (r * 0.14);
    const px = Math.cos(a) * rad + 2;
    const py = Math.sin(a) * rad * 0.82;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // White-hot core
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(r * 0.18, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- Custom Multi-Layer Authentic Naruto Ninjutsu Renderers (Anime-Accurate Choreography + VFX Sprites) ---
function drawAuthenticRasengan(r, spin, alpha) {
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  // Outer air-pressure distortion ring
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2); ctx.stroke();

  // Swirling sky-blue chakra sphere (authentic Naruto Rasengan, no planet ring!)
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.32, '#e0f2fe');
  g.addColorStop(0.68, '#38bdf8');
  g.addColorStop(1, 'rgba(2, 132, 199, 0.15)');
  ctx.fillStyle = '#ffffff';
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

  // 6 counter-rotating white-cyan curved chakra swirl lines
  for (let k = 0; k < 6; k++) {
    const dir = k % 2 === 0 ? 1 : -1.35;
    const a0 = spin * dir + (k / 6) * Math.PI * 2;
    ctx.strokeStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = k % 2 === 0 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.45 + (k % 3) * 0.18), a0, a0 + Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAuthenticJutsu(p) {
  const ang = Math.atan2(p.vy, p.vx);

  // 1. World-space Anime Motion Trails & Continuous Bodies
  if (p.trail && p.trail.length > 1) {
    if (p.kind === 'katon') {
      // Roaring flame jet stream behind the inflating fireball
      drawRibbonTrail(p.trail, p.r * 1.35, p.deflected ? '#9333ea' : '#dc2626', '#fef08a');
    } else if (p.kind === 'goryuka' || p.kind === 'hosenka') {
      drawRibbonTrail(p.trail, p.r * 1.15, p.deflected ? '#a855f7' : '#ea580c', '#fde047');
    } else if (p.kind === 'raikiri' || p.kind === 'raiju') {
      // Kakashi's blinding cyan-white lightning dash streak + jagged electric arcs
      drawRibbonTrail(p.trail, p.r * 0.9, '#0284c7', '#e0f2fe');
      for (let t = 0; t < Math.min(5, p.trail.length - 1); t++) {
        drawJaggedLightning(p.trail[t].x, p.trail[t].y, p.trail[t + 1].x, p.trail[t + 1].y, 5, 16, '#38bdf8', 3.0);
        drawJaggedLightning(p.trail[t].x, p.trail[t].y, p.trail[t + 1].x, p.trail[t + 1].y, 4, 8, '#ffffff', 1.5);
      }
    } else if (p.kind === 'suiryudan') {
      // Sparkling translucent seafoam & surging water wake trailing behind the full-body Water Dragon!
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = p.trail.length - 1; i >= 1; i--) {
        const frac = 1 - i / p.trail.length;
        ctx.strokeStyle = 'rgba(56, 189, 248, ' + (frac * 0.48) + ')';
        ctx.lineWidth = p.r * (0.25 + frac * 1.35);
        ctx.beginPath();
        ctx.moveTo(p.trail[i].x, p.trail[i].y);
        ctx.lineTo(p.trail[i - 1].x, p.trail[i - 1].y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(224, 242, 254, ' + (frac * 0.65) + ')';
        ctx.lineWidth = p.r * (0.1 + frac * 0.42);
        ctx.beginPath();
        ctx.moveTo(p.trail[i].x, p.trail[i].y);
        ctx.lineTo(p.trail[i - 1].x, p.trail[i - 1].y);
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.kind === 'rasenshuriken') {
      drawRibbonTrail(p.trail, p.r * 0.9, 'rgba(56, 189, 248, 0.45)', 'rgba(224, 242, 254, 0.85)');
    } else if (p.kind === 'soshiken') {
      drawRibbonTrail(p.trail, p.r * 1.05, '#2563eb', '#93c5fd');
    } else if (p.kind === 'yagai') {
      // Blood-red steam distortion ribbon behind Might Guy's crimson dragon
      drawRibbonTrail(p.trail, p.r * 2.1, 'rgba(153, 27, 27, 0.82)', '#f87171');
    } else if (p.kind === 'bijudama') {
      drawRibbonTrail(p.trail, p.r * 1.35, 'rgba(59, 7, 100, 0.85)', 'rgba(217, 70, 239, 0.68)');
    } else if (p.kind === 'gatsuga') {
      drawRibbonTrail(p.trail, p.r * 1.15, 'rgba(161,161,170,0.55)', 'rgba(255,255,255,0.75)');
    } else if (p.kind === 'shintenshin') {
      drawRibbonTrail(p.trail, 8, '#c026d3', '#f5d0fe');
    }
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.deflected) {
    ctx.fillStyle = 'rgba(216,180,254,0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const pulse = 1 + Math.sin(elapsedMs * 0.018 + (p.spin || 0)) * 0.07;

  if (p.kind === 'kunai') {
    if (!drawVfxSprite('vfx_hiraishin', 34, ang, false)) {
      ctx.rotate(ang);
      ctx.fillStyle = '#e4e4e7'; ctx.fillRect(-10, -2, 20, 4);
    }
  } else if (p.kind === 'fuma') {
    drawVfxSprite('vfx_fuma', p.r * 3.1, p.spin, false);
  } else if (p.kind === 'katon') {
    // Authentic Uchiha Fireball Jutsu: mouth-cone jet inflating into a MASSIVE roaring cel-shaded fireball!
    const inflate = 0.45 + 0.55 * Math.min(1, (p.ageMs || 350) / 280);
    // Ground heat-glow reflection
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const hg = ctx.createRadialGradient(0, 16, 6, 0, 16, p.r * 3.1 * inflate);
    hg.addColorStop(0, 'rgba(251, 146, 60, 0.5)');
    hg.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(0, 16, p.r * 3.1 * inflate, p.r * 1.85 * inflate, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Outer anime roaring flame corona
    ctx.save();
    ctx.rotate(ang);
    const cg = ctx.createRadialGradient(0, 0, p.r * 0.4 * inflate, -p.r * 0.4, 0, p.r * 2.4 * inflate);
    cg.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
    cg.addColorStop(0.55, 'rgba(234, 88, 12, 0.45)');
    cg.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(-p.r * 0.35, 0, p.r * 2.6 * inflate, p.r * 2.05 * inflate, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const kAge = p.ageMs || 0;
    const kFrame = kAge < 110 ? 0 : (kAge < 220 ? 1 : (2 + Math.floor((kAge - 220) / 72) % 4));
    if (!drawAnimSheet('sheet_katon', kFrame, p.r * 6.4 * pulse, p.r * 6.4 * pulse, ang, true, 1, false)) {
      drawVfxSprite('vfx_katon', p.r * 5.8 * inflate * pulse, ang, true);
    }
  } else if (p.kind === 'hosenka') {
    drawVfxSprite('vfx_katon', p.r * 3.3 * pulse, ang, true);
  } else if (p.kind === 'goryuka') {
    drawVfxSprite('vfx_goryuka', p.r * 4.3 * pulse, ang, true);
  } else if (p.kind === 'gokamekkyaku' || p.kind === 'goemon') {
    // Towering advancing wall of cel-shaded flames
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fw = ctx.createRadialGradient(0, 0, 6, 0, 0, p.r * 2.2);
    fw.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
    fw.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = fw;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawVfxSprite('vfx_fire_wall', p.r * 3.8 * pulse, 0, false);
  } else if (p.kind === 'raikiri') {
    // Authentic Kakashi Raikiri: piercing white-cyan lightning blade spearhead + crackling arcs
    ctx.save();
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(6, 0, 2, 0, 0, p.r * 2.8);
    lg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    lg.addColorStop(0.35, 'rgba(56, 189, 248, 0.72)');
    lg.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 3.1, p.r * 1.45, 0, 0, Math.PI * 2); ctx.fill();
    // Sharp electric lance blade
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.r * 2.1, 0);
    ctx.lineTo(-p.r * 1.6, -p.r * 0.55);
    ctx.lineTo(-p.r * 0.9, 0);
    ctx.lineTo(-p.r * 1.6, p.r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawVfxSprite('vfx_raikiri', p.r * 3.4 * pulse, ang + p.spin * 0.3, false, 0.88);
  } else if (p.kind === 'raiju') {
    drawVfxSprite('vfx_raiju', p.r * 4.5 * pulse, ang, true);
  } else if (p.kind === 'rasenshuriken') {
    // Target detonation lock-on crosshair
    if (!p.deflected && p.targetX !== undefined) {
      ctx.save();
      ctx.translate(-p.x, -p.y);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.targetX, p.targetY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.beginPath(); ctx.arc(p.targetX, p.targetY, 74, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.targetX, p.targetY, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // High-speed translucent cyan wind-shriek spin blur disc
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wg = ctx.createRadialGradient(0, 0, p.r * 0.3, 0, 0, p.r * 2.25);
    wg.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    wg.addColorStop(0.55, 'rgba(125, 211, 252, 0.42)');
    wg.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 2.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 4 sweeping white slicing wind arcs around the spinning shuriken
    ctx.save();
    ctx.rotate(p.spin * 1.45);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2.4;
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 1.85, ba, ba + 0.9);
      ctx.stroke();
    }
    ctx.restore();
    drawVfxSprite('vfx_rasenshuriken', p.r * 3.9, p.spin * 1.4, false);
  } else if (p.kind === 'odama') {
    // Authentic Naruto Odama Rasengan (swirling sky-blue chakra orb, NO Saturn ring!)
    drawAuthenticRasengan(p.r * 1.42 * pulse, p.spin * 1.8, 0.98);
  } else if (p.kind === 'shinkugyoku') {
    // Danzo's Wind Style: Vacuum Sphere (compressed translucent white-cyan air bullets)
    ctx.save();
    const vg = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r * 1.25);
    vg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    vg.addColorStop(0.65, 'rgba(186, 230, 253, 0.62)');
    vg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = vg;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 0.95, p.spin, p.spin + Math.PI * 1.4); ctx.stroke();
    ctx.restore();
  } else if (p.kind === 'suiryudan') {
    const headAng = (p.trail && p.trail.length > 2)
      ? Math.atan2(p.y - p.trail[2].y, p.x - p.trail[2].x)
      : ang;
    const im = VFX_IMGS['vfx_suiryudan'];
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.save();
      ctx.rotate(headAng);
      if (Math.cos(headAng) < 0) ctx.scale(1, -1);
      // Undulating anime sakuga squash/stretch as the Water Dragon surges forward!
      const sy = 1 + Math.sin(elapsedMs * 0.016 + (p.wavePhase || 0)) * 0.08;
      const sx = 1 / Math.sqrt(sy);
      ctx.scale(sx, sy);
      // Soft aqua water-mist glow underneath
      ctx.globalCompositeOperation = 'lighter';
      const wg = ctx.createRadialGradient(-28, 0, 10, -28, 0, p.r * 4.5);
      wg.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      wg.addColorStop(1, 'rgba(2, 132, 199, 0)');
      ctx.fillStyle = '#ffffff';
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.ellipse(-28, 0, p.r * 4.6, p.r * 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      // Play 8-frame undulating anime Water Dragon swimming cycle (head aligned at hitbox)!
      const sFrame = Math.floor((elapsedMs / 75) + (p.wavePhase || 0)) % 8;
      const sh = VFX_IMGS['sheet_suiryudan'];
      if (sh && sh.complete && sh.naturalWidth > 0) {
        const col = sFrame % 4;
        const row = Math.floor(sFrame / 4);
        const fw = sh.naturalWidth / 4;
        const fh = sh.naturalHeight / 2;
        const drawSize = p.r * 8.6;
        ctx.drawImage(sh, col * fw, row * fh, fw, fh, -drawSize * 0.68, -drawSize * 0.5, drawSize, drawSize);
      } else {
        const drawW = p.r * 9.8;
        const drawH = drawW * (im.naturalHeight / im.naturalWidth);
        ctx.drawImage(im, -drawW * 0.78, -drawH * 0.5, drawW, drawH);
      }
      ctx.restore();
    }
  } else if (p.kind === 'nikudan') {
    drawVfxSprite('vfx_nikudan', p.r * 2.8, p.spin * 1.4, false);
  } else if (p.kind === 'kusho') {
    drawVfxSprite('vfx_kusho', p.r * 3.8 * pulse, ang, true);
  } else if (p.kind === 'soshiken') {
    drawVfxSprite('vfx_soshiken', p.r * 3.9 * pulse, ang, true);
  } else if (p.kind === 'kikaichu') {
    ctx.fillStyle = 'rgba(59, 7, 100, 0.28)';
    ctx.beginPath(); ctx.arc(0, 0, p.r * 1.08, 0, Math.PI * 2); ctx.fill();
    for (let b = 0; b < 26; b++) {
      const ba = p.spin * (b % 2 === 0 ? 0.95 : -0.75) + (b / 26) * Math.PI * 2;
      const br = ((b * 7) % 10 + 2) * (p.r * 0.092);
      const bx = Math.cos(ba) * br;
      const by = Math.sin(ba) * br;
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.ellipse(bx, by, 3.2, 2.1, ba, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(192, 132, 252, 0.75)';
      ctx.fillRect(bx - 1, by - 1, 2, 1.2);
    }
  } else if (p.kind === 'gatsuga') {
    drawVfxSprite('vfx_gatsuga', p.r * 4.4 * pulse, ang, true);
  } else if (p.kind === 'shintenshin') {
    drawVfxSprite('vfx_shintenshin', p.r * 4.2 * pulse, ang, true);
  } else if (p.kind === 'yagai') {
    // Blood-red steam aura + crimson flame dragon
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const yg = ctx.createRadialGradient(0, 0, 6, 0, 0, p.r * 2.9);
    yg.addColorStop(0, 'rgba(239, 68, 68, 0.62)');
    yg.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = yg;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 2.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawVfxSprite('vfx_yagai', p.r * 4.8 * pulse, ang, true);
  } else if (p.kind === 'bijudama') {
    // Authentic Nine-Tails Bijudama: spiraling red (+8) & blue (+2) chakra particles compressing into a pitch-black dense orb!
    for (let c = 0; c < 10; c++) {
      const ca = elapsedMs * 0.014 + (c / 10) * Math.PI * 2;
      const cr = p.r * (1.55 + Math.sin(elapsedMs * 0.01 + c) * 0.35);
      ctx.fillStyle = c < 8 ? '#ef4444' : '#38bdf8';
      ctx.beginPath(); ctx.arc(Math.cos(ca) * cr, Math.sin(ca) * cr, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    drawVfxSprite('vfx_bijudama', p.r * 3.45 * pulse, p.spin * 0.3, false);
  }

  ctx.restore();
}

function drawHazard(hz) {
  ctx.save();
  if (hz.kind === 'rasen_dome') {
    const prog = Math.max(0, Math.min(0.999, 1 - hz.ms / hz.maxMs));
    const fIdx = Math.min(7, Math.floor(prog * 8));
    const sz = hz.maxR * (2.55 + Math.sin(prog * Math.PI) * 0.45);
    ctx.translate(hz.x, hz.y);
    if (!drawAnimSheet('sheet_rasen_boom', fIdx, sz, sz, prog * 0.9, false, 0.98, false)) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.beginPath(); ctx.arc(0, 0, hz.curR || hz.maxR, 0, Math.PI * 2); ctx.fill();
    }
    // Additive wind-glow flash on peak detonation frames
    if (fIdx >= 2 && fIdx <= 5) {
      drawAnimSheet('sheet_rasen_boom', fIdx, sz * 1.08, sz * 1.08, -prog * 0.6, false, 0.42, true);
    }
  } else if (hz.kind === 'haisekisho') {
    const p = 1 - hz.ms / hz.maxMs;
    ctx.translate(hz.x, hz.y);
    if (hz.phase === 'cloud') {
      drawVfxSprite('vfx_haisekisho', hz.r * (1.85 + p * 0.45), 0, false, 0.72 + p * 0.25);
    } else {
      drawVfxSprite('vfx_haisekisho', hz.r * 2.95, 0, false, 1);
    }

  } else if (hz.kind === 'yominuma') {
    ctx.translate(hz.x, hz.y);
    drawVfxSprite('vfx_yominuma', hz.r * 2.2, 0, false, 0.92);

  } else if (hz.kind === 'kagemane') {
    // Shikamaru's razor-sharp slithering pitch-black ground shadow + tendrils
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hz.ox, hz.oy);
    const segs = 8;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const wave = Math.sin(t * 8 + elapsedMs * 0.012) * 11 * (1 - t);
      ctx.lineTo(hz.ox + (hz.x - hz.ox) * t + wave, hz.oy + (hz.y - hz.oy) * t);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(hz.x, hz.y, 16, 11, 0, 0, Math.PI * 2); ctx.fill();

  } else if (hz.kind === 'chobaika') {
    const p = 1 - hz.ms / hz.maxMs;
    if (hz.phase === 'warn') {
      ctx.strokeStyle = '#fb923c';
      ctx.fillStyle = 'rgba(234, 88, 12, 0.14)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(hz.x, hz.y);
      drawVfxSprite('vfx_chobaika', hz.r * (1.2 + p * 0.85), 0, false, 0.25 + p * 0.45);
    } else {
      ctx.translate(hz.x, hz.y);
      drawVfxSprite('vfx_chobaika', hz.r * 2.55, 0, false, 1);
    }

  } else if (hz.kind === 'jukai') {
    // Authentic Hashirama Wood Style: 6 gnarled roots erupting and snaking outward across the crater!
    const grow = Math.min(1, (hz.maxMs - hz.ms) / 360);
    ctx.translate(hz.x, hz.y);
    ctx.fillStyle = 'rgba(41, 37, 36, 0.55)';
    ctx.beginPath(); ctx.ellipse(0, 4, hz.r * 0.9 * grow, hz.r * 0.58 * grow, 0, 0, Math.PI * 2); ctx.fill();
    for (let rIdx = 0; rIdx < 6; rIdx++) {
      const ba = (rIdx / 6) * Math.PI * 2 + 0.3;
      const len = hz.r * 0.96 * grow;
      const bend = Math.sin(elapsedMs * 0.004 + rIdx * 1.7) * 14;
      const cx1 = Math.cos(ba + 0.35) * len * 0.55 + bend * 0.4;
      const cy1 = Math.sin(ba + 0.35) * len * 0.55 - bend * 0.3;
      const ex = Math.cos(ba) * len;
      const ey = Math.sin(ba) * len;
      ctx.strokeStyle = '#3f2305';
      ctx.lineWidth = 11 * grow;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(cx1, cy1, ex, ey); ctx.stroke();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 6 * grow;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(cx1, cy1, ex, ey); ctx.stroke();
      // Green leaf clusters at root tips
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.arc(ex, ey, 7 * grow, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(ex - 2, ey - 2, 3.2 * grow, 0, Math.PI * 2); ctx.fill();
    }

  } else if (hz.kind === 'kamui') {
    // Authentic Kakashi/Obito Kamui: concentric space-twisting spiral pulling debris inward!
    ctx.translate(hz.x, hz.y);
    const spin = elapsedMs * 0.011;
    drawVfxSprite('vfx_kamui', hz.r * 3.25, spin, false, hz.suppressedMs > 0 ? 0.35 : 0.96);
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
    ctx.lineWidth = 2;
    for (let s = 0; s < 5; s++) {
      const sa = spin * 1.5 + (s / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, hz.r * (0.45 + s * 0.14), sa, sa + 1.15);
      ctx.stroke();
    }

  } else if (hz.kind === 'amaterasu') {
    ctx.translate(hz.x, hz.y);
    if (hz.phase === 'lock') {
      // Itachi/Sasuke Mangekyo Sharingan crimson lock-on flash
      ctx.rotate(elapsedMs * 0.01);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
      ctx.beginPath(); ctx.arc(0, 0, hz.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      for (let t = 0; t < 3; t++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(hz.r * 0.52, -hz.r * 0.25, hz.r * 0.82, 0);
        ctx.quadraticCurveTo(hz.r * 0.42, hz.r * 0.2, 0, 0);
        ctx.fill();
      }
    } else {
      // Animated writhing jet-black Amaterasu flames with eerie crimson-purple glow
      const pulse = 1 + Math.sin(elapsedMs * 0.025) * 0.09;
      drawVfxSprite('vfx_amaterasu', hz.r * 2.75 * pulse, 0, false, 0.98);
      for (let f = 0; f < 5; f++) {
        const fa = (f / 5) * Math.PI * 2 + elapsedMs * 0.003;
        const fx = Math.cos(fa) * hz.r * 0.48;
        const fy = Math.sin(fa) * hz.r * 0.32;
        const fh = hz.r * (0.55 + Math.sin(elapsedMs * 0.022 + f * 2) * 0.2);
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx - 7, fy);
        ctx.quadraticCurveTo(fx, fy - fh, fx + 7, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

  } else if (hz.kind === 'hiraishin') {
    if (hz.phase === 'kunai') {
      ctx.strokeStyle = '#facc15';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.translate(hz.x, hz.y);
      drawVfxSprite('vfx_hiraishin', 60, Math.PI * 0.35, false, 1);
    } else {
      // Minato Yellow Flash teleport bolt + instant authentic Rasengan slam!
      drawJaggedLightning(hz.x, 0, hz.x, hz.y, 8, 28, '#fde047', 5.5);
      drawJaggedLightning(hz.x, 0, hz.x, hz.y, 8, 12, '#ffffff', 2.4);
      ctx.translate(hz.x, hz.y);
      drawAuthenticRasengan(hz.r * 0.95, elapsedMs * 0.025, 0.96);
    }

  } else if (hz.kind === 'kirin') {
    const p = 1 - hz.ms / hz.maxMs;
    if (hz.phase === 'warn') {
      // Dark storm clouds gathering overhead with flickering sheet lightning
      const cg = ctx.createLinearGradient(0, 0, 0, 150);
      cg.addColorStop(0, 'rgba(15, 23, 42, ' + (0.55 + p * 0.35) + ')');
      cg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = '#ffffff';
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, W, 150);
      if (Math.random() < 0.35) {
        drawJaggedLightning(hz.x + (Math.random() - 0.5) * 140, 10, hz.x + (Math.random() - 0.5) * 60, 110, 5, 22, '#bae6fd', 2.2);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r * p, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Colossal Kirin Thunder Dragon descending vertically from the heavens!
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.fillRect(hz.x - hz.r * 0.65, 0, hz.r * 1.3, hz.y);
      drawJaggedLightning(hz.x, 0, hz.x, hz.y, 10, 32, '#0284c7', 8);
      drawJaggedLightning(hz.x, 0, hz.x, hz.y, 10, 18, '#38bdf8', 5);
      drawJaggedLightning(hz.x, 0, hz.x, hz.y, 10, 8, '#ffffff', 2.8);
      ctx.translate(hz.x, hz.y - 18);
      drawVfxSprite('vfx_kirin', hz.r * 3.45, Math.PI * 0.5, false, 1);
    }
  }
  ctx.restore();
}

// --- Main Animation Loop ---
function setMoveTargetFromClient(clientX, clientY, spawnRipple) {
  const rect = canvas.getBoundingClientRect();
  const b = getSafeBounds();
  const x = clientX - rect.left;
  const tx = Math.max(b.minX, Math.min(b.maxX, player.confuseMs > 0 ? W-x : x));
  const y = clientY - rect.top;
  const ty = Math.max(b.minY, Math.min(b.maxY, player.confuseMs > 0 ? H-y : y));
  player.targetX = tx;
  player.targetY = ty;
  if (spawnRipple) {
    targetRipples.push({ x: tx, y: ty, life: 320, maxLife: 320 });
    playSfx('dash');
  }
}

const records = { best: 0, wave: 0, deflect: 0, rounds: 0, endings: [], gold: [] };
const cloud = createCloudProgress(() => ({...records, meme}), data => {
  for (const key of ['best','wave','deflect']) {
    if (Number.isSafeInteger(data[key])) records[key] = Math.max(records[key], data[key]);
  }
  if (Number.isSafeInteger(data.rounds) && data.rounds > 0) records.rounds += data.rounds;
  if (Array.isArray(data.endings)) {
    const valid = data.endings.filter(i => Number.isInteger(i) && i >= 0 && i < COLLAPSE_RICE_ENDINGS.length);
    records.endings = [...new Set([...records.endings, ...valid])];
  }
  if (Array.isArray(data.gold)) {
    const gold = data.gold.filter(i => records.endings.includes(i));
    records.gold = [...new Set([...records.gold, ...gold])];
  }
  if (!touched) meme = !!data.meme;
});
function triggerGameOver() {
  if (gameState !== 'playing') return;
  cancelMovement();
  gameState = 'gameover';
  records.best = Math.max(records.best, Math.floor(elapsedMs));
  records.wave = Math.max(records.wave, waveLv);
  records.deflect = Math.max(records.deflect, deflectedTotal);
  records.rounds++;
  lastRiceEndingIdx = Math.floor(Math.random() * COLLAPSE_RICE_ENDINGS.length);
  if (!records.endings.includes(lastRiceEndingIdx)) records.endings.push(lastRiceEndingIdx);
  if (goldEarned && !records.gold.includes(lastRiceEndingIdx)) records.gold.push(lastRiceEndingIdx);
  cloud.changed();
  const ending = COLLAPSE_RICE_ENDINGS[lastRiceEndingIdx];
  ending.frames.forEach(image);
  speakLine(ending.voice, true);
}
function openGallery() {
  galleryIndex = lastRiceEndingIdx;
  gameState = 'gallery';
}
function restart() {
  resetMatch();
  gameState = 'playing';
  lastTs = performance.now();
  touched = true;
  speakLine('rice_opening', true);
}

let regions;
let positions;
function layout() {
  if (positions) return positions;
  regions = resolveSafeRegions({left:0,top:0,right:W,bottom:H},snapshot,scene.name);
  const top = regions.safe.top + 8;
  let skillY = regions.safe.bottom - 66;
  const required = scene.drag ? 226 : 94;
  while (skillY > top + 240 && centeredBand(skillY-60,skillY+60,regions).width < required) skillY -= 12;
  const bottom = centeredBand(skillY-60,skillY+60,regions);
  const offset = scene.drag ? Math.min(136, Math.max(51, bottom.width/2 - 68)) : 0;
  const band = centeredBand(top,top+132,regions);
  positions = { top, skillY, skillX: bottom.cx+offset, stickX: bottom.cx-offset,
    w: Math.min(366,band.width-10), x: band.cx };
  return positions;
}
const controls = [];
function box(x,y,w,h,r,fill,stroke) {
  const a=x-w/2, b=y-h/2;
  ctx.beginPath();
  ctx.moveTo(a+r,b);
  ctx.arcTo(a+w,b,a+w,b+h,r);
  ctx.arcTo(a+w,b+h,a,b+h,r);
  ctx.arcTo(a,b+h,a,b,r);
  ctx.arcTo(a,b,a+w,b,r);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle=stroke;
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
}
function label(value,x,y,size,color='#fff',width=W) {
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font=''+size+'px '+font;
  ctx.fillStyle=color;
  ctx.fillText(String(value),x,y,width);
}
function target(x,y,w,h,action) {
  controls.push({x,y,w,h,action});
}
function button(title,x,y,w,action,primary=false) {
  box(x,y,w,42,20,primary?'#7734bc':'#211a30','#d3a8ff');
  label(title,x,y,15,'white',w-12);
  target(x,y,w,46,action);
}
function drawPose(index, x, y, size, frame = Math.floor(performance.now() / 210)) {
  const frames = COLLAPSE_RICE_ENDINGS[index].frames;
  const art = image(frames[frame % frames.length]);
  if (!art.width || !art.height) return;
  const scale = size / Math.max(art.width, art.height);
  const width = art.width * scale;
  const height = art.height * scale;
  ctx.drawImage(art, x - width / 2, y - height / 2, width, height);
}
const poseNames = ['单肩扛米', '双手托天', '三袋登楼', '狂奔漏米', '四连崩坏'];
let posterClean = false;
let posterFrame = 0;

function battleRank() {
  const floors = Math.max(1, Math.floor(elapsedMs / 5000) + Math.floor(deflectedTotal / 4));
  const title = floors >= 12 ? '扛米之神' : floors >= 7 ? '天道扛米王' : floors >= 4 ? '扛米大队长' : '初阶扛米忍者';
  return { floors, title };
}

function openPoster() {
  posterClean = false;
  posterFrame = Math.floor(performance.now() / 210);
  gameState = 'poster';
}

function diamond(x, y, radius, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius * 0.7, y);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius * 0.7, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function framedPose(index, x, y, size, gold, frame) {
  const outer = gold ? '#ffba3a' : '#9e81bb';
  const edge = gold ? '#fff1a6' : '#e5d3fc';
  box(x, y, size, size, 9, gold ? '#784013' : '#31233d', outer);
  box(x, y, size-5, size-5, 7, outer, edge);
  drawPose(index, x, y, size-10, frame);
  if (gold) {
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const px = x + dx * (size/2 - 5);
        const py = y + dy * (size/2 - 5);
        diamond(px, py, 9, '#ab5810');
        diamond(px, py, 6, '#fff5ac');
      }
    }
  }
}

function drawPoster(cx, cy, w, h) {
  const { floors, title } = battleRank();
  const scale = Math.min(w / 300, (h - (posterClean ? 0 : 82)) / 400);
  const center = cy - (posterClean ? 0 : 40);
  const ink = '#24162e';
  const gold = '#ffcf69';
  ctx.save();
  ctx.translate(cx, center);
  ctx.scale(scale, scale);
  box(0, 0, 298, 398, 13, '#fff0ce', '#ffcd70');
  box(0, 0, 286, 386, 10, ink, '#ae7538');
  for (let i = 0; i < 28; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-6, 141);
    ctx.lineTo(6, 141);
    ctx.closePath();
    ctx.fillStyle = '#482844';
    ctx.fill();
    ctx.restore();
  }
  label('神罗天征   /   扛米战报', 0, -171, 13, gold);
  diamond(-105,-171,6,gold);
  diamond(105,-171,6,gold);
  label('我扛上了 '+floors+' 楼！', 0, -133, 31, '#fff1cb', 260);
  framedPose(lastRiceEndingIdx, 0, -17, 186, goldEarned, posterFrame);
  box(0, 78, 166, 34, 6, gold, '#ffedb3');
  label(title, 0, 78, 21, ink);
  label(poseNames[lastRiceEndingIdx] + (goldEarned ? '  ·  金框达成' : ''), 0, 113, 14, '#f9dca3');
  box(0, 155, 264, 56, 7, '#fff0ce');
  const stats = [['存活',fmtTime(elapsedMs)], ['弹飞',deflectedTotal+' 次'], ['围攻',waveLv+' 波']];
  stats.forEach(([name,value],i) => {
    const x = (i-1)*86;
    label(name, x, 142, 12, '#795137');
    label(value, x, 165, 17, ink, 80);
  });
  ctx.restore();
  const toggle = () => { posterClean = !posterClean; };
  target(cx, center, 300*scale, 400*scale, toggle);
  if (posterClean) return;
  const bottom = center+200*scale;
  label('点海报隐藏按钮，用手机截图保存',cx,bottom+16,13,'#f5e4ff',w);
  button('返回结算',cx,bottom+54,Math.min(156,w),()=>{gameState='gameover';});
}

function drawGallery(cx, cy, w, h) {
  const count = COLLAPSE_RICE_ENDINGS.length;
  const stride = Math.min(64, w / count);
  const tile = stride - 7;
  const size = Math.min(214, w-30, Math.max(56, h-290));
  const top = cy - (size+280)/2;
  const gold = records.gold.includes(galleryIndex);
  label('扛米姿势图鉴',cx,top+15,23,'#ffde94',w);
  const column = Math.min(146,w/2);
  function track(x, name, total, color) {
    label(name+'  '+total+'/'+count,x,top+47,14,color,column-6);
    const step = (column-14)/count;
    for (let i=0; i<count; i++) {
      box(x+(i-2)*step,top+63,step-3,5,2,i<total?color:'#50435e');
    }
  }
  track(cx-column/2,'姿势解锁',records.endings.length,'#d6acff');
  track(cx+column/2,'金框收藏',records.gold.length,'#ffcf62');
  framedPose(galleryIndex,cx,top+86+size/2,size,gold);
  const base = top+86+size;
  label('第 '+(galleryIndex+1)+' 式 · '+poseNames[galleryIndex],cx,base+21,18,'#fff1d4',w);
  label(gold?'已获得金框':'在详情连续两次弹飞并抽中此姿势',cx,base+45,13,gold?'#ffd25c':'#e3c9f6',w);
  const rowY = base+93;
  for (let index=0; index<count; index++) {
    const x = cx+(index-(count-1)/2)*stride;
    if (!records.endings.includes(index)) {
      box(x,rowY,tile,tile,8,'#211a30','#695b77');
      label('?',x,rowY-6,19,'#a594b9');
      label('未解锁',x,rowY+11,10,'#c3b6d1',tile-4);
      continue;
    }
    framedPose(index,x,rowY,tile,records.gold.includes(index));
    if (index===galleryIndex) box(x,rowY+tile/2+7,tile-6,4,2,'#fff5e4');
    target(x,rowY,stride-2,Math.max(46,tile),()=>{galleryIndex=index;});
  }
  button('返回结算',cx,base+167,Math.min(168,w),()=>{gameState='gameover';},true);
}
// Native Canvas may offset centered text when fillText's maxWidth is exceeded.
// Fit the font before drawing and leave room for fallback CJK glyphs.
function resultText(text,x,y,size,color,width) {
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle=color;
  ctx.font=size+'px '+font;
  const measured=ctx.measureText(text).width;
  if (measured>width-4) {
    size=Math.floor(size*(width-4)/measured);
    ctx.font=size+'px '+font;
  }
  ctx.fillText(text,x,y);
}
function drawResult() {
  const {top,skillY}=layout();
  const cx=W/2;
  const h=skillY+50-top;
  const w=Math.min(332,centeredBand(top,top+h,regions).width-10);
  const cy=top+h/2;
  ctx.fillStyle='rgba(12,7,22,.83)';
  ctx.fillRect(0,0,W,H);
  if (gameState==='paused') {
    label('战斗暂停',cx,cy-82,26);
    label('存活 '+fmtTime(elapsedMs)+'   弹飞 '+deflectedTotal,cx,cy-40,14,'#e6d2ff');
    button('继续战斗',cx,cy+14,170,()=>{gameState='playing';lastTs=performance.now()},true);
    button('重新开局',cx,cy+72,170,restart);
    return;
  }
  if (gameState === 'poster') return drawPoster(cx, cy, w, h);
  if (gameState === 'gallery') return drawGallery(cx, cy, w, h);
  const item=COLLAPSE_RICE_ENDINGS[lastRiceEndingIdx];
  const buttonGap = 20;
  const buttonHeight = 42;
  const chromeHeight = 232;
  const fixedHeight = chromeHeight + buttonGap + buttonHeight;
  const size = Math.min(188, w-40, Math.max(48, h-fixedHeight-16));
  const cardHeight = size + chromeHeight;
  const y = cy - (size + fixedHeight) / 2;
  const buttonY = y + cardHeight + buttonGap + buttonHeight / 2;
  const accent = goldEarned ? '#ffd06d' : '#d2b1ff';
  box(cx, y + cardHeight/2, w, cardHeight, 18, '#1b1329', accent);
  const inner=w-28;
  const pose=item.quote.match(/（([^）]+)）/);
  resultText(item.headline,cx,y+20,19,'#ffdd99',inner);
  resultText((goldEarned?'金框达成':'第 '+(lastRiceEndingIdx+1)+' 式')+' · '+(pose?pose[1]:poseNames[lastRiceEndingIdx]),cx,y+43,13,accent,inner);
  const artY=y+62;
  if (goldEarned) box(cx, artY+size/2, size+8, size+8, 8, '#a66520', '#ffe39c');
  drawPose(lastRiceEndingIdx, cx, artY + size / 2, size);
  const base=artY+size;
  const { floors, title } = battleRank();
  resultText('扛上 '+floors+' 楼 · '+title,cx,base+28,21,'#ffdb8e',inner);
  const next = [4,7,12].find(level => level > floors);
  const note = next === floors+1 ? '再扛一楼就能晋升！' : item.quote.replace(/（[^）]+）/,'');
  resultText(note,cx,base+52,13,'#eadcff',inner);
  resultText('终结忍术 · '+lastKillerJutsu,cx,base+73,13,'#ffb0a4',inner);
  box(cx,base+111,inner,48,10,'#2b203d');
  const col=inner/4;
  resultText('存活 '+fmtTime(elapsedMs),cx-col,base+101,13,'white',2*col-10);
  resultText('最佳 '+fmtTime(records.best),cx+col,base+101,13,'white',2*col-10);
  resultText('弹飞 '+deflectedTotal+' 次',cx-col,base+122,13,'#eadcff',2*col-10);
  resultText('第 '+waveLv+' 波',cx+col,base+122,13,'#eadcff',2*col-10);
  resultText('扛米姿势解锁 '+records.endings.length+'/'+COLLAPSE_RICE_ENDINGS.length,cx,base+152,16,accent,inner);
  const column = Math.min(w / 3, 108);
  button('结算图鉴',cx-column,buttonY,column-5,openGallery);
  button('战绩海报',cx,buttonY,column-5,openPoster);
  button('再战一次',cx+column,buttonY,column-5,restart,true);
}
function drawStick(x, y) {
  ctx.save();
  ctx.translate(joystick?.x ?? x, joystick?.y ?? y);
  box(0,0,100,100,50,'rgba(32,13,55,.56)','#d3acf3');
  for (const radius of [27,37]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.strokeStyle='rgba(235,210,255,.56)';
    ctx.stroke();
  }
  for (let i=0; i<4; i++) {
    ctx.rotate(Math.PI/2);
    diamond(0,-43,5,'#ead6ff');
  }
  ctx.translate((joystick?.dx ?? 0)*31,(joystick?.dy ?? 0)*31);
  box(0,0,40,40,20,'#9e6be0','#fff2ff');
  box(0,0,28,28,14,'#b48aec','#532975');
  box(0,0,16,16,8,'#d0a5ff','#532975');
  box(0,0,8,8,4,'#281438');
  ctx.restore();
}
function drawHud() {
  controls.length=0;
  if (gameState!=='playing') return drawResult();
  const {x,w,top,skillY}=layout();
  const left=x-w/2, right=x+w/2;
  const purple='#dbadff';
  const stage=['神明降临','战损破衣','画风崩坏'][player.visualStage-1];
  box(x,top+32,w,64,15,'rgba(18,13,26,.91)','#9059bd');
  const face=getActivePainSprite();
  box(left+29,top+31,44,44,22,'#322042',purple);
  if (face.width) ctx.drawImage(face,left+12,top+12,34,39);
  target(left+29,top+31,50,54,()=>speakLine(PAIN_TAP_LINES[painLineIdx++%PAIN_TAP_LINES.length],true));
  const barW=w-75;
  label('天道 · '+stage,left+62+barW*.29,top+19,14,purple,barW*.58);
  label(Math.ceil(player.hp)+'/100',right-43,top+19,13,'#ffe69e',barW*.34);
  box(left+61+barW/2,top+42,barW,10,5,'#56364a');
  ctx.fillStyle='#ffcd96';
  ctx.fillRect(left+61,top+37,barW*player.trailHp/100,10);
  ctx.fillStyle=player.visualStage===3?'#ff953c':'#ff6258';
  ctx.fillRect(left+61,top+37,barW*player.hp/100,10);
  box(x,top+84,w,32,12,'rgba(16,11,22,.87)');
  const statsW=scene.drag?w-110:w-14;
  label(fmtTime(elapsedMs)+'  弹飞 '+deflectedTotal+'  围攻 Lv.'+waveLv,left+7+statsW/2,top+84,13,'#fff',statsW);
  if (scene.drag) {
    label(meme?'空耳':'原版',right-73,top+84,13,purple);
    label('暂停',right-25,top+84,13);
    target(right-73,top+84,46,42,()=>{meme=!meme;cloud.changed()});
    target(right-25,top+84,46,42,()=>{cancelMovement();gameState='paused';stopAudio()});
  }
  if (caption && elapsedMs<captionEnd && touched) {
    box(x,top+133,w,58,10,'rgba(21,13,26,.74)');
    label(caption.speaker,x,top+115,11,purple,w-10);
    label(meme?caption.meme:caption.cn,x,top+134,14,'white',w-12);
    label(caption.jp,x,top+151,11,'#e3d9e6',w-12);
  }
  const challenge = goldEarned ? '本局已赢得姿势金框' :
    scene.drag ? '连续两次弹飞赢金框  '+streak+'/'+streakGoal : '进详情挑战连弹 · 解锁姿势金框';
  if (!touched || !caption || elapsedMs >= captionEnd) {
    box(x,top+124,Math.min(w,252),32,15,'#271a38',purple);
    label(challenge,x,top+124,14,'#ffe2a4',w-14);
  } else if (scene.drag) {
    box(W/2,skillY-112,Math.min(w,236),28,14,'#251733');
    label(challenge,W/2,skillY-112,13,'#ffe2a4',w-14);
  }
  const hint=player.rootMs>0?'已定身 · 释放神罗天征挣脱':player.confuseMs>0?'心转身 · 方向反转':player.slowMs>0?'减速中':'';
  if (hint && feedbackUntil <= elapsedMs) {
    box(W/2,skillY-78,Math.min(228,w),29,14,'#21172b',purple);
    label(hint,W/2,skillY-78,13,'white',w-14);
  }
  const cd=player.shinraCdMs;
  if (feedbackUntil > elapsedMs) {
    const hits = player.shinraClearedCount;
    const feedback = hits ? '弹飞 × '+hits : '未命中';
    const text = detailCast ? feedback + (goldEarned ? '  金框达成！' : '  连击 '+streak+'/'+streakGoal) : feedback;
    box(W/2,skillY-78,Math.min(220,w),36,17,'#331949','#ffd078');
    label(text,W/2,skillY-78,18,'#ffe392',w-12);
  }
  const {stickX,skillX} = layout();
  if (scene.drag) drawStick(stickX,skillY);
  ctx.save();
  ctx.translate(skillX,skillY);
  if (scene.drag) ctx.scale(1.1,1.1);
  if (!cd) {
    const radius = 49 + 3*Math.sin(performance.now()/190);
    box(0,0,2*radius,2*radius,radius,'rgba(255,200,102,.18)','#ffdb8e');
  }
  box(0,0,88,88,44,'#240d3b',purple);
  box(0,0,75,75,37,cd?'#2a2135':'#572781','#ab71e3');
  ctx.beginPath();
  ctx.arc(0,0,41,-Math.PI/2,Math.PI*(1.5-2*cd/SHINRA_CD_MS));
  ctx.strokeStyle='#f3ceff';
  ctx.lineWidth=3;
  ctx.stroke();
  if(window.ArcadeI18n&&window.ArcadeI18n.isEn()){
    label('Almighty',0,-9,12,'#ffffff',62);
    label(cd?(cd/1000).toFixed(1)+'s':'Push!',0,11,13,'#f9db9a',58);
  }else{
    label('神罗天征',0,-8,15);
    label(cd?(cd/1000).toFixed(1)+'s':'弹飞',0,13,14,'#f9db9a');
  }
  ctx.restore();
  const hitSize = scene.drag ? 104 : 90;
  target(skillX,skillY,hitSize,hitSize,triggerShinraTensei);
}

function redraw() {
  drawScene();
  drawHud();
}
function frame(ts) {
  if (!visible) return;
  const dt=Math.min(45,Math.max(0,ts-lastTs));
  lastTs=ts;
  if (gameState==='playing' && touched) {
    if (hitStopMs>0) {
      hitStopMs=Math.max(0,hitStopMs-dt);
      shakeMs=Math.max(0,shakeMs-dt);
    } else stepGame(dt);
  }
  redraw();
  rafId=requestAnimationFrame(frame);
}
function relayout() {
  positions=null;
  resizeStage();
  layout();
  redraw();
}
function cancelMovement() {
  movementId=null;
  pointerFollow=false;
  joystick=null;
}
function steer(x,y) {
  const dx = x-joystick.x;
  const dy = y-joystick.y;
  const distance = Math.hypot(dx,dy);
  const strength = Math.min(1, Math.max(0,(distance-5)/26));
  joystick.dx = dx * strength / Math.max(1,distance);
  joystick.dy = dy * strength / Math.max(1,distance);
}
function allowed(e) {
  return isPointInteractive({x:e.clientX,y:e.clientY},regions);
}
canvas.addEventListener('pointerdown',e=>{
  if (!visible || !started || !allowed(e)) return;
  if (gameState==='playing') beginRoundAudio();
  const control=controls.find(c=>Math.abs(c.x-e.clientX)<=c.w/2 && Math.abs(c.y-e.clientY)<=c.h/2);
  if (control) {
    control.action();
    redraw();
  } else if (gameState==='playing' && movementId===null) {
    movementId=e.pointerId;
    const {stickX,skillY} = layout();
    const dx = e.clientX-stickX;
    const dy = e.clientY-skillY;
    const distance = Math.hypot(dx,dy);
    if (scene.drag && distance <= 66) {
      const shift = Math.min(1,10/Math.max(1,distance));
      joystick = {x:stickX+dx*shift,y:skillY+dy*shift,dx:0,dy:0};
      player.targetX = player.targetY = null;
      steer(e.clientX,e.clientY);
      return;
    }
    pointerFollow=scene.drag;
    setMoveTargetFromClient(e.clientX,e.clientY,true);
  }
});
canvas.addEventListener('pointermove',e=>{
  if (movementId!==e.pointerId || gameState!=='playing') return;
  if (joystick) {
    steer(e.clientX,e.clientY);
  } else if (pointerFollow && allowed(e)) {
    setMoveTargetFromClient(e.clientX,e.clientY,false);
  }
});
for (const event of ['pointerup','pointercancel']) {
  window.addEventListener(event,e=>{if (movementId===e.pointerId) cancelMovement()});
}
async function loadFont() {
  const path='fonts/NotoSansSC-Subset.ttf';
  let family=dy.loadFont?.(path);
  if (!family && typeof FontFace==='function' && document.fonts) {
    const face=await new FontFace('GameFont','url('+path+')').load();
    document.fonts.add(face);
    family=face.family;
  }
  if (family) font=JSON.stringify(family)+', sans-serif';
}
let wanted='feed';
function resume() {
  if (!started || !visible) return;
  relayout();
  if (rafId!==null) cancelAnimationFrame(rafId);
  lastTs=performance.now();
  rafId=requestAnimationFrame(frame);
}
const subscription=dy.watchSafeArea(next=>{
  snapshot=next;
  if (started) relayout();
});
window.addEventListener('resize',()=>{if (started) relayout()});
window.addEventListener('pagehide',e=>{if (!e.persisted) subscription?.unsubscribe()});
dy.onLifecycleChange(state=>{
  visible=state.visible;
  cancelMovement();
  if (!visible) {
    stopAudio();
    if (rafId!==null) cancelAnimationFrame(rafId);
    rafId=null;
    return;
  }
  if (state.type === 'show') void cloud.start();
  wanted=state.scene || 'feed';
  if (wanted==='detail') {
    import('./scenes/detail.js').then(module=>{
      if (wanted!=='detail') return;
      scene=module.default;
      resume();
    }).catch(error=>console.warn('详情加载失败',error));
  } else {
    scene=feed;
    if (gameState==='paused') gameState='playing';
  }
  resume();
});
cloud.start();
function whenLoaded(im) {
  if (im.width) return Promise.resolve();
  return new Promise(resolve=>{
    im.onload=resolve;
    im.onerror=()=>{console.warn('加载失败',im.src);resolve()};
  });
}
Promise.all([whenLoaded(imgBg),whenLoaded(imgPain1),loadFont().catch(e=>console.warn('字体',e))]).then(()=>{
  resizeStage();
  resetMatch();
  started=true;
  resume();
  ready();
});
