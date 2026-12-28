import {unlockedIds,clearedSpots,saveDex} from './progress.js';
export function village(feed,opening=0){
let app,ctx,dex=false,meter='0%';const ui={};
const mapImg='assets/sprite0.jpg'
let backgroundPainted=false,firstPaintAt=0
      const POND_BG_SRC   = "assets/sprite5.jpg";
      const YARD_BG_SRC   = "assets/sprite6.jpg";
      const CANE_BG_SRC   = "assets/sprite7.jpg";
      const DOG_BG_SRC    = "assets/sprite8.jpg";
      const FEAST_BG_SRC  = "assets/sprite9.jpg";
      const SPEAR_SRC     = "assets/sprite10.webp";
      const BUCKET_SRC    = "assets/sprite11.webp";
      const YELLOWDOG_SRC = "assets/sprite12.webp";

      const POND_POOL = [
        {
          id: "pond_steel", spot: "村口鱼塘", name: "50米钢板残片", rarity: "R",
          weight: 28, pullResistance: 0.9, power: 50000, weightLabel: "50 米厚（原定 50 毫米）",
          accent: "#fb923c", hookOffsetY: -0.36, omenText: "水面浮起一层滚烫铁锈气泡！",
          desc: "吴家老祖昨天练回马枪嫌不够硬，随手甩进泥塘垫桌脚的边角料，中间枪眼还在冒火星。",
          img: "assets/sprite13.webp"
        },
        {
          id: "pond_kaiju", spot: "村口鱼塘", name: "偷吃辣椒的大蜥蜴", rarity: "SR",
          weight: 26, pullResistance: 1.05, power: 280000, weightLabel: "9.8 万吨（微辣）",
          accent: "#38bdf8", hookOffsetY: -0.34, omenText: "塘底冒出蓝色原子吐息泡泡！",
          desc: "本来在塘底老实冬眠，结果偷吃了村头一颗朝天椒，辣得浑身冒蓝光，大爷一竿提溜上来喝凉水。",
          img: "assets/sprite14.webp"
        },
        {
          id: "pond_droplet", spot: "村口鱼塘", name: "外星强互作用力水滴", rarity: "SR",
          weight: 20, pullResistance: 1.12, power: 450000, weightLabel: "绝对光滑（挂满水草）",
          accent: "#22d3ee", hookOffsetY: -0.18, omenText: "水下闪过一道高维镜面反光！",
          desc: "三体舰队派来侦查吴家村的尖端探测器，刚钻进泥塘就被水草缠住，还被村口大鲤鱼咬了个牙印。",
          img: "assets/sprite15.webp"
        },
        {
          id: "pond_kun", spot: "村口鱼塘", name: "刚断奶的幼年鲲", rarity: "SSR",
          weight: 16, pullResistance: 1.24, power: 1680000, weightLabel: "3.2 光年（缩水版）",
          accent: "#c084fc", hookOffsetY: -0.26, omenText: "泥塘里居然飘出了星河祥云！",
          desc: "北冥有鱼，其名为鲲——但在吴家村泥塘里它只是刚断奶的鱼苗，平时靠吃大爷剩饭勉强维生。",
          img: "assets/sprite16.webp"
        },
        {
          id: "pond_carrier", spot: "村口鱼塘", name: "迷路的核动力航母", rarity: "UR",
          weight: 10, pullResistance: 1.38, power: 9999999, weightLabel: "10 万吨级（略微生锈）",
          accent: "#facc15", hookOffsetY: -0.35, omenText: "警报！整个鱼塘水位骤降 1 米！",
          desc: "谁也不知道一艘核动力航母是怎么开进 2 米深吴家村泥塘的，村口大妈看了一眼说：这废铁能卖不少钱。",
          img: "assets/sprite17.webp"
        }
      ];

      const YARD_LAYERS = [
        {
          id: "yard_50mm", spot: "老祖练武院", name: "第1层 · 50毫米钢板", rarity: "R",
          hp: 85, power: 80000, weightLabel: "正常人类热身厚度", accent: "#fb923c",
          vfxTag: "Lv.1 火星四溅",
          desc: "老祖热身用的普通钢板，本来文案写的是 50 毫米，但故事马上就要失控了。",
          img: "assets/sprite13.webp"
        },
        {
          id: "yard_50m", spot: "老祖练武院", name: "第2层 · 50米厚钢板", rarity: "SR",
          hp: 170, power: 500000, weightLabel: "小编手滑少打一个“毫”字", accent: "#f97316",
          vfxTag: "Lv.2 熔岩裂纹 + 炽焰枪芒",
          desc: "万物起源！因为营销号把 50 毫米写成 50 米，吴家老祖被迫开启宇宙级战力膨胀。",
          img: "assets/sprite13.webp"
        },
        {
          id: "yard_carrier", spot: "老祖练武院", name: "第3层 · 十万吨战列航母", rarity: "SR",
          hp: 270, power: 1800000, weightLabel: "复合装甲（一枪对穿）", accent: "#38bdf8",
          vfxTag: "Lv.3 苍穹雷弧 + 动漫速度线",
          desc: "老祖练回马枪收不住势，顺手把隔壁鱼塘捞上来的核动力航母也戳了个透心凉。",
          img: "assets/sprite17.webp"
        },
        {
          id: "yard_earth", spot: "老祖练武院", name: "第4层 · 蔚蓝地球地壳", rarity: "SSR",
          hp: 400, power: 6767789, weightLabel: "直径 12742 公里", accent: "#60a5fa",
          vfxTag: "Lv.4 地核裂变 + 双层法阵",
          desc: "67677891 岁老祖在水泥院坝扎了个马步，余波差点把地球戳成甜甜圈。",
          img: "assets/sprite18.webp"
        },
        {
          id: "yard_galaxy", spot: "老祖练武院", name: "第5层 · 螺旋银河系壁垒", rarity: "UR",
          hp: 560, power: 67677891, weightLabel: "横跨 10 万光年", accent: "#c084fc",
          vfxTag: "Lv.5 星海暗域 + 三段残影枪芒",
          desc: "一记回马枪扎穿银河系，老祖收枪擦了擦汗，淡定表示：我只是个普通村民罢了。",
          img: "assets/sprite19.webp"
        },
        {
          id: "yard_blackhole", spot: "老祖练武院", name: "第6层 · 黑洞视界奇点", rarity: "UR",
          hp: 760, power: 280000000, weightLabel: "连光都逃不掉（红缨枪除外）", accent: "#f59e0b",
          vfxTag: "Lv.6 引力漩涡 + 主机顿帧 + RGB色散",
          desc: "吸积盘刚把村口拖拉机吸进去半个轮子，就被老祖一枪把事件视界捅了个大窟窿。",
          img: "assets/sprite20.webp"
        },
        {
          id: "yard_tesseract", spot: "老祖练武院", name: "终极第7层 · 因果律维度晶核", rarity: "UR",
          hp: 1020, power: 999999999, weightLabel: "宇宙底层逻辑（已出现裂痕）", accent: "#38bdf8",
          vfxTag: "Lv.7 破碎虚空 + 万枪齐发 + 闪击帧",
          desc: "老祖终于使出三成力，一枪扎碎高维时空魔方，749 局宣布吴家村正式脱离三维管辖。",
          img: "assets/sprite21.webp"
        }
      ];

      const CANE_THIEVES = [
        {
          id: "cane_sonic", spot: "村头甘蔗地", name: "第1关 · 偷吃甘蔗的蓝刺猬", rarity: "R",
          hp: 130, power: 220000, weightLabel: "音速逃窜（被铁桶精准预判）", accent: "#38bdf8",
          vfxTag: "Lv.1 铁皮水桶暴扣",
          desc: "号称音速的蓝色刺猬刚啃了两口吴家村甘蔗，就被大爷随手抡出的镀锌铁桶砸进了泥沟。",
          img: "assets/sprite22.webp"
        },
        {
          id: "cane_ufo", spot: "村头甘蔗地", name: "第2关 · 泥点外星偷蔗飞碟", rarity: "SR",
          hp: 250, power: 1500000, weightLabel: "反重力牵引光束（已沾满泥点）", accent: "#4ade80",
          vfxTag: "Lv.2 炽焰飞桶 + 动漫速度线",
          desc: "半夜开飞碟来偷吴家村红皮甘蔗，结果被大爷的连环飞桶砸得牵引光束直冒黑烟。",
          img: "assets/sprite23.webp"
        },
        {
          id: "cane_mecha", spot: "村头甘蔗地", name: "第3关 · 泥腿子卡车机甲", rarity: "SSR",
          hp: 410, power: 8800000, weightLabel: "重型合金装甲（腿陷泥里了）", accent: "#f97316",
          vfxTag: "Lv.3 雷霆桶阵 + 双层法阵",
          desc: "堂堂星际重型卡车机甲抱着一捆甘蔗拔腿就跑，却被吴家村村口铁桶阵按在原地写检讨。",
          img: "assets/sprite24.webp"
        },
        {
          id: "cane_godzilla", spot: "村头甘蔗地", name: "终极第4关 · 拔甘蔗的哥斯拉", rarity: "UR",
          hp: 620, power: 68000000, weightLabel: "辣条吃腻换口味（被金桶镇压）", accent: "#facc15",
          vfxTag: "Lv.4 终极金桶暴雨 + 顿帧色散 + 闪击帧",
          desc: "刚从鱼塘爬出来想啃根甘蔗解辣，被大爷连砸 88 个传家宝铁桶，乖乖把甘蔗重新种了回去。",
          img: "assets/sprite14.webp"
        }
      ];

      const DOG_FEASTS = [
        {
          id: "dog_milk", spot: "大黄狗窝", name: "第1阶 · 铁盆剩饭拌野狗奶", rarity: "R",
          hp: 120, power: 180000, weightLabel: "吴家村祖传灵液（越喝越强）", accent: "#fde047",
          vfxTag: "Lv.1 金光干饭",
          desc: "看似普普通通的不锈钢盆剩饭，拌上半勺吴家村野狗奶后，连大黄的毛发都开始泛起金光。",
          img: "assets/sprite25.webp"
        },
        {
          id: "dog_kun", spot: "大黄狗窝", name: "第2阶 · 鱼塘现捞刺身幼年鲲", rarity: "SR",
          hp: 240, power: 1900000, weightLabel: "刚从村口鱼塘捞的下午茶", accent: "#38bdf8",
          vfxTag: "Lv.2 烈焰神犬 + 动漫速度线",
          desc: "别家修仙界抢破头的太古幼年鲲，在大黄嘴里只是嘎嘣脆的下午茶小鱼干。",
          img: "assets/sprite16.webp"
        },
        {
          id: "dog_sun", spot: "大黄狗窝", name: "第3阶 · 新鲜现摘太阳恒星", rarity: "SSR",
          hp: 400, power: 18000000, weightLabel: "表面温度 5500℃（大黄嫌有点凉）", accent: "#f97316",
          vfxTag: "Lv.3 日冕法阵 + 主机顿帧 + 太阳耀斑",
          desc: "大黄一口吞下整颗炽热恒星，打了个饱嗝喷出一道日冕，院里的红砖墙连漆都没掉。",
          img: "assets/sprite26.webp"
        },
        {
          id: "dog_blackhole", spot: "大黄狗窝", name: "终极第4阶 · 饭后甜点黑洞奇点", rarity: "UR",
          hp: 600, power: 120000000, weightLabel: "吞噬万物（除了大黄的胃）", accent: "#c084fc",
          vfxTag: "Lv.4 星海神犬 + RGB色散 + 破碎虚空 + 闪击帧",
          desc: "把黑洞当汤圆一口闷完后，大黄心满意足地趴回木头狗窝午睡，宇宙恢复了平静。",
          img: "assets/sprite20.webp"
        }
      ];

      const FEAST_DISHES = [
        {
          id: "feast_dragon", spot: "村口大席棚", name: "红烧东方青龙段", shortName: " 红烧青龙段", rarity: "SSR",
          power: 4500000, weightLabel: "八角桂皮慢炖三百年（自带祥云）", accent: "#34d399",
          desc: "村口大席必点硬菜！青龙肉质 Q 弹紧实，吃完打个嗝都能吐出一朵祥云。",
          img: "assets/sprite1.webp"
        },
        {
          id: "feast_unicorn", spot: "村口大席棚", name: "孜然爆炒独角兽", shortName: " 爆炒独角兽", rarity: "SSR",
          power: 5200000, weightLabel: "彩虹嫩肉配整根七彩螺角摆盘", accent: "#f472b6",
          desc: "西方魔法界找破头的圣兽，在吴家村流水席上撒把孜然辣椒面直接出锅。",
          img: "assets/sprite2.webp"
        },
        {
          id: "feast_droplet", spot: "村口大席棚", name: "清蒸外星水滴配蒜泥", shortName: " 清蒸水滴", rarity: "SR",
          power: 1800000, weightLabel: "强相互作用力外壳（浇热油才入味）", accent: "#38bdf8",
          desc: "刚从村口鱼塘捞出来就上锅清蒸，外星舰队指挥官看了连夜撤出太阳系。",
          img: "assets/sprite3.webp"
        },
        {
          id: "feast_blackhole", spot: "村口大席棚", name: "拔丝黑洞核桃仁", shortName: " 拔丝黑洞", rarity: "UR",
          power: 28000000, weightLabel: "现熬金糖拉丝（夹菜请快，防吸筷子）", accent: "#facc15",
          desc: "吴家村压轴甜品！裹上脆壳焦糖后连光都吸不住，但蘸凉白开嘎嘣脆。",
          img: "assets/sprite4.webp"
        },
        {
          id: "feast_stew", spot: "村口大席棚", name: "压轴 · 铁锅炖哥斯拉尾", shortName: " 铁锅炖哥斯拉", rarity: "UR",
          power: 68000000, weightLabel: "全桌敬酒暴走触发的终极硬菜", accent: "#ef4444",
          desc: "大席热火度拉满时由村长亲自端上桌，麻辣鲜香，连 749 局局长都抢着打包。",
          img: "assets/sprite27.webp"
        }
      ];

      const FEAST_GUESTS = [
        { name: " 749局调查员", quotes: ["这青龙肉真嫩，调查报告先放放！", "拔丝黑洞不粘牙，吴家村大厨牛！", "吃完这顿我就申请调来吴家村！"] },
        { name: " 西方屠龙勇者", quotes: ["救命！你们真把青龙和独角兽下锅了？！", "真香…老板再来一盘孜然独角兽！", "我苦练十年屠龙，不如大爷一铁锅！"] },
        { name: " 外星考察团长", quotes: ["你们拿我们的水滴清蒸配蒜泥？！", "地球太危险了…但这口真绝了！", "打包两份拔丝黑洞带回母星！"] },
        { name: " 67677891岁老祖", quotes: ["嗯，今天大席火候刚好，地道！", "给外地客人多夹两块青龙肉！", "再来一碗野狗奶顺顺气！"] }
      ];

      const ALL_DEX = [...POND_POOL, ...YARD_LAYERS, ...CANE_THIEVES, ...DOG_FEASTS, ...FEAST_DISHES];
      // Decode the current backdrop first. Sprites are loaded only when drawn.
      const imgCache = {}
      function preloadImg(src){
        if(imgCache[src])return imgCache[src]
        const im=new Image()
        imgCache[src]=im
        im.onload=()=>app?.invalidate()
        im.onerror=()=>{console.warn('[素材] 加载失败',src);app?.invalidate()}
        im.src=src
        return im
      }
      const pondBgImg=POND_BG_SRC,yardBgImg=YARD_BG_SRC,caneBgImg=CANE_BG_SRC,dogBgImg=DOG_BG_SRC,feastBgImg=FEAST_BG_SRC
      let mode = 'MAP';
      // state: 'INTRO' | 'IDLE' | 'CASTING' | 'WAITING' | 'BITING' | 'FIGHTING' | 'LANDING' | 'REVEAL' | 'YARD_PLAY' | 'YARD_SHATTER' | 'GAMEOVER'
      let state = 'INTRO';

      let timeLeft = 40.0;
      let lastWholeSec = 40;
      let score = 0;
      let sessionRecords = [];

      // Pond state
      let currentCatch = null;
      let castT = 0, waitTimer = 0, biteWindow = 0;
      let pullProgress = 0, tapCombo = 0, tapHeat = 0;
      let fishSwimX = 0.52, fishSwimY = 0.55, fishTargetX = 0.55, fishPhaseTimer = 0;
      let bobber = { x: 0.52, y: 0.55, visible: false };
      let rodBendSmooth = 0.1;
      let landTimer = 0;
      const LAND_DURATION = 1.1;


      // Yard state
      let yardLayerIdx = 0;
      let yardHp = 90;
      let yardMaxHp = 90;
      let yardThrust = 0;       // 0..1 spear lunge animation
      let yardTargetRecoil = 0; // target hit knockback
      let yardShatterTimer = 0;
      let unitBoostActive = 0;  // 3s x5 damage mode!
      let unitBoostShow = 0;    // 2.6s button window
      let unitBoostCooldown = 4.5;
      let hitstopTimer = 0;     // Console-grade hitstop freeze (Lv.6+)
      let chromaFlash = 0;      // RGB chromatic split flash (Lv.6+)
      let impactFrameTimer = 0; // Anime black-and-gold impact frame (Lv.7+ shatter)
      let stageBannerTimer = 0;
      let slashArcs = [];       // Dynamic energy slash arcs & lightning bolts
      // 3-Lane Sugarcane Sniping State
      let flyingBuckets = [];
      let caneEnemies = [];
      let caneKnocked = [];
      let caneSpawnTimer = 0;
      let caneCombo = 0;
      let caneFever = 0;        // 0..100, when full -> 4s Triple-Lane Golden Bucket Storm!
      let caneFeverActive = 0;
      let caneWaveCount = 0;

      // Yellow Dog Catch & Dodge State
      let dogX = 0.50;
      let dogTargetX = 0.50;
      let dogMoveDir = 0;
      let dogChomp = 0;
      let dogDizzy = 0;
      let dogLevel = 1;         // 1..4 evolution aura & size
      let dogFeastMeter = 0;    // 0..100 -> triggers 4s Magnet Black-Hole Mouth!
      let dogMagnetActive = 0;
      let dogFalls = [];
      let dogSpawnTimer = 0;
      let dogCombo = 0;
      let dogCaughtCount = 0;

      // Village Banquet Feast State
      let feastGuest = null;
      let feastOrder = [];      // array of { dishIdx, served }
      let feastTableDishes = []; // dishes currently flying onto / steaming on table
      let feastCombo = 0;
      let feastFever = 0;       // 0..100 -> 4s 铁锅炖哥斯拉尾 Full Banquet Fever!
      let feastFeverActive = 0;
      let feastServedGuests = 0;
      let feastChompTimer = 0;
      let cosmicStars = Array.from({ length: 42 }, () => ({
        ang: Math.random() * Math.PI * 2,
        dist: 0.15 + Math.random() * 0.85,
        spd: 0.35 + Math.random() * 0.9,
        sz: 1.2 + Math.random() * 2.4
      }));

      // Shared VFX
      let cw = 360, ch = 640, dpr = 1, globalTime = 0;
      let shakeIntensity = 0, flashAlpha = 0, toastTimer = 0;
      let ripples = [], particles = [], floatTexts = [];
      function formatPower(n) {
        if (n >= 100000000) return (n / 100000000).toFixed(2) + ' 亿';
        if (n >= 10000) return (n / 10000).toFixed(1) + ' 万';
        return String(Math.floor(n));
      }
      function spawnRipple(nx, ny, color, maxR) {
        ripples.push({ x: nx * cw, y: ny * ch, r: 5, maxR: maxR || 60, alpha: 0.9, color: color || '#ffffff' });
      }
      function spawnParticles(nx, ny, count, color, power, grav) {
        const spdM = power || 1;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (70 + Math.random() * 190) * spdM;
          particles.push({
            x: nx * cw, y: ny * ch,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - (grav ? 60 : 0),
            size: 2.2 + Math.random() * 4, alpha: 1,
            color: color || '#fde047', grav: grav !== undefined ? grav : 380
          });
        }
      }
      function spawnFloatText(nx, ny, text, color) {
        floatTexts.push({ x: nx * cw, y: ny * ch, text, color: color || '#fde047', alpha: 1, vy: -58 });
      }

      // --- Shared 4-Stage Evolving Tap Button VFX ---
      function getTapStage() {
        if (mode === 'YARD' || mode === 'CANE' || mode === 'DOG') {
          if (unitBoostActive > 0) return 4;
          const pct = (1 - yardHp / Math.max(1, yardMaxHp)) * 100;
          if (pct >= 82 || tapCombo >= 26) return 4;
          if (pct >= 55 || tapCombo >= 15) return 3;
          if (pct >= 25 || tapCombo >= 7) return 2;
          return 1;
        }
        if (pullProgress >= 85) return 4;
        if (pullProgress >= 60) return 3;
        if (pullProgress >= 30) return 2;
        return 1;
      }

      function startSpotRun() {





        score = 0;
        sessionRecords = [];
        tapCombo = 0;
        tapHeat = 0;
        ripples = []; particles = []; floatTexts = [];







        if (mode === 'POND') {
          timeLeft = 40.0; lastWholeSec = 40;
          state = 'IDLE';
          bobber.visible = false;


          startPondCast();
        } else if (mode === 'YARD') {
          timeLeft = 35.0; lastWholeSec = 35;
          yardLayerIdx = 0;
          unitBoostActive = 0;
          unitBoostShow = 0;
          unitBoostCooldown = 4.0;
          ui.btnUnitBoost = ' 小编笔误：毫米→米（点我 ×5倍伤害！）';
          loadYardLayer(0);
          state = 'YARD_PLAY';


          updateYardBars();

        } else if (mode === 'CANE') {
          timeLeft = 35.0; lastWholeSec = 35;
          flyingBuckets = []; caneEnemies = []; caneKnocked = [];
          caneSpawnTimer = 0.25; caneCombo = 0; caneFever = 0; caneFeverActive = 0; caneWaveCount = 0;
          state = 'CANE_PLAY';

          ui.bottomSub = '看准左/中/右跑道甩铁桶（支持直接点跑道或 A/S/D 键）';

          updateCaneHud();
        } else if (mode === 'DOG') {
          timeLeft = 35.0; lastWholeSec = 35;
          dogX = 0.50; dogTargetX = 0.50; dogMoveDir = 0;
          dogChomp = 0; dogDizzy = 0; dogLevel = 1;
          dogFeastMeter = 0; dogMagnetActive = 0;
          dogFalls = []; dogSpawnTimer = 0.2; dogCombo = 0; dogCaughtCount = 0;
          state = 'DOG_PLAY';

          ui.bottomSub = '左右滑动画面或按左右键接宇宙硬菜，躲开红框 749 局体检单！';

          updateDogHud();
        } else {
          timeLeft = 35.0; lastWholeSec = 35;
          feastTableDishes = []; feastCombo = 0; feastFever = 0; feastFeverActive = 0;
          feastServedGuests = 0; feastChompTimer = 0;
          state = 'FEAST_PLAY';

          ui.bottomSub = '看清客人点单，点下方对应奇葩硬菜端上桌（支持键盘 1/2/3/4）';
          nextFeastGuest();

          updateFeastHud();
        }
      }

      // =========================================================
      // POND LOGIC
      // =========================================================
      function pickPondCatch() {
        const weighted = POND_POOL.map(item => ({
          item, w: unlockedIds.has(item.id) ? item.weight : item.weight * 1.5
        }));
        const total = weighted.reduce((a, b) => a + b.w, 0);
        let r = Math.random() * total;
        for (const x of weighted) { r -= x.w; if (r <= 0) return x.item; }
        return POND_POOL[0];
      }

      function startPondCast() {
        state = 'CASTING'; castT = 0; bobber.visible = false;
        currentCatch = pickPondCatch();
        fishSwimX = 0.34 + Math.random() * 0.34;
        fishSwimY = 0.52 + Math.random() * 0.10;
        fishTargetX = fishSwimX;
        sfxCast();
      }

      function updatePondBars() {
        const p = Math.max(0, Math.min(100, pullProgress));
        ui.barPct = Math.round(p) + '%';
        meter = p + '%';
        const st = getTapStage();
        if (st === 1) {
          
          ui.statePill = ' 狂点拉扯！正在把大货拽过来！';
          
          ui.barLabel = ' 破水进度 · 一阶发力';
        } else if (st === 2) {
          
          ui.statePill = ' 露头了！继续狂点别停！';
          
          ui.barLabel = ' 破水进度 · 二阶烈焰';
        } else if (st === 3) {
          
          ui.statePill = ' 雷霆爆拉！塘底快被掀翻了！';
          
          ui.barLabel = ' 破水进度 · 三阶雷霆';
        } else {
          
          ui.statePill = ' 老祖附体！最后两下拽飞它！';
          
          ui.barLabel = ' 破水进度 · 终阶破水';
        }


      }

      function handlePondTap(cx, cy) {
        if (state === 'IDLE') { startPondCast(); return; }
        if (state === 'WAITING') { showToast('别急！浮漂还没沉呢'); return; }
        if (state === 'BITING') {
          state = 'FIGHTING';
          pullProgress = 18; tapCombo = 0; tapHeat = 30;

        }
        if (state === 'FIGHTING') {
          tapCombo += 1;
          tapHeat = Math.min(100, tapHeat + 26);
          const st = getTapStage();
          const gain = (11.5 / currentCatch.pullResistance) + (st >= 3 ? 1.8 : 0);
          pullProgress = Math.min(100, pullProgress + gain);
          shakeIntensity = Math.max(shakeIntensity, 2.5 + st * 1.4);

          sfxTap(pullProgress);
          spawnButtonRipple(cx, cy, st);
          spawnParticles(fishSwimX, fishSwimY, 4 + st * 2, st >= 3 ? '#fde047' : currentCatch.accent, 0.75 + st * 0.12, 420);
          spawnRipple(fishSwimX, fishSwimY, st >= 3 ? '#fde047' : currentCatch.accent, 68 + st * 12);
          const popWords = ['+拉！', '使劲！', '暴拉！', '破水！！'];
          spawnFloatText(fishSwimX + (Math.random() - 0.5) * 0.18, fishSwimY - 0.05, popWords[st - 1], st >= 3 ? '#fde047' : '#ffffff');

          updatePondBars();
          if (pullProgress >= 100) {
            state = 'LANDING'; landTimer = 0; shakeIntensity = 13; flashAlpha = 0.65;

            sfxBreakthrough(currentCatch.rarity);
            spawnRipple(fishSwimX, fishSwimY, '#ffffff', 115);
            spawnRipple(fishSwimX, fishSwimY, currentCatch.accent, 145);
            spawnParticles(fishSwimX, fishSwimY, 44, '#e0f2fe', 1.4, 420);
            spawnFloatText(fishSwimX, fishSwimY - 0.08, '哗啦！！出水了！！', '#fde047');

          }
        } else if (state === 'REVEAL') {
          dismissPondReveal();
        }
      }

      function enterPondReveal() {
        state = 'REVEAL';
        const item = currentCatch;
        const isNew = !unlockedIds.has(item.id);
        unlockedIds.add(item.id); saveDex();
        score += item.power;
        sessionRecords.push(item);

        ui.catchRarityBadge = item.rarity;
        
        ui.catchName = item.name;
        ui.catchMeta = item.weightLabel + ' ｜ 战力 +' + formatPower(item.power);
        ui.catchDesc = item.desc;



        cancelPress();hits=[];
      }

      function dismissPondReveal() {
        if (state !== 'REVEAL') return;


        bobber.visible = false;
        if (timeLeft <= 0) finishRun();
        else { state = 'IDLE'; startPondCast(); }
      }

      // =========================================================
      // YARD LOGIC (老祖练武院：一枪扎穿 50米钢板 -> 银河系)
      // =========================================================
      function getActiveStageList() {
        if (mode === 'CANE') return CANE_THIEVES;
        if (mode === 'DOG') return DOG_FEASTS;
        return YARD_LAYERS;
      }

      function getCurrentYardLayer() {
        const list = getActiveStageList();
        return list[Math.min(yardLayerIdx, list.length - 1)];
      }

      function showStageVfxBanner(text) {
        ui.stageVfxBanner = ' 特效觉醒 · ' + text;

        stageBannerTimer = 2.4;
      }

      function loadYardLayer(idx) {
        yardLayerIdx = idx;
        const layer = getCurrentYardLayer();
        yardMaxHp = layer.hp;
        yardHp = layer.hp;
        yardTargetRecoil = 0;
        if (idx >= 1) showStageVfxBanner(layer.vfxTag);
      }

      function updateYardBars() {
        const layer = getCurrentYardLayer();
        const hpPct = Math.max(0, Math.min(100, (yardHp / yardMaxHp) * 100));
        ui.barPct = Math.ceil(yardHp) + ' / ' + yardMaxHp;
        meter = hpPct + '%';
        const icon = mode === 'CANE' ? ' ' : (mode === 'DOG' ? ' ' : ' ');
        ui.barLabel = icon + layer.name;

        if (unitBoostActive > 0) {
          
          const boostLabel = mode === 'CANE' ? ' 不锈钢盆桶雨 ×5' : (mode === 'DOG' ? ' 野狗奶暴食 ×5' : ' 单位已篡改 ×5');
          ui.statePill = boostLabel + '（剩余 ' + unitBoostActive.toFixed(1) + 's）';
          
        } else {
          
          const prefix = mode === 'CANE' ? ' 狂甩铁桶拦截：' : (mode === 'DOG' ? ' 狂点投喂硬菜：' : ' 狂点红缨长枪扎穿：');
          ui.statePill = prefix + layer.weightLabel;
          
        }


      }

      function handleYardTap(cx, cy) {
        if (state !== 'YARD_PLAY') return;
        const layer = getCurrentYardLayer();
        tapCombo += 1;
        tapHeat = Math.min(100, tapHeat + 24);
        yardThrust = 1.0;
        yardTargetRecoil = 1.0;

        const list = getActiveStageList();
        const lv = yardLayerIdx + 1;
        // Map 4-stage spots (CANE / DOG) onto the full 7-tier console VFX scale so Lv.4 hits max spectacle!
        const vfxLv = (mode === 'YARD') ? lv : [1, 3, 6, 7][Math.min(3, yardLayerIdx)];
        const st = getTapStage();
        const boosted = unitBoostActive > 0;
        if(boosted){hitstopTimer=.062;impact=.18;app.vibrate?.()}
        const dmg = (15 + st * 2.5 + lv * 2.0) * (boosted ? 5 : 1);
        yardHp = Math.max(0, yardHp - dmg);
        score += dmg * 1200 * lv;
        shakeIntensity = Math.max(shakeIntensity, boosted ? (10 + vfxLv * 0.8) : (3 + st * 1.3 + vfxLv * 0.65));

        if (mode === 'CANE') {
          const bCount = boosted ? 3 : (vfxLv >= 6 ? 2 : 1);
          for (let b = 0; b < bCount; b++) {
            flyingBuckets.push({
              t: 0,
              dur: 0.22 + b * 0.04,
              sx: 0.18 + Math.random() * 0.64,
              sy: 0.86,
              tx: 0.52 + (Math.random() - 0.5) * 0.14,
              ty: 0.44 + (Math.random() - 0.5) * 0.08,
              rot: (Math.random() - 0.5) * 6,
              gold: boosted || vfxLv >= 7
            });
          }
        } else if (mode === 'DOG') {
          dogChomp = 1.0;
        }

        sfxSpearHit(boosted, vfxLv);
        spawnButtonRipple(cx, cy, st);

        const hitX = mode === 'DOG' ? 0.50 : 0.54;
        const hitY = mode === 'DOG' ? 0.48 : 0.44;
        const pCount = (boosted ? 20 : (6 + st * 2)) + vfxLv * 2;
        const pColor = vfxLv >= 7 ? ['#fde047', '#38bdf8', '#f472b6', '#c084fc'][tapCombo % 4] : (boosted ? '#fde047' : layer.accent);
        spawnParticles(hitX, hitY, pCount, pColor, (boosted ? 1.45 : 0.92) + vfxLv * 0.08, vfxLv >= 5 ? 40 : 180);
        spawnRipple(hitX, hitY, pColor, (boosted ? 125 : 78) + vfxLv * 10);

        if (vfxLv >= 3) {
          slashArcs.push({
            ang: -0.9 + Math.random() * 1.8,
            life: 0.24,
            maxLife: 0.24,
            color: pColor,
            radius: 75 + vfxLv * 14,
            kind: vfxLv >= 5 ? 'slash' : 'bolt'
          });
        }
        if (vfxLv >= 6 && (boosted || tapCombo % 3 === 0)) {
          chromaFlash = Math.min(1, chromaFlash + 0.65);
          hitstopTimer = 0.032;
        }

        const popVerb = mode === 'CANE' ? (boosted ? '暴扣!!' : '哐当!') : (mode === 'DOG' ? (boosted ? '狂炫!!' : '啊呜!') : '');
        const dmgText = boosted ? ('' + popVerb + '+' + formatPower(dmg * 10000)) : (popVerb + '+' + formatPower(dmg * 1200));
        spawnFloatText(0.50 + (Math.random() - 0.5) * 0.24, 0.36 + (Math.random() - 0.5) * 0.10, dmgText, boosted ? '#fde047' : '#ffffff');

        updateYardBars();

        if (yardHp <= 0) {
          state = 'YARD_SHATTER';
          yardShatterTimer = 0.72;
          shakeIntensity = 15 + vfxLv * 1.6;
          flashAlpha = 0.78;
          if (vfxLv >= 6) chromaFlash = 1.0;
          if (vfxLv >= 7) impactFrameTimer = 0.18;
          sfxBreakthrough(layer.rarity);

          const baseItem = list[Math.min(yardLayerIdx, list.length - 1)];
          const isNew = !unlockedIds.has(baseItem.id);
          unlockedIds.add(baseItem.id); saveDex();
          score += layer.power;
          sessionRecords.push({ ...layer, id: baseItem.id });

          spawnParticles(hitX, hitY, 52, layer.accent, 1.6, 220);
          spawnParticles(hitX, hitY, 28, '#fde047', 1.4, 160);
          const clearMsg = mode === 'CANE'
            ? (isNew ? ' 砸趴！解锁新图鉴！' : ' 一桶砸趴！！')
            : (mode === 'DOG'
              ? (isNew ? ' 吞完了！解锁新图鉴！' : ' 大黄一口吞完！！')
              : (isNew ? ' 扎穿！解锁新图鉴！' : ' 一枪扎穿！！'));
          spawnFloatText(0.5, 0.32, clearMsg, '#fde047');

        }
      }


      // =========================================================
      // CANE LOGIC (村头甘蔗地：三线狙击甩铁桶)
      // =========================================================
      const LANE_X = [0.21, 0.50, 0.79];

      function updateCaneHud() {
        const pct = caneFeverActive > 0 ? (caneFeverActive / 4.0) * 100 : Math.min(100, caneFever);
        meter = Math.max(0, Math.min(100, pct)) + '%';
        ui.barPct = caneFeverActive > 0 ? (caneFeverActive.toFixed(1) + 's') : (Math.round(pct) + '%');
        if (caneFeverActive > 0) {
          ui.barLabel = ' 黄金三道桶雨暴走中！';
          
          ui.statePill = ' 随便点任意道 = 三道同时砸金桶！！';
          
        } else {
          ui.barLabel = ' 铁桶连击怒气（满格触发三道金桶）';
          
          ui.statePill = ' 盯紧三道！哪个跑道来贼就砸哪个！';
          
        }


      }

      function spawnCaneEnemy() {
        caneWaveCount += 1;
        const lane = Math.floor(Math.random() * 3);
        // Progressively unlock rarer thieves as wave count rises!
        let idx = 0;
        const r = Math.random();
        if (caneWaveCount >= 10 && r < 0.22) idx = 3;      // Godzilla UR
        else if (caneWaveCount >= 6 && r < 0.45) idx = 2;  // Mecha SSR
        else if (caneWaveCount >= 3 && r < 0.72) idx = 1;  // UFO SR
        else idx = 0;                                       // Blue Hedgehog R

        const tpl = CANE_THIEVES[idx];
        const maxHp = idx >= 2 ? 2 : 1; // Mecha & Godzilla take 2 quick bucket bonks!
        caneEnemies.push({
          tpl,
          lane,
          y: 0.25, // spawns at top of dirt road perspective
          spd: 0.16 + idx * 0.012 + Math.min(0.10, caneWaveCount * 0.004),
          hp: maxHp,
          maxHp,
          hitFlash: 0,
          wobble: Math.random() * 6
        });
      }

      function throwBucketLane(laneIdx) {
        if (state !== 'CANE_PLAY') return;
        const lanes = caneFeverActive > 0 ? [0, 1, 2] : [laneIdx];
        let anyHit = false;

        lanes.forEach(ln => {
          // Find closest enemy in this lane
          let target = null;
          let bestY = -1;
          for (let i = 0; i < caneEnemies.length; i++) {
            const e = caneEnemies[i];
            if (e.lane === ln && e.y > bestY) { bestY = e.y; target = e; }
          }
          const destY = target ? Math.min(0.74, target.y + 0.03) : 0.34;
          flyingBuckets.push({
            t: 0, dur: 0.18,
            sx: LANE_X[ln], sy: 0.86,
            tx: LANE_X[ln], ty: destY,
            rot: (Math.random() - 0.5) * 4,
            gold: caneFeverActive > 0
          });

          if (target) {
            anyHit = true;
            target.hp -= (caneFeverActive > 0 ? 2 : 1);
            target.hitFlash = 0.22;
            const ex = LANE_X[ln];
            const ey = target.y;

            if (target.hp <= 0) {
              // Knocked out! Ragdoll spin-fly away!
              const idx = caneEnemies.indexOf(target);
              if (idx !== -1) caneEnemies.splice(idx, 1);
              caneKnocked.push({
                img: target.tpl.img,
                x: ex * cw, y: ey * ch,
                vx: (ln === 0 ? -1 : (ln === 2 ? 1 : (Math.random() < 0.5 ? -1 : 1))) * (220 + Math.random() * 140),
                vy: -260 - Math.random() * 110,
                rot: 0, vrot: (Math.random() < 0.5 ? -1 : 1) * 12,
                size: 110 + (ey - 0.25) * 140, alpha: 1
              });

              caneCombo += 1;
              if (caneFeverActive <= 0) {
                caneFever = Math.min(100, caneFever + 18);
                if (caneFever >= 100) {
                  caneFever = 0;
                  caneFeverActive = 4.0;
                  sfxBoost();
                  flashAlpha = 0.5;
                  showStageVfxBanner('黄金三道桶雨暴走！（4秒全道齐飞）');
                }
              }

              const isNew = !unlockedIds.has(target.tpl.id);
              unlockedIds.add(target.tpl.id); saveDex();
              const pts = target.tpl.power * (caneFeverActive > 0 ? 2 : 1);
              score += pts;
              sessionRecords.push(target.tpl);

              shakeIntensity = Math.max(shakeIntensity, target.tpl.rarity === 'UR' ? 14 : 8);
              if (target.tpl.rarity === 'UR' || caneFeverActive > 0) chromaFlash = 0.7;
              sfxBreakthrough(target.tpl.rarity);
              spawnParticles(ex, ey, 26, target.tpl.accent, 1.3, 300);
              spawnRipple(ex, ey, caneFeverActive > 0 ? '#fde047' : target.tpl.accent, 95);
              spawnFloatText(ex, ey - 0.05, isNew ? ' 砸趴！新图鉴!' : (' 哐当! +' + formatPower(pts)), '#fde047');
            } else {
              // Armor cracked, 1 more bonk!
              shakeIntensity = Math.max(shakeIntensity, 6);
              sfxSpearHit(false, 4);
              spawnParticles(ex, ey, 14, '#fde047', 1.0, 220);
              spawnFloatText(ex, ey - 0.05, ' 破甲！再砸一桶！', '#fb923c');
            }
          }
        });

        if (!anyHit) {
          caneCombo = 0;
          sfxCast();
          spawnFloatText(LANE_X[laneIdx], 0.40, '砸空了！', '#cbd5e1');
        }

        updateCaneHud();
      }

      // =========================================================
      // DOG LOGIC (大黄狗窝：左右走位接宇宙硬菜 + 躲避体检单)
      // =========================================================
      function updateDogHud() {
        const pct = dogMagnetActive > 0 ? (dogMagnetActive / 4.0) * 100 : Math.min(100, dogFeastMeter);
        meter = Math.max(0, Math.min(100, pct)) + '%';
        ui.barPct = dogMagnetActive > 0 ? (dogMagnetActive.toFixed(1) + 's') : (Math.round(pct) + '%');
        const lvNames = ['', 'Lv.1 村口土狗', 'Lv.2 金光烈焰犬', 'Lv.3 吞日神犬', 'Lv.4 星海宇宙神犬'];
        if (dogMagnetActive > 0) {
          ui.barLabel = ' 黑洞磁铁嘴开启！全场硬菜自动吸入口！';
          
          ui.statePill = ' ' + lvNames[dogLevel] + ' · 全屏吞噬模式！';
          
        } else {
          ui.barLabel = ' ' + lvNames[dogLevel] + ' · 黑洞磁铁能量';
          
          ui.statePill = dogDizzy > 0 ? ' 哎呀接到 749 局体检单了！' : ' 左右移动接硬菜 · 躲开红框体检单！';
          
        }


      }

      function spawnDogFall() {
        const isHazard = Math.random() < 0.24 && dogMagnetActive <= 0;
        if (isHazard) {
          dogFalls.push({
            hazard: true,
            x: 0.14 + Math.random() * 0.72,
            y: 0.18,
            vy: 0.28 + Math.random() * 0.12,
            rot: (Math.random() - 0.5) * 0.4
          });
          return;
        }
        const r = Math.random();
        let idx = 0;
        if (dogLevel >= 3 && r < 0.22) idx = 3;      // Black Hole UR
        else if (dogLevel >= 2 && r < 0.48) idx = 2; // Sun Star SSR
        else if (r < 0.72) idx = 1;                  // Baby Kun SR
        else idx = 0;                                // Wild Dog Milk R

        dogFalls.push({
          hazard: false,
          tpl: DOG_FEASTS[idx],
          x: 0.14 + Math.random() * 0.72,
          y: 0.18,
          vy: 0.24 + idx * 0.03 + Math.random() * 0.08,
          rot: 0
        });
      }


      // =========================================================
      // FEAST LOGIC (村口大席棚：接客请吃饭 · 奇葩流水席)
      // =========================================================

      function nextFeastGuest() {
        feastGuest = FEAST_GUESTS[feastServedGuests % FEAST_GUESTS.length];
        const count = feastServedGuests >= 2 ? 2 : 1;
        feastOrder = [];
        for (let i = 0; i < count; i++) {
          feastOrder.push({ dishIdx: Math.floor(Math.random() * 4), served: false });
        }

      }

      function updateFeastHud() {
        const pct = feastFeverActive > 0 ? (feastFeverActive / 4.0) * 100 : Math.min(100, feastFever);
        meter = Math.max(0, Math.min(100, pct)) + '%';
        ui.barPct = feastFeverActive > 0 ? (feastFeverActive.toFixed(1) + 's') : (Math.round(pct) + '%');
        if (feastFeverActive > 0) {
          ui.barLabel = ' 铁锅炖哥斯拉尾压轴！点任意菜双倍得分！';
          
          ui.statePill = ' 全村敬酒暴走！随便狂上奇葩硬菜！！';
          
        } else {
          ui.barLabel = ' 大席热火度（满格上压轴铁锅炖哥斯拉尾）';
          
          ui.statePill = ' 看清客人要吃啥，现做现端别上错！';
          
        }


      }

      function serveFeastDish(dishIdx) {
        if (state !== 'FEAST_PLAY') return;
        const dish = FEAST_DISHES[dishIdx];
        let matched = null;
        if (feastFeverActive > 0) {
          // During Fever, any dish instantly satisfies the next unserved slot!
          matched = feastOrder.find(o => !o.served) || { dishIdx, served: false };
        } else {
          matched = feastOrder.find(o => !o.served && o.dishIdx === dishIdx);
        }

        if (!matched) {
          feastCombo = 0;
          shakeIntensity = 7;
          sfxCast();
          spawnFloatText(0.50, 0.56, '老板上错了！重端！', '#f87171');
          updateFeastHud();
          return;
        }

        matched.served = true;

        // Fly steaming plate onto the red round banquet table!
        const slotX = feastTableDishes.length % 2 === 0 ? 0.36 : 0.64;
        const slotY = 0.63 + (Math.random() - 0.5) * 0.04;
        feastTableDishes.push({ img: dish.img, x: slotX, y: slotY, t: 0, accent: dish.accent, life: 1.5 });
        if (feastTableDishes.length > 5) feastTableDishes.shift();

        const isNew = !unlockedIds.has(dish.id);
        unlockedIds.add(dish.id); saveDex();
        const pts = dish.power * (feastFeverActive > 0 ? 2 : 1);
        score += pts;
        sessionRecords.push(dish);
        feastCombo += 1;
        shakeIntensity = Math.max(shakeIntensity, 6);
        sfxSpearHit(feastFeverActive > 0, 5);
        spawnParticles(slotX, slotY, 20, dish.accent, 1.1, 160);
        spawnRipple(slotX, slotY, dish.accent, 85);
        spawnFloatText(slotX, slotY - 0.07, isNew ? (' 上菜！新图鉴!') : (' 端上桌! +' + formatPower(pts)), '#fde047');

        // Check if entire guest order is complete -> hilarious eating reaction!
        if (feastOrder.every(o => o.served)) {
          feastServedGuests += 1;
          feastChompTimer = 0.55;
          if(feastCombo>=2){shakeIntensity=10;spawnRipple(.5,.55,'#ffed80',100)}
          const quote = feastGuest.quotes[Math.floor(Math.random() * feastGuest.quotes.length)];
          spawnFloatText(0.50, 0.49, feastCombo>=2?'再来一盘！':' '+quote, '#ffffff');
          sfxBreakthrough('SSR');

          if (feastFeverActive <= 0) {
            feastFever = Math.min(100, feastFever + 34);
            if (feastFever >= 100) {
              feastFever = 0;
              feastFeverActive = 4.0;
              flashAlpha = 0.55;
              sfxBoost();
              // Unlock & slam the 5th UR Dish (铁锅炖哥斯拉尾) right into center of table!
              const stew = FEAST_DISHES[4];
              unlockedIds.add(stew.id); saveDex();
              score += stew.power;
              sessionRecords.push(stew);
              feastTableDishes.push({ img: stew.img, x: 0.50, y: 0.61, t: 0, accent: '#ef4444', life: 4.0, giant: true });
              showStageVfxBanner(' 压轴大菜「铁锅炖哥斯拉尾」上桌！双倍狂炫！');
            }
          }
          nextFeastGuest();
        }

        updateFeastHud();
      }

      // --- Shared Finish Run ---
      function finishRun() {
        state = 'GAMEOVER';
        cancelPress();hits=[];






        bobber.visible = false;

        if (sessionRecords.length > 0) { clearedSpots.add(mode); saveDex(); }
        const list = getActiveStageList();
        const titleMap = {
          POND: '吴家村鱼塘考察报告',
          YARD: '老祖练武院破防报告',
          CANE: '村头甘蔗地缉拿报告',
          DOG:  '大黄狗窝投喂报告',
          FEAST: '吴家村大席棚接客报告'
        };
        const countLabelMap = { POND: '本局钓获', YARD: '扎穿层数', CANE: '砸趴偷贼', DOG: '投喂硬菜', FEAST: '端上硬菜' };
        ui.resTitle = titleMap[mode] || '吴家村考察报告';
        ui.resCountLabel = countLabelMap[mode] || '本局成果';
        if (mode === 'POND') ui.resCount = sessionRecords.length + ' 件';
        else if (mode === 'YARD') ui.resCount = sessionRecords.length >= YARD_LAYERS.length ? '全 7 层通关!' : (sessionRecords.length + ' 层');
        else if (mode === 'CANE') ui.resCount = sessionRecords.length + ' 个偷蔗贼';
        else if (mode === 'DOG') ui.resCount = sessionRecords.length + ' 道宇宙硬菜';
        else ui.resCount = feastServedGuests + ' 桌 / ' + sessionRecords.length + ' 道硬菜';
        ui.resScore = formatPower(score);
        ui.resDex = unlockedIds.size + '/' + ALL_DEX.length;

        let rank = '村口路过游客';
        let comment = '还没发挥出吴家村普通村民的一成实力，再来一把试试！';
        if (score >= 50000000) {
          rank = '吴家村 67677891 岁老祖亲传';
          comment = '你刚才随手一击已经把多元宇宙戳穿了，749 局正在连夜修改档案。';
        } else if (score >= 5000000) {
          rank = '749 局一级心理创伤';
          comment = '你颤抖着合上了考察本，决定申请永久调离吴家村片区。';
        } else if (score >= 400000) {
          rank = '吴家村普通村民（实习）';
          comment = '已经能面不改色地扎穿 50 米钢板、把大蜥蜴按回泥塘了。';
        }
        ui.resRank = rank;
        ui.resComment = comment;
}
      let backdrop,source
      function drawCoverBg(src){
        const im=preloadImg(src)
        if(im.width>0&&im.height>0)backgroundPainted=true
        if(!app.createLayerCache||!im.width){drawBackground(ctx,im);return}
        if(!backdrop)backdrop=app.createLayerCache()
        if(backdrop.resize(cw,ch,app.dpr)||source!==im){
          source=im
          const g=backdrop.ctx
          g.setTransform(backdrop.scaleX,0,0,backdrop.scaleY,0,0)
          drawBackground(g,im)
        }
        ctx.drawImage(backdrop.canvas,0,0,cw,ch)
      }
      function drawBackground(ctx,im) {
        if (im && im.width > 0) {
          const ir = im.width / im.height, cr = cw / ch;
          let dw, dh, dx, dy;
          if (cr > ir) { dw = cw; dh = cw / ir; dx = 0; dy = (ch - dh) * 0.5; }
          else { dh = ch; dw = ch * ir; dx = (cw - dw) * 0.5; dy = 0; }
          ctx.drawImage(im, dx, dy, dw, dh);
        } else {
          ctx.fillStyle='#537e93';ctx.fillRect(0,0,cw,ch)
          ctx.fillStyle='#194b48';ctx.fillRect(0,ch*.42,cw,ch*.58)
          ctx.fillStyle='#43736a'
          for(let j=0;j<16;j++)ctx.fillRect((j*67)%cw,ch*(.45+j*.031),43+j*2,2)
        }
        const vig = ctx.createLinearGradient(0, 0, 0, ch);
        vig.addColorStop(0, 'rgba(0,0,0,0.48)');
        vig.addColorStop(0.24, 'rgba(0,0,0,0.06)');
        vig.addColorStop(0.75, 'rgba(0,0,0,0.12)');
        vig.addColorStop(1, 'rgba(0,0,0,0.68)');
        ctx.fillStyle = vig; ctx.fillRect(0, 0, cw, ch);
      }

      function drawSprite(src, cx, cy, size, rot, glowColor) {
        const im = preloadImg(src);
        if (!im || im.width === 0) return;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot || 0);
        
        ctx.drawImage(im, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }

      function renderPond(dt) {
        drawCoverBg(pondBgImg);

        // Water ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 56 * dt; rp.alpha -= 1.0 * dt;
          if (rp.alpha <= 0 || rp.r > rp.maxR) { ripples.splice(i, 1); continue; }
          ctx.save(); ctx.strokeStyle = rp.color; ctx.globalAlpha = Math.max(0, rp.alpha); ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // Underwater breaching cutout
        if (currentCatch && (state === 'BITING' || state === 'FIGHTING')) {
          const fx = fishSwimX * cw, fy = fishSwimY * ch;
          const st = getTapStage();
          const rad = (54 + st * 10) + pullProgress * 0.45;
          const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, rad);
          glow.addColorStop(0, st >= 3 ? '#fde047' : currentCatch.accent);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save(); ctx.globalAlpha = 0.42 + st * 0.07; ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill(); ctx.restore();

          if (state === 'FIGHTING' && pullProgress > 22) {
            const peek = (pullProgress - 22) / 78;
            const size = 120 + peek * 100;
            const sway = Math.sin(globalTime * (10 + st * 4)) * (0.05 + st * 0.02);
            const lift = Math.abs(Math.sin(globalTime * (7 + st * 3))) * (6 + st * 4);
            const fish=preloadImg(currentCatch.img), depth=Math.min(size,6+size*(.08+peek*.48)+lift)
            if(fish.width)ctx.drawImage(fish,0,0,fish.width,fish.height*depth/size,fx+Math.sin(globalTime*14)*(3+st)-size/2,fy+6-depth,size,depth)

            ctx.save();
            for (let i = -3; i <= 3; i++) {
              const rx = fx + i * (14 + peek * 6) + Math.sin(globalTime * 16 + i) * 4;
              ctx.fillStyle = i % 2 === 0 ? 'rgba(241,245,249,0.78)' : 'rgba(203,213,225,0.55)';
              ctx.beginPath(); ctx.ellipse(rx, fy + 5, 13 + peek * 8, 4.5 + peek * 2.5, 0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }

        // First-person tapered bamboo rod
        const targetBend = state === 'FIGHTING' ? (0.42 + (pullProgress / 100) * 0.55 + (tapHeat / 100) * 0.3) : (state === 'BITING' ? 0.5 : (state === 'LANDING' ? -0.45 : 0.1));
        rodBendSmooth += (targetBend - rodBendSmooth) * 0.2;
        const baseX = cw * 0.92, baseY = ch * 1.02;
        const vib = state === 'FIGHTING' ? Math.sin(globalTime * 48) * (1.8 + tapHeat * 0.05) : Math.sin(globalTime * 2.5) * 1.5;
        const tipX = cw * (0.56 - rodBendSmooth * 0.12) + vib;
        const tipY = ch * (0.42 + rodBendSmooth * 0.16) + Math.abs(vib) * 0.35;
        const ctrlX = cw * (0.80 - rodBendSmooth * 0.03), ctrlY = ch * (0.56 - rodBendSmooth * 0.02);

        ctx.save(); ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const u0 = i / 12, u1 = (i + 1) / 12;
          const x0 = (1-u0)*(1-u0)*baseX + 2*(1-u0)*u0*ctrlX + u0*u0*tipX;
          const y0 = (1-u0)*(1-u0)*baseY + 2*(1-u0)*u0*ctrlY + u0*u0*tipY;
          const x1 = (1-u1)*(1-u1)*baseX + 2*(1-u1)*u1*ctrlX + u1*u1*tipX;
          const y1 = (1-u1)*(1-u1)*baseY + 2*(1-u1)*u1*ctrlY + u1*u1*tipY;
          const w = 13 * (1 - u0 * 0.72);
          ctx.strokeStyle = (state === 'FIGHTING' && pullProgress >= 65) ? '#f59e0b' : '#3b210a';
          ctx.lineWidth = w + 2.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.strokeStyle = (state === 'FIGHTING' && pullProgress >= 85) ? '#fde047' : '#b4742a';
          ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        ctx.restore();

        // Line, bobber & landing cutout
        if (state === 'CASTING') {
          const p = Math.min(1, castT / 0.36);
          const bx = tipX + (fishSwimX * cw - tipX) * p, by = tipY + (fishSwimY * ch - tipY) * p - Math.sin(p * Math.PI) * 90;
          ctx.strokeStyle = 'rgba(248,250,252,0.85)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
        } else if (state === 'LANDING' || state === 'REVEAL') {
          const p = state === 'REVEAL' ? 1 : Math.min(1, landTimer / LAND_DURATION);
          const ease = 1 - Math.pow(1 - Math.min(1, p * 1.15), 3);
          const cx = fishSwimX * cw + (cw * 0.5 - fishSwimX * cw) * ease;
          const cy = fishSwimY * ch + 22 + (ch * 0.42 - (fishSwimY * ch + 22)) * ease - Math.sin(ease * Math.PI) * (ch * 0.14) + (state === 'REVEAL' ? Math.sin(globalTime * 3.5) * 6 : 0);
          const sz = 140 + ease * 155;
          const rot = state === 'LANDING' ? Math.sin(p * 18) * (1 - p * 0.7) * 0.16 : Math.sin(globalTime * 2.8) * 0.04;

          ctx.save(); ctx.translate(cx, cy); ctx.rotate(globalTime * 0.65);
          for (let r = 0; r < 14; r++) {
            ctx.rotate((Math.PI * 2) / 14);
            ctx.fillStyle = r % 2 === 0 ? currentCatch.accent : '#fef08a';
            ctx.globalAlpha = 0.19 * ease;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-15, -175 * ease); ctx.lineTo(15, -175 * ease); ctx.closePath(); ctx.fill();
          }
          ctx.restore();

          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(cx, cy + sz * (currentCatch.hookOffsetY || -0.3)); ctx.stroke();
          drawSprite(currentCatch.img, cx, cy, sz, rot, currentCatch.accent);
        } else if (bobber.visible) {
          const bx = (state === 'FIGHTING' ? fishSwimX : bobber.x) * cw;
          const by = (state === 'FIGHTING' ? fishSwimY : bobber.y) * ch + (state === 'WAITING' ? Math.sin(globalTime * 5) * 2.5 : 0);
          ctx.strokeStyle = (state === 'FIGHTING' && pullProgress >= 60) ? '#fde047' : 'rgba(241,245,249,0.88)';
          ctx.lineWidth = state === 'FIGHTING' ? 2.4 : 1.4;
          ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(bx, by); ctx.stroke();
          if (state !== 'FIGHTING') {
            ctx.save(); ctx.translate(bx, by + (state === 'BITING' ? 9 : 0));
            ctx.fillStyle = state === 'BITING' ? '#ef4444' : '#f97316';
            ctx.beginPath(); ctx.ellipse(0, -3, 5.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.fillRect(-1.5, -16, 3, 9); ctx.restore();
          }
        }
      }

      function renderYard(dt) {
        const layer = getCurrentYardLayer();
        const lv = (mode === 'YARD') ? (yardLayerIdx + 1) : [1, 3, 6, 7][Math.min(3, yardLayerIdx)];
        const dmgRatio = Math.max(0, Math.min(1, 1 - yardHp / Math.max(1, yardMaxHp)));
        const tx = (mode === 'DOG' ? cw * 0.50 : cw * 0.56) + yardTargetRecoil * (mode === 'DOG' ? 0 : 14);
        const ty = (mode === 'DOG' ? ch * 0.41 : ch * 0.45) - yardTargetRecoil * 8 + Math.sin(globalTime * (3 + lv * 0.4)) * 4;
        const lunge = yardThrust;
        if(impact>0){const zoom=1+impact*.37;ctx.translate(tx,ty);ctx.scale(zoom,zoom);ctx.translate(-tx,-ty)}

        drawCoverBg(mode === 'CANE' ? caneBgImg : (mode === 'DOG' ? dogBgImg : yardBgImg));

        // [Lv.5+] Cosmic Sky Shift & Inward Starfield Nebula Veil
        if (lv >= 5) {
          const neb = ctx.createRadialGradient(tx, ty, 18, tx, ty, ch * 0.72);
          if (lv === 5) {
            neb.addColorStop(0, 'rgba(139, 92, 246, 0.34)');
            neb.addColorStop(0.5, 'rgba(30, 27, 75, 0.48)');
            neb.addColorStop(1, 'rgba(5, 5, 20, 0.74)');
          } else if (lv === 6) {
            neb.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
            neb.addColorStop(0.45, 'rgba(88, 28, 135, 0.54)');
            neb.addColorStop(1, 'rgba(3, 3, 12, 0.84)');
          } else {
            const hue = (globalTime * 80) % 360;
            neb.addColorStop(0, 'hsla(' + hue + ', 95%, 60%, 0.32)');
            neb.addColorStop(0.48, 'rgba(15, 23, 42, 0.62)');
            neb.addColorStop(1, 'rgba(2, 6, 23, 0.86)');
          }
          ctx.fillStyle='#000'; ctx.fillStyle = neb;
          ctx.fillRect(0, 0, cw, ch);

          // Inward-streaming starfield / accretion debris
          ctx.save();
          for (let i = 0; i < cosmicStars.length; i++) {
            const st = cosmicStars[i];
            st.dist -= dt * st.spd * (lv >= 6 ? 0.85 : 0.45);
            st.ang += dt * (lv >= 6 ? 1.4 : 0.45);
            if (st.dist <= 0.04) { st.dist = 0.95 + Math.random() * 0.25; st.ang = Math.random() * Math.PI * 2; }
            const r = st.dist * Math.max(cw, ch) * 0.62;
            const sx = tx + Math.cos(st.ang) * r;
            const sy = ty + Math.sin(st.ang) * r * (lv >= 6 ? 0.72 : 1.0);
            ctx.fillStyle = lv >= 7 ? ('hsl(' + ((globalTime * 160 + i * 25) % 360) + ', 95%, 72%)') : (lv === 6 ? '#fbbf24' : '#e9d5ff');
            ctx.globalAlpha = Math.min(0.9, st.dist * 1.2);
            ctx.beginPath();
            ctx.arc(sx, sy, st.sz * (lv >= 6 ? 1.25 : 1), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // [Lv.2+] Molten Heat Haze & Expanding Aura Rays behind Target
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(globalTime * (unitBoostActive > 0 ? 2.6 : (0.65 + lv * 0.22)));
        const rayCount = 10 + Math.min(10, lv * 2);
        for (let r = 0; r < rayCount; r++) {
          ctx.rotate((Math.PI * 2) / rayCount);
          const col = lv >= 7 ? ('hsl(' + ((globalTime * 140 + r * 30) % 360) + ', 95%, 65%)') : (unitBoostActive > 0 ? '#fde047' : layer.accent);
          ctx.fillStyle = col;
          ctx.globalAlpha = (unitBoostActive > 0 ? 0.26 : (0.11 + lv * 0.022));
          const rLen = 135 + lv * 18;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-13, -rLen); ctx.lineTo(13, -rLen); ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        // [Lv.4+] Dual Counter-Rotating Orbital Energy Rings (and Lv.6 Gravitational Lensing Halo)
        if (lv >= 4) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.strokeStyle = lv >= 7 ? '#38bdf8' : (lv === 6 ? '#f59e0b' : '#60a5fa');
          ctx.lineWidth = lv >= 6 ? 3.2 : 2.2;
          ctx.globalAlpha = 0.65;
          ctx.setLineDash([16, 10]);
          ctx.rotate(globalTime * (1.2 + lv * 0.2));
          ctx.beginPath(); ctx.arc(0, 0, 128 + lv * 4, 0, Math.PI * 2); ctx.stroke();

          ctx.rotate(-globalTime * (2.6 + lv * 0.35));
          ctx.strokeStyle = lv >= 7 ? '#f472b6' : '#fde047';
          ctx.setLineDash([8, 12]);
          ctx.beginPath(); ctx.ellipse(0, 0, 148 + lv * 5, 72 + lv * 4, 0.35, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Shockwave rings
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += (165 + lv * 22) * dt; rp.alpha -= 2.1 * dt;
          if (rp.alpha <= 0 || rp.r > rp.maxR) { ripples.splice(i, 1); continue; }
          ctx.save(); ctx.strokeStyle = rp.color; ctx.globalAlpha = Math.max(0, rp.alpha); ctx.lineWidth = 3.2 + lv * 0.35;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // [Lv.6+] RGB Chromatic Split Afterimage of Target on heavy hits
        const hitScale = 232 + dmgRatio * 16 - yardTargetRecoil * 14;
        const targetRot = (lv >= 5 ? globalTime * (lv === 6 ? -0.9 : 0.45) : 0) + Math.sin(globalTime * 16) * yardTargetRecoil * 0.12;
        if (lv >= 6 && chromaFlash > 0.08 && state !== 'YARD_SHATTER') {
          const off = chromaFlash * 12;
          ctx.save(); ctx.globalAlpha = chromaFlash * 0.45;
          drawSprite(layer.img, tx - off, ty + off * 0.3, hitScale * 1.03, targetRot, '#ef4444');
          drawSprite(layer.img, tx + off, ty - off * 0.3, hitScale * 1.03, targetRot, '#38bdf8');
          ctx.restore();
        }

        // Main Target Cutout
        if (state === 'YARD_SHATTER') {
          const sp = Math.max(0, yardShatterTimer / 0.72);
          ctx.save(); ctx.globalAlpha = sp;
          drawSprite(layer.img, tx, ty, 240 * (1.42 - sp * 0.42), (1 - sp) * 0.7, '#fde047');
          ctx.restore();
        } else {
          drawSprite(layer.img, tx, ty, hitScale, targetRot, unitBoostActive > 0 ? '#fde047' : layer.accent);
        }

        // [Lv.2+] Glowing Molten / Energy Cracks Spreading across Target as HP drops
        if(lv===1&&dmgRatio>0&&state!=='YARD_SHATTER'){
          ctx.fillStyle='#471f13';ctx.strokeStyle='#ffa344';ctx.lineWidth=3
          ctx.beginPath();ctx.ellipse(tx,ty,12+dmgRatio*13,8+dmgRatio*9,-.52,0,Math.PI*2);ctx.fill();ctx.stroke()
        }
        if (dmgRatio > 0.15 && state !== 'YARD_SHATTER') {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.strokeStyle = lv >= 7 ? '#ffffff' : (lv >= 5 ? '#e879f9' : '#fde047');
          ctx.shadowColor = lv >= 5 ? '#c084fc' : '#f97316';
          
          ctx.lineWidth = 2.2 + dmgRatio * 2;
          ctx.globalAlpha = 0.55 + dmgRatio * 0.45;
          const crackCount = 3 + Math.floor(dmgRatio * 5);
          for (let c = 0; c < crackCount; c++) {
            const a = c * 1.28 + 0.4;
            const len = 34 + dmgRatio * 74;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a + 0.14) * len * 0.5, Math.sin(a + 0.14) * len * 0.5);
            ctx.lineTo(Math.cos(a - 0.1) * len, Math.sin(a - 0.1) * len);
            ctx.stroke();
          }
          ctx.restore();
        }

        // [Lv.6+] Giant Piercing Energy Lance Beam bursting out behind the target on thrust!
        if ((lv >= 6 || unitBoostActive>0) && lunge > 0.25) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(-0.56);
          const beamW = (24 + lv * 6) * lunge;
          const bg = ctx.createLinearGradient(-40, 0, 260, 0);
          bg.addColorStop(0, '#ffffff');
          bg.addColorStop(0.35, lv >= 7 ? '#38bdf8' : '#fde047');
          bg.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.globalAlpha = lunge * 0.88;
          ctx.fillStyle = bg;
          ctx.fillRect(-20, -beamW * 0.5, 290, beamW);
          ctx.restore();
        }

        // [Lv.3+] Slash Arcs & Plasma Lightning Bolts
        for (let i = slashArcs.length - 1; i >= 0; i--) {
          const sa = slashArcs[i];
          sa.life -= dt;
          if (sa.life <= 0) { slashArcs.splice(i, 1); continue; }
          const p = sa.life / sa.maxLife;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(sa.ang);
          ctx.globalAlpha = p;
          ctx.strokeStyle = sa.color;
          ctx.shadowColor = sa.color;
          
          if (sa.kind === 'slash') {
            ctx.lineWidth = 6 * p;
            ctx.beginPath();
            ctx.arc(0, 0, sa.radius * (1.15 - p * 0.2), -0.9, 0.9);
            ctx.stroke();
          } else {
            ctx.lineWidth = 3 * p;
            ctx.beginPath();
            ctx.moveTo(-sa.radius * 0.8, 0);
            ctx.lineTo(-sa.radius * 0.25, -18);
            ctx.lineTo(sa.radius * 0.25, 16);
            ctx.lineTo(sa.radius * 0.85, 0);
            ctx.stroke();
          }
          ctx.restore();
        }

        const spearGlow = lv >= 7 ? '#38bdf8' : (unitBoostActive > 0 || lv >= 6 ? '#fde047' : (lv >= 5 ? '#c084fc' : '#f97316'));
        if (mode === 'YARD') {
          // Spear Rendering — escalates from single spear -> [Lv.5+] Triple Afterimage -> [Lv.7+] Multi-Spear Barrage!
          const spearX = cw * (0.24 + lunge * 0.22);
          const spearY = ch * (0.69 - lunge * 0.17);
          const spearSz = 265 + lunge * 38;
          const spearRot = -0.08 + lunge * 0.06;

          if (lv >= 7 && lunge > 0.15) {
            const phantoms = [
              { dx: -44, dy: -68, r: -0.22, col: '#38bdf8' },
              { dx: 52, dy: 44, r: 0.12, col: '#f472b6' },
              { dx: -16, dy: -115, r: -0.34, col: '#fde047' },
              { dx: 82, dy: -12, r: 0.24, col: '#c084fc' }
            ];
            phantoms.forEach((ph, idx) => {
              ctx.save();
              ctx.globalAlpha = lunge * 0.52;
              const shift = Math.sin(globalTime * 28 + idx) * 10;
              drawSprite(SPEAR_SRC, spearX + ph.dx + shift, spearY + ph.dy - shift * 0.5, spearSz * 0.78, spearRot + ph.r, ph.col);
              ctx.restore();
            });
          }
          if (lv >= 5 && lunge > 0.12) {
            for (let g = 2; g >= 1; g--) {
              ctx.save();
              ctx.globalAlpha = lunge * (0.34 / g);
              drawSprite(SPEAR_SRC, spearX - g * 24, spearY + g * 18, spearSz * (1 - g * 0.04), spearRot, lv >= 6 ? '#fde047' : '#c084fc');
              ctx.restore();
            }
          }
          drawSprite(SPEAR_SRC, spearX, spearY, spearSz, spearRot, spearGlow);
          if(unitBoostShow>0||unitBoostActive>0)chargeTip(spearX+spearSz*.34,spearY-spearSz*.39)
        } else if (mode === 'CANE') {
          // Flying Rural Galvanized Buckets hurled from bottom at the Sugarcane Thief!
          for (let i = flyingBuckets.length - 1; i >= 0; i--) {
            const fb = flyingBuckets[i];
            fb.t += dt;
            const p = Math.min(1, fb.t / fb.dur);
            const bx = (fb.sx + (fb.tx - fb.sx) * p) * cw;
            const by = (fb.sy + (fb.ty - fb.sy) * p) * ch - Math.sin(p * Math.PI) * 95;
            const bsz = 148 - p * 44;
            drawSprite(BUCKET_SRC, bx, by, bsz, fb.rot + p * 8.5, fb.gold ? '#fde047' : spearGlow);
            if (p >= 1) flyingBuckets.splice(i, 1);
          }
          // Ready bucket held in foreground bottom-right
          const readyY = ch * 0.79 + lunge * 16;
          drawSprite(BUCKET_SRC, cw * 0.80, readyY, 140, -0.25 - lunge * 0.35, unitBoostActive > 0 ? '#fde047' : '#38bdf8');
        } else if (mode === 'DOG') {
          // Heroic Chinese Rural Yellow Dog (大黄) chomping cosmic snacks from foreground!
          const dogX = cw * 0.50;
          const dogY = ch * 0.69 - dogChomp * 26;
          const dogSz = 225 + dogChomp * 28 + (lv >= 6 ? 12 : 0);
          const dogRot = Math.sin(globalTime * 22) * dogChomp * 0.08;
          drawSprite(YELLOWDOG_SRC, dogX, dogY, dogSz, dogRot, unitBoostActive > 0 || lv >= 6 ? '#fde047' : '#f59e0b');
        }

        // Impact Flare at Spear Tip
        if (lunge > 0.30) {
          ctx.save();
          ctx.globalAlpha = lunge;
          const ix = cw * 0.53, iy = ch * 0.46;
          const flareR = (52 + lv * 11) * lunge;
          const ig = ctx.createRadialGradient(ix, iy, 2, ix, iy, flareR);
          ig.addColorStop(0, '#ffffff');
          ig.addColorStop(0.42, spearGlow);
          ig.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ig;
          ctx.beginPath(); ctx.arc(ix, iy, flareR, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // [Lv.3+] Anime Radial Speed-Lines around screen edges on thrust!
        if (lv >= 3 && (lunge > 0.25 || unitBoostActive > 0)) {
          ctx.save();
          ctx.translate(cw * 0.5, ch * 0.48);
          ctx.strokeStyle = lv >= 7 ? '#fde047' : (lv >= 5 ? '#e9d5ff' : '#ffffff');
          ctx.globalAlpha = Math.max(lunge * 0.55, unitBoostActive > 0 ? 0.25 : 0);
          ctx.lineWidth = lv >= 6 ? 2.6 : 1.8;
          const lines = 16 + lv * 3;
          for (let i = 0; i < lines; i++) {
            const a = (i / lines) * Math.PI * 2 + Math.sin(globalTime * 20 + i) * 0.04;
            const r1 = cw * (0.46 - lv * 0.02);
            const r2 = ch * 0.78;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // [Lv.7+] Full-Screen Dimensional Glass-Crack Fissures (破碎虚空空间裂缝)
        if (lv >= 7) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.shadowColor = '#38bdf8';
          
          ctx.lineWidth = 2.0 + lunge * 1.8;
          const fissures = [
            [[0, ch * 0.16], [cw * 0.18, ch * 0.24], [cw * 0.31, ch * 0.20]],
            [[cw, ch * 0.22], [cw * 0.80, ch * 0.28], [cw * 0.69, ch * 0.36]],
            [[0, ch * 0.76], [cw * 0.19, ch * 0.68], [cw * 0.28, ch * 0.73]],
            [[cw, ch * 0.74], [cw * 0.78, ch * 0.66], [cw * 0.66, ch * 0.60]]
          ];
          fissures.forEach(pts => {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
            ctx.stroke();
          });
          ctx.restore();
        }

        // [Lv.7+] Anime Black-and-Gold Impact Finisher Frame on Breakthrough!
        if (impactFrameTimer > 0) {
          ctx.save();
          ctx.fillStyle = impactFrameTimer > 0.08 ? 'rgba(0,0,0,0.82)' : 'rgba(253,224,71,0.55)';
          ctx.fillRect(0, 0, cw, ch);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, ch * 0.72);
          ctx.lineTo(cw, ch * 0.22);
          ctx.stroke();
          ctx.restore();
        }
      }


      function renderCane(dt) {
        drawCoverBg(caneBgImg);

        // Fever cosmic golden aura & anime speed-lines
        if (caneFeverActive > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
          ctx.fillRect(0, 0, cw, ch);
          ctx.translate(cw * 0.5, ch * 0.5);
          ctx.strokeStyle = '#fde047';
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2.4;
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * Math.PI * 2 + globalTime * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * cw * 0.44, Math.sin(a) * cw * 0.44);
            ctx.lineTo(Math.cos(a) * ch * 0.8, Math.sin(a) * ch * 0.8);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Subtle perspective lane guides on the sugarcane dirt path
        ctx.save();
        ctx.strokeStyle = caneFeverActive > 0 ? 'rgba(253, 224, 71, 0.45)' : 'rgba(255, 255, 255, 0.22)';
        ctx.setLineDash([8, 10]);
        ctx.lineWidth = 2;
        [0.355, 0.645].forEach(lx => {
          ctx.beginPath();
          ctx.moveTo(cw * (0.5 + (lx - 0.5) * 0.45), ch * 0.24);
          ctx.lineTo(cw * lx, ch * 0.82);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.restore();

        // Shockwave rings
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 170 * dt; rp.alpha -= 2.2 * dt;
          if (rp.alpha <= 0 || rp.r > rp.maxR) { ripples.splice(i, 1); continue; }
          ctx.save(); ctx.strokeStyle = rp.color; ctx.globalAlpha = Math.max(0, rp.alpha); ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // Draw sprinting sugarcane thieves (sorted by Y for depth)
        const sorted = [...caneEnemies].sort((a, b) => a.y - b.y);
        sorted.forEach(e => {
          const depth = Math.max(0, (e.y - 0.24) / 0.56);
          const px = cw * (0.5 + (LANE_X[e.lane] - 0.5) * (0.52 + depth * 0.52));
          const py = e.y * ch;
          const sz = 78 + depth * 112;
          const hop = Math.abs(Math.sin(globalTime * 14 + e.wobble)) * (8 + depth * 10);
          const rot = Math.sin(globalTime * 16 + e.wobble) * 0.1;

          // Ground shadow
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath();
          ctx.ellipse(px, py + sz * 0.38, sz * 0.34, sz * 0.11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawSprite(e.tpl.img, px, py - hop, sz, rot, e.hitFlash > 0 ? '#ffffff' : e.tpl.accent);

          if(e.maxHp>1&&e.hp===1){
            ctx.save();ctx.translate(px,py-hop);ctx.strokeStyle='#ffe184';ctx.lineWidth=3
            for(let j=0;j<6;j++){ctx.rotate(Math.PI/3);const dist=sz*.32+(.22-Math.max(0,e.hitFlash))*90
             if(e.hitFlash>0){ctx.fillStyle='#ffb630';ctx.beginPath();ctx.moveTo(dist,0);ctx.lineTo(dist+13,-9);ctx.lineTo(dist+8,11);ctx.fill()}
            }
            ctx.restore()
            rect(px-30,py-sz*.44,60,21,'#842715',8);text('再砸一下',px,py-sz*.44+10,12,'#fff9d2',58)
          }
          // 2-HP boss indicator pips
          if (e.maxHp > 1) {
            ctx.save();
            for (let h = 0; h < e.maxHp; h++) {
              ctx.fillStyle = h < e.hp ? '#facc15' : 'rgba(0,0,0,0.6)';
              ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.arc(px - 10 + h * 20, py - sz * 0.52, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
        });

        // Knocked-out ragdoll thieves flying away!
        for (let i = caneKnocked.length - 1; i >= 0; i--) {
          const k = caneKnocked[i];
          k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 680 * dt; k.rot += k.vrot * dt; k.alpha -= 1.45 * dt;
          if (k.alpha <= 0) { caneKnocked.splice(i, 1); continue; }
          ctx.save(); ctx.globalAlpha = Math.max(0, k.alpha);
          drawSprite(k.img, k.x, k.y, k.size, k.rot, '#fde047');
          ctx.restore();
        }

        // Flying galvanized buckets
        for (let i = flyingBuckets.length - 1; i >= 0; i--) {
          const fb = flyingBuckets[i];
          fb.t += dt;
          const p = Math.min(1, fb.t / fb.dur);
          const bx = (fb.sx + (fb.tx - fb.sx) * p) * cw;
          const by = (fb.sy + (fb.ty - fb.sy) * p) * ch - Math.sin(p * Math.PI) * 85;
          const bsz = 128 - p * 46; if(fb.gold)goldTrail(bx,by,p);
          drawSprite(BUCKET_SRC, bx, by, bsz, fb.rot + p * 11, fb.gold ? '#fde047' : '#38bdf8');
          if (p >= 1) flyingBuckets.splice(i, 1);
        }
      }

      function renderDog(dt) {
        drawCoverBg(dogBgImg);
        if(trial){ctx.translate(0,ch*.035);ctx.scale(1,.71)}

        // Evolution Nebula Sky Shift at Dog Level 4 or Magnet Mode!
        if (dogLevel >= 4 || dogMagnetActive > 0) {
          const neb = ctx.createRadialGradient(dogX * cw, ch * 0.68, 20, dogX * cw, ch * 0.55, ch * 0.72);
          neb.addColorStop(0, dogMagnetActive > 0 ? 'rgba(192, 132, 252, 0.38)' : 'rgba(251, 191, 36, 0.25)');
          neb.addColorStop(0.55, 'rgba(30, 27, 75, 0.48)');
          neb.addColorStop(1, 'rgba(2, 6, 23, 0.78)');
          ctx.fillStyle='#000'; ctx.fillStyle = neb;
          ctx.fillRect(0, 0, cw, ch);
        }

        // Shockwave rings
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 165 * dt; rp.alpha -= 2.2 * dt;
          if (rp.alpha <= 0 || rp.r > rp.maxR) { ripples.splice(i, 1); continue; }
          ctx.save(); ctx.strokeStyle = rp.color; ctx.globalAlpha = Math.max(0, rp.alpha); ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // Falling cosmic snacks & 749 Bureau hazard forms
        for (let i = 0; i < dogFalls.length; i++) {
          const f = dogFalls[i];
          const fx = f.x * cw, fy = f.y * ch;
          if (f.hazard) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(f.rot + Math.sin(globalTime * 8) * 0.12);
            ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
            ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(-34, -22, 68, 44, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 11px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(' 749局', 0, -3);
            ctx.fillStyle = '#fde047'; ctx.fillText('体检单', 0, 12);
            ctx.restore();
          } else {
            drawSprite(f.tpl.img, fx, fy, 86, f.rot, f.tpl.accent);
          }
        }

        // Heroic Yellow Dog (大黄) with evolving console-grade aura!
        const dx = dogX * cw;
        const dy = ch * 0.72 - dogChomp * 18;
        const dogSz = 148 + (dogLevel - 1) * 16 + dogChomp * 20;

        if (dogLevel >= 2 || dogMagnetActive > 0) {
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(globalTime * (dogMagnetActive > 0 ? 3.2 : 1.1));
          const rays = 8 + dogLevel * 2;
          for (let r = 0; r < rays; r++) {
            ctx.rotate((Math.PI * 2) / rays);
            ctx.fillStyle = dogMagnetActive > 0 ? '#c084fc' : (dogLevel >= 3 ? '#f97316' : '#fde047');
            ctx.globalAlpha = dogMagnetActive > 0 ? 0.28 : 0.16;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -110 - dogLevel * 12); ctx.lineTo(10, -110 - dogLevel * 12); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }

        if (dogMagnetActive > 0) {
          ctx.save();
          ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
          ctx.translate(dx, dy); ctx.rotate(-globalTime * 4);
          ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]); ctx.restore();
        }

        const dizzyRot = dogDizzy > 0 ? Math.sin(globalTime * 36) * 0.25 : Math.sin(globalTime * 16) * dogChomp * 0.08;
        dogSprite(dx,dy,dogSz,dizzyRot);
      }


      function renderFeast(dt) {
        drawCoverBg(feastBgImg);

        // Banquet Fever warm golden celebratory glow
        if (feastFeverActive > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
          ctx.fillRect(0, 0, cw, ch);
          ctx.restore();
        }

        // Shockwave rings
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 160 * dt; rp.alpha -= 2.2 * dt;
          if (rp.alpha <= 0 || rp.r > rp.maxR) { ripples.splice(i, 1); continue; }
          ctx.save(); ctx.strokeStyle = rp.color; ctx.globalAlpha = Math.max(0, rp.alpha); ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // Steaming bizarre dishes served onto the red plastic banquet table!
        for (let i = feastTableDishes.length - 1; i >= 0; i--) {
          const td = feastTableDishes[i];
          td.t += dt;
          td.life -= dt;
          if (td.life <= 0) { feastTableDishes.splice(i, 1); continue; }
          const pop = Math.min(1, td.t / 0.16);
          const ease = 1 - Math.pow(1 - pop, 3);
          const sz = (td.giant ? 205 : 138) * (0.55 + ease * 0.45);
          const px = td.x * cw;
          const py = td.y * ch - (1 - ease) * 45 + (feastChompTimer > 0 ? Math.sin(globalTime * 35) * 3 : 0);
          ctx.save();
          ctx.globalAlpha = Math.min(1, td.life * 2);
          if(!td.giant&&td.t>.24){
            plate(px,py,53)
            text('好吃！',px,py-34,17,'#fff4a1',90)
          }else drawSprite(td.img, px, py, sz, (1 - ease) * 0.25, td.accent);
          ctx.restore();
        }
      }

      function render(dt) {
        if (mode === 'MAP') return;
        ctx.save();
        if (shakeIntensity > 0.2) {
          ctx.translate((Math.random() - 0.5) * shakeIntensity * 2, (Math.random() - 0.5) * shakeIntensity * 2);
        }

        
        if (mode === 'POND') renderPond(dt);
        else if (mode === 'YARD') renderYard(dt);
        else if (mode === 'CANE') renderCane(dt);
        else if (mode === 'DOG') renderDog(dt);
        else if (mode === 'FEAST') renderFeast(dt);

        // Shared Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.alpha -= 1.45 * dt;
          if (p.alpha <= 0) { particles.splice(i, 1); continue; }
          ctx.save(); ctx.globalAlpha = Math.max(0, p.alpha); ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }

        // Shared Floating Texts
        for (let i = floatTexts.length - 1; i >= 0; i--) {
          const ft = floatTexts[i];
          ft.y += ft.vy * dt; ft.alpha -= 1.25 * dt;
          if (ft.alpha <= 0) { floatTexts.splice(i, 1); continue; }
          ctx.save(); ctx.globalAlpha = Math.max(0, ft.alpha);
          ctx.font = '900 19px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.lineWidth = 4;
          ctx.strokeText(ft.text, ft.x, ft.y);
          ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
        }

        if (flashAlpha > 0) {
          ctx.fillStyle = 'rgba(255,255,255,' + flashAlpha + ')';
          ctx.fillRect(0, 0, cw, ch);
        }
        ctx.restore();
      }

      // --- Main Loop ---
function advance(dt){
        belly=Math.max(0,belly-dt*2.1);impact=Math.max(0,impact-dt)
        globalTime += dt;

        if (toastTimer > 0) { toastTimer -= dt; }
        if (stageBannerTimer > 0) { stageBannerTimer -= dt; }
        if (shakeIntensity > 0) shakeIntensity = Math.max(0, shakeIntensity - 28 * dt);
        if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - 2.4 * dt);
        if (chromaFlash > 0) chromaFlash = Math.max(0, chromaFlash - 4.2 * dt);
        if (impactFrameTimer > 0) impactFrameTimer = Math.max(0, impactFrameTimer - dt);
        if (hitstopTimer > 0) {
          hitstopTimer -= dt;
          
          
          return;
        }

        const dexOpen = dex;

        if (mode !== 'MAP' && !dexOpen && state !== 'INTRO' && state !== 'GAMEOVER') {
          if (state !== 'LANDING' && state !== 'REVEAL' && state !== 'YARD_SHATTER') {
            timeLeft -= dt;
            const curSec = Math.ceil(timeLeft);
            if (curSec <= 5 && curSec > 0 && curSec < lastWholeSec) sfxTick();
            lastWholeSec = curSec;

            if (timeLeft <= 0) { timeLeft = 0; finishRun(); return; }
          }

          if (mode === 'POND') {
            if (state === 'CASTING') {
              castT += dt;
              if (castT >= 0.36) {
                state = 'WAITING'; bobber.x = fishSwimX; bobber.y = fishSwimY; bobber.visible = true;
                waitTimer = 0.85 + Math.random() * 0.75;
                spawnRipple(bobber.x, bobber.y, 'rgba(255,255,255,0.9)', 48);
                spawnParticles(bobber.x, bobber.y, 10, '#e0f2fe', 0.8, 400);

              }
            } else if (state === 'WAITING') {
              waitTimer -= dt;
              if (Math.random() < 1.8 * dt) spawnRipple(bobber.x, bobber.y, 'rgba(255,255,255,0.45)', 36);
              if (waitTimer <= 0) {
                state = 'BITING'; biteWindow = 1.8; sfxBite(); shakeIntensity = 5;
                spawnRipple(bobber.x, bobber.y, currentCatch.accent, 85);
                spawnParticles(bobber.x, bobber.y, 18, currentCatch.accent, 1.0, 420);
                spawnFloatText(bobber.x, bobber.y - 0.06, '咬钩了！狂点！', '#fde047');

              }
            } else if (state === 'BITING') {
              biteWindow -= dt;
              if (Math.random() < 7 * dt) spawnRipple(bobber.x, bobber.y, currentCatch.accent, 72);
              if (biteWindow <= 0) { showToast('手慢了，大货游走了，快重新甩竿！'); state = 'IDLE'; bobber.visible = false; }
            } else if (state === 'FIGHTING') {
              fishPhaseTimer -= dt;
              if (fishPhaseTimer <= 0) { fishPhaseTimer = 0.7 + Math.random() * 0.6; fishTargetX = 0.28 + Math.random() * 0.44; }
              fishSwimX += (fishTargetX - fishSwimX) * 2.2 * dt;
              fishSwimY += ((0.50 + (pullProgress / 100) * 0.14) - fishSwimY) * 2.5 * dt;
              tapHeat = Math.max(0, tapHeat - 48 * dt);
              pullProgress = Math.max(5, pullProgress - (9.0 * currentCatch.pullResistance) * dt);
              if (Math.random() < 5 * dt) spawnRipple(fishSwimX, fishSwimY, currentCatch.accent, 68);
              updatePondBars();
            } else if (state === 'LANDING') {
              landTimer += dt;
              if (landTimer >= LAND_DURATION) enterPondReveal();
            }
          } else if (mode === 'CANE' && state === 'CANE_PLAY') {
            if (caneFeverActive > 0) {
              caneFeverActive = Math.max(0, caneFeverActive - dt);
              updateCaneHud();
            }
            caneSpawnTimer -= dt;
            if (caneSpawnTimer <= 0) {
              spawnCaneEnemy();
              caneSpawnTimer = Math.max(0.46, 0.92 - caneWaveCount * 0.018);
            }
            for (let i = caneEnemies.length - 1; i >= 0; i--) {
              const e = caneEnemies[i];
              e.y += e.spd * dt;
              if (e.hitFlash > 0) e.hitFlash -= dt;
              if (e.y >= 0.78) {
                caneEnemies.splice(i, 1);
                caneCombo = 0;
                shakeIntensity = Math.max(shakeIntensity, 5);
                spawnFloatText(LANE_X[e.lane], 0.74, '溜走啦！甘蔗少了一根！', '#f87171');
                updateCaneHud();
              }
            }
          } else if (mode === 'DOG' && state === 'DOG_PLAY') {
            dogChomp = Math.max(0, dogChomp - 5.5 * dt);
            if (dogDizzy > 0) {
              dogDizzy = Math.max(0, dogDizzy - dt);
              if (dogDizzy <= 0) updateDogHud();
            }
            if (dogMagnetActive > 0) {
              dogMagnetActive = Math.max(0, dogMagnetActive - dt);
              updateDogHud();
            }
            if (dogMoveDir !== 0) {
              dogTargetX = Math.max(0.14, Math.min(0.86, dogTargetX + dogMoveDir * 1.15 * dt));
            }
            const moveSpd = dogDizzy > 0 ? 5.5 : 16;
            dogX += (dogTargetX - dogX) * Math.min(1, moveSpd * dt);

            dogSpawnTimer -= dt;
            if (dogSpawnTimer <= 0) {
              spawnDogFall();
              dogSpawnTimer = dogMagnetActive > 0 ? 0.24 : Math.max(0.36, 0.62 - dogLevel * 0.05);
            }

            for (let i = dogFalls.length - 1; i >= 0; i--) {
              const f = dogFalls[i];
              f.y += f.vy * dt;
              f.rot += (f.hazard ? 1.8 : 0.8) * dt;
              // Black-hole magnet pulls all non-hazard cosmic food straight into 大黄!
              if (!f.hazard && dogMagnetActive > 0 && f.y > 0.26) {
                f.x += (dogX - f.x) * 6.5 * dt;
                f.y += (0.68 - f.y) * 2.2 * dt;
              }
              // Check catch collision with 大黄
              // The original level-based catch radius is independent of the eating animation.
              const catchRad = 0.13 + (dogLevel - 1) * 0.015;
              if (f.y >= 0.62 && f.y <= 0.79 && Math.abs(f.x - dogX) <= catchRad) {
                dogFalls.splice(i, 1);
                if (f.hazard) {
                  dogDizzy = 0.75;
                  dogCombo = 0;
                  shakeIntensity = 9;
                  sfxCast();
                  spawnParticles(dogX, 0.68, 16, '#ef4444', 1.0, 260);
                  spawnFloatText(dogX, 0.60, ' 呸！749局体检单！', '#f87171');
                  updateDogHud();
                } else {
                  dogChomp = 1.0;
                  dogCombo += 1;
                  dogCaughtCount += 1;belly=1;
                  const newLv = dogCaughtCount >= 16 ? 4 : (dogCaughtCount >= 9 ? 3 : (dogCaughtCount >= 4 ? 2 : 1));
                  if (newLv > dogLevel) {
                    dogLevel = newLv;
                    flashAlpha = 0.45;
                    showStageVfxBanner(DOG_FEASTS[dogLevel - 1].vfxTag);
                  }
                  if (dogMagnetActive <= 0) {
                    dogFeastMeter = Math.min(100, dogFeastMeter + 16);
                    if (dogFeastMeter >= 100) {
                      dogFeastMeter = 0;
                      dogMagnetActive = 4.0;
                      sfxBoost();
                      flashAlpha = 0.55;
                      showStageVfxBanner('黑洞磁铁嘴觉醒！（4秒全屏吞噬）');
                    }
                  }
                  const isNew = !unlockedIds.has(f.tpl.id);
                  unlockedIds.add(f.tpl.id); saveDex();
                  const pts = f.tpl.power * (dogMagnetActive > 0 ? 2 : 1);
                  score += pts;
                  sessionRecords.push(f.tpl);
                  if (f.tpl.rarity === 'UR') { hitstopTimer = 0.028; chromaFlash = 0.75; }
                  shakeIntensity = Math.max(shakeIntensity, f.tpl.rarity === 'UR' ? 12 : 5);
                  sfxBreakthrough(f.tpl.rarity);
                  spawnParticles(dogX, 0.66, 22, f.tpl.accent, 1.2, 240);
                  spawnRipple(dogX, 0.68, f.tpl.accent, 88);
                  spawnFloatText(dogX, 0.58, isNew ? ' 啊呜！新图鉴!' : (' 啊呜! +' + formatPower(pts)), '#fde047');

                  updateDogHud();
                }
                continue;
              }
              if (f.y > 0.88) dogFalls.splice(i, 1);
            }
          } else if (mode === 'FEAST' && state === 'FEAST_PLAY') {
            if (feastChompTimer > 0) feastChompTimer = Math.max(0, feastChompTimer - dt);
            if (feastFeverActive > 0) {
              feastFeverActive = Math.max(0, feastFeverActive - dt);
              updateFeastHud();

            }
          } else if (mode === 'YARD') {
            yardThrust = Math.max(0, yardThrust - 7.5 * dt);
            yardTargetRecoil = Math.max(0, yardTargetRecoil - 6.0 * dt);
            tapHeat = Math.max(0, tapHeat - 42 * dt);

            if (state === 'YARD_PLAY') {
              if (unitBoostActive > 0) {
                unitBoostActive = Math.max(0, unitBoostActive - dt);
                updateYardBars();

              } else {
                if (unitBoostShow > 0) {
                  unitBoostShow -= dt;

                } else {
                  unitBoostCooldown -= dt;
                  if (unitBoostCooldown <= 0) {
                    unitBoostShow = 2.8;
                    unitBoostCooldown = 6.2;

                  }
                }
              }
            } else if (state === 'YARD_SHATTER') {
              yardShatterTimer -= dt;
              if (yardShatterTimer <= 0) {
                if (yardLayerIdx + 1 >= getActiveStageList().length) {
                  // Cleared all 7 layers! Award speed-clear time bonus and finish!
                  const timeBonus = Math.floor(Math.max(0, timeLeft) * 2000000);
                  score += timeBonus;
                  finishRun();
                } else {
                  loadYardLayer(yardLayerIdx + 1);
                  state = 'YARD_PLAY';
                  updateYardBars();

                }
              }
            }
          }
        }
}
function boost(){
        sfxBoost();
        unitBoostShow = 0;
        unitBoostActive = 3.2;

        flashAlpha = 0.45;
        spawnFloatText(0.5, 0.34, mode === 'CANE' ? ' 不锈钢盆桶雨 ×5！' : (mode === 'DOG' ? ' 野狗奶暴食 ×5！' : ' 单位篡改成功！伤害 ×5！'), '#fde047');
        updateYardBars();
}
let hits=[],drag=false,muted=false,page=0,selected=null
const modes=['POND','YARD','CANE','DOG','FEAST']
const names=['村口鱼塘','老祖练武院','村头甘蔗地','大黄狗窝','村口大席棚']
const tips=['浮漂下沉时点提竿，再连续点击拉鱼上岸','连续点按刺穿七层目标，抓住五倍伤害机会','点击小偷所在的跑道，用铁桶把他砸飞','左右拖动大黄接硬菜，避开体检单','按客人的点单上菜，集满怒气随意上菜']
const colors=['#006fba','#bd3918','#087348','#a4520a','#ac2241']
const sounds=[]
let interrupted=false,audioPrepared=false
function stopEffects(){
 for(const voice of sounds)if(voice){
  try{voice.player.stop()}catch{}
  voice.busy=false
 }
}
function releaseEffects(){
 stopEffects()
 for(const voice of sounds)if(voice)try{voice.player.destroy()}catch{}
 sounds.length=0
}
function prepareVoice(i,slot=i){
 if(muted||interrupted||typeof dy.createInnerAudioContext!=='function')return
 if(sounds[slot])return sounds[slot]
 try{
  const player=dy.createInnerAudioContext()
  const voice={player,busy:false}
  player.autoplay=false
  player.loop=false
  player.volume=[.85,1,.65,.8,.82,.88,.55][i]
  player.onEnded?.(()=>{voice.busy=false})
  player.onError?.(e=>{
   if(sounds[slot]!==voice)return
   sounds[slot]=null
   console.warn('[音效]',i,e?.errMsg)
   try{player.destroy()}catch{}
  })
  sounds[slot]=voice
  player.src='assets/'+i+'.mp3'
  return voice
 }catch(e){console.warn('[音效] 初始化失败',i);return}
}
function sound(i){
 if(muted||interrupted)return
 let voice=prepareVoice(i)
 if(!voice)return
 // Overlap fast taps without restarting the previous attack.
 if(voice.busy&&i>=1&&i<=4)voice=prepareVoice(i,6+i)
 if(!voice||voice.busy)return
 try{
  voice.busy=true
  const result=voice.player.play()
  result?.catch?.(()=>{voice.busy=false})
 }catch{voice.busy=false}
}
function toggleSound(){
 muted=!muted
 if(app.store)app.store.muted=muted
 if(muted)stopEffects()
 else sound(2)
}
const sfxCast=()=>sound(0),sfxBite=()=>sound(1),sfxTap=()=>sound(2),sfxSpearHit=()=>sound(3),sfxBreakthrough=()=>sound(4),sfxBoost=()=>sound(5),sfxTick=()=>sound(6)
function showToast(msg){ui.toast=msg;toastTimer=1.65}
function spawnButtonRipple(x,y){spawnRipple(x/cw,y/ch,'#ffd560',36)}
const ink='rgba(20,14,14,.91)',gold='#ffdb78'
function rect(x,y,w,h,c,r=10,line){
 ctx.beginPath()
 r=Math.min(w/2,h/2,r)
 ctx.moveTo(x+r,y)
 ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r)
 ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r)
 ctx.closePath();ctx.fillStyle=c;ctx.fill()
 if(line){ctx.strokeStyle=line;ctx.lineWidth=1.4;ctx.stroke()}
}
function text(t,x,y,size=14,c='#fff',w=310){
 ctx.fillStyle=c;ctx.font='bold '+size+'px '+app.font;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(String(t),x,y,w)
}
const gradients=new Map(); function btn(t,x,y,w,h,fn,c='#ac3116',size=15){
 let key=[y,h,c].join(',');let grad=gradients.get(key);if(!grad){grad=ctx.createLinearGradient(0,y-h/2,0,y+h/2)
 grad.addColorStop(0,c);grad.addColorStop(1,'#271516');gradients.set(key,grad)}
 rect(x-w/2,y-h/2,w,h,grad,12,gold)
 text(t,x,y,size,'#fff7d8',w-10)
 hits.push({x,y,w,h:Math.max(44,h),fn})
}
function wrap(t,y,w){
 let row=''
 for(let ch of t){if(row.length>=Math.floor(w/14)){text(row,180,y,13,'#fff',w);row='';y+=20}row+=ch}
 text(row,180,y,13,'#fff',w)
}
function reset(){mode='MAP';state='INTRO';drag=false;dogMoveDir=0;toastTimer=stageBannerTimer=flashAlpha=shakeIntensity=0}
function begin(){
 shakeIntensity=flashAlpha=0;rodBendSmooth=.1;pullProgress=0;
 dogChomp=0;dogDizzy=0;dogMagnetActive=0;dogLevel=1;feastChompTimer=0;feastFeverActive=0;caneFeverActive=0;
 belly=impact=0;yardTargetRecoil=0;
 toastTimer=0;tapHeat=0;
 dogMoveDir=0;toastTimer=stageBannerTimer=hitstopTimer=chromaFlash=impactFrameTimer=yardThrust=yardShatterTimer=0
 unitBoostShow=unitBoostActive=0;slashArcs=[];meter='0%';startSpotRun()
}
function openingMap(top,bottom,width,choose){
 const span=bottom-top
 const time=globalTime
 const scale=Math.min(1,span/470)
 const band=width(top+span*.62,span*.59)
 const left=180-band*.265,right=180+band*.265
 const water=top+span*.415
 const boatX=left+9,boatY=water-42*scale-7*Math.sin(time*2.8)*scale
 const size=154*scale
 function caption(t,x,y,px,color,max){
  ctx.font='900 '+px+'px '+app.font;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.strokeStyle='#1c1410';ctx.lineJoin='round';ctx.lineWidth=5
  ctx.strokeText(t,x,y,max);text(t,x,y,px,color,max)
 }
 // A wake on the actual pond, with the bow rising above it.
 ctx.save()
 ctx.translate(boatX,water)
 ctx.scale(scale,scale)
 for(let k=0;k<3;k++){
  const u=(time*.74+k/3)%1
  ctx.globalAlpha=1-u
  ctx.lineWidth=3-u*2;ctx.strokeStyle=k===1?'#78e2ff':'#e8ffff'
  ctx.beginPath();ctx.ellipse(0,0,30+u*55,6+u*13,0,0,Math.PI*2);ctx.stroke()
 }
 for(let k=0;k<24;k++){
  const u=(time*.82+k*.38197)%1,side=k%2?1:-1
  const x=side*(19+u*(37+k%7*5)),y=-u*(1-u)*(90+k%5*44)
  ctx.globalAlpha=1-u*u;ctx.fillStyle=k%3?'#bcf5ff':'white'
  ctx.beginPath();ctx.ellipse(x,y,2,5,side*(.5-u)*2,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
 drawSprite(POND_POOL[4].img,boatX,boatY,size,.13+.07*Math.sin(time*2.8))
 // Keep the line attached as the ship rocks.
 const bowX=boatX+size*.41,bowY=boatY-size*.29
 ctx.beginPath();ctx.moveTo(bowX,bowY);ctx.quadraticCurveTo(bowX+22,top+span*.21,252,top+span*.19)
 ctx.lineWidth=1.6;ctx.strokeStyle='#fff8dc';ctx.stroke()
 ctx.fillStyle='#f53b22';ctx.beginPath();ctx.arc(bowX,bowY,5,0,Math.PI*2);ctx.fill()
 const titleY=top+43+17*scale
 caption('谁把航母养在鱼塘里了？',180,titleY,25*scale+2,'#ffdf55',width(titleY,37)-6)
 const rows=[
  [left,water+18*scale,'村口鱼塘',null],
  [right,top+span*.405,'老祖练武院',SPEAR_SRC],
  [left,top+span*.708,'村头甘蔗地',CANE_THIEVES[1].img],
  [right,top+span*.785,'大黄狗窝',YELLOWDOG_SRC],
  [right,top+span*.596,'村口大席棚',FEAST_DISHES[0].img]
 ]
 rows.forEach(([x,y,name,img],i)=>{
  const wide=Math.min(118,band*.46)
  if(img)drawSprite(img,x,y-37*scale+Math.sin(time*2+i)*2,55*scale,0)
  const h=34*scale
  rect(x-wide/2,y-h/2+3,wide,h,'#251508',h/2)
  rect(x-wide/2,y-h/2,wide,h,colors[i],h/2,i===0?'#9efaff':gold)
  text(name,x,y,15,'white',wide-10)
  ctx.beginPath();ctx.moveTo(x-6,y+h/2);ctx.lineTo(x+6,y+h/2);ctx.lineTo(x,y+h/2+7);ctx.fillStyle=i===0?'#9efaff':gold;ctx.fill()
  if(clearedSpots.has(modes[i]))text('★',x+wide/2-9,y-10,15,gold,16)
  hits.push({x,y:y-(img?15:0)*scale,w:wide,h:img?Math.max(44,71*scale):44,fn:()=>choose(i)})
 })
 hits.push({x:boatX,y:boatY,w:size*.88,h:size*.8,fn:()=>choose(0)})
 const by=bottom-23,ww=width(by,49)
 const fn=()=>{if(feed){app.store.spot='POND';return 'enter-detail'}mode='POND';begin()}
 adventureTitle(by,ww)
 hits.push({x:180,y:by,w:ww,h:49,fn})
}

function adventureTitle(y,w){
 ctx.save()
 ctx.translate(180,y)
 rect(-w/2,-22,w,49,'#591c0b',23,'#381107')
 rect(-w/2,-26,w,49,'#ffb332',23,'#fff2ac')
 rect(3-w/2,-23,w-6,43,'#a8250d',20)
 rect(4-w/2,-22,w-8,32,'#e84213',16)
 rect(9-w/2,-20,w-18,13,'#fb6521',7)
 const title='吴家村大冒险', step=Math.min(31,(w-37)/6)
 ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
 if(window.ArcadeI18n&&window.ArcadeI18n.isEn()){
  const enTitle='WU VILLAGE ADVENTURE'
  let sz=20
  ctx.font='800 '+sz+'px '+app.font
  const maxW=w-34
  while(sz>10&&ctx.measureText(enTitle).width>maxW){sz-=0.5;ctx.font='800 '+sz+'px '+app.font}
  ctx.lineWidth=5;ctx.strokeStyle='#501305';ctx.strokeText(enTitle,0,1)
  ctx.lineWidth=3;ctx.strokeStyle='#621702';ctx.strokeText(enTitle,0,-2)
  ctx.fillStyle='#ffeb57';ctx.fillText(enTitle,0,-2)
 }else for(let i=0;i<title.length;i++){
  const u=i-2.5,letter=title[i]
  ctx.save()
  ctx.translate(u*step,-4+u*u*.48)
  ctx.rotate(u*.039)
  ctx.transform(1,0,-.09,1,0,0)
  ctx.font='bold '+Math.min(step-1,i===3?30:27)+'px '+app.font
  ctx.lineWidth=5;ctx.strokeStyle='#501305';ctx.strokeText(letter,0,3)
  ctx.lineWidth=4;ctx.strokeStyle='#621702';ctx.strokeText(letter,0,0)
  ctx.fillStyle='#501305';ctx.fillText(letter,0,0)
  ctx.fillStyle=i<3?'#fff9da':'#ffeb57'
  
  ctx.fillText(letter,0,0)
  ctx.restore()
 }
 ctx.fillStyle='#fff7ac'
 for(const dir of [-1,1]){
  const x=dir*(w/2-15),r=5+Math.sin(globalTime*4+dir)
  ctx.beginPath()
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4,d=k%2?2:r
   ctx.lineTo(x+Math.cos(a)*d,-2+Math.sin(a)*d*1.6)
  }
  ctx.closePath();ctx.fill()
 }
 ctx.restore()
}
// The preview only hooks a catch. Scoring, the round clock and unlocks belong to detail.
let trial=feed, hooked=null, pressStart=null, liftAge=0
function lift(){
 if(!hooked){
  const item=pickPondCatch()
  hooked={id:item.id,progress:18+11.5/item.pullResistance,x:.43,y:.57,combo:1}
 }else if(hooked.progress<65){
  const item=POND_POOL.find(f=>f.id===hooked.id)
  hooked.progress=Math.min(65,hooked.progress+11.5/item.pullResistance)
  hooked.combo++
 }
 liftAge=0
 sfxBite()
 app.vibrate?.()
}
function carryCatch(){
 if(!hooked){lift();return}
 app.store.spot='POND'
 app.store.line={...hooked}
 return 'enter-detail'
}
function startFromFeed(){
 const spot=app.store?.spot
 if(feed||!modes.includes(spot))return
 const line=app.store.line
 app.store.line=null;app.store.spot=null
 mode=spot
 const item=mode==='POND'&&line&&POND_POOL.find(f=>f.id===line.id)
 if(!item){begin();return}
 currentCatch=item;state='FIGHTING'
 fishSwimX=fishTargetX=line.x;fishSwimY=line.y;fishPhaseTimer=.7
 bobber.visible=true;rodBendSmooth=.9
 pullProgress=line.progress;tapCombo=line.combo;tapHeat=56
 timeLeft=40;lastWholeSec=40
 updatePondBars();spawnRipple(fishSwimX,fishSwimY,'#d4faff',85)
}
function trialScreen(top,bottom,width){
 drawCoverBg(pondBgImg)
 const t=globalTime,age=liftAge
 const span=bottom-top,scale=Math.min(1,span/455)
 const water=top+span*.53, x=155+Math.sin(t*2.3)*(hooked?17:4)
 const dip=Math.pow(Math.max(0,Math.sin(t*4.6-.4)),3)
 const pull=hooked?Math.min(1,age*5+.16):0
 const y=water+(hooked?5*Math.sin(t*12):dip*15)
 const air=Math.max(0,1-age/.68)
 const bend=pull*(1+.25*Math.sin(age*19)*air)
 const tipX=205-86*bend,tipY=water-66*scale-59*bend*scale+dip*5
 previewBar(top,width)
 const header=top+43+26*scale
 adventureTitle(header,Math.min(255,width(header,54)))
 // Underwater silhouette with a sweeping tail and curved back.
 ctx.save()
 ctx.translate(x-12+16*Math.sin(t*1.7),water+28)
 ctx.rotate(-.16+.05*Math.sin(t*2))
 const zoom=.56+pull*.62+.03*Math.sin(t*3)
 ctx.scale(zoom,zoom)
 ctx.globalAlpha=.25+pull*.48
 ctx.fillStyle='#021e21'
 ctx.beginPath();ctx.moveTo(-71,0)
 ctx.quadraticCurveTo(-20,-49,62,-28)
 ctx.quadraticCurveTo(106,-13,103,5)
 ctx.quadraticCurveTo(90,40,12,32)
 ctx.quadraticCurveTo(-40,29,-71,9)
 const swish=15*Math.sin(t*5)
 ctx.lineTo(-123,39+swish);ctx.lineTo(-108,swish);ctx.lineTo(-125,-32+swish)
 ctx.closePath();ctx.fill()
 ctx.beginPath();ctx.moveTo(-22,-20);ctx.lineTo(-43,-51);ctx.lineTo(25,-22);ctx.fill()
 ctx.restore()
 for(let i=0;i<4;i++){
  const u=(t*.85+i*.25)%1
  ctx.globalAlpha=(1-u)*.94
  ctx.strokeStyle='#d4fffc';ctx.lineWidth=2
  ctx.beginPath();ctx.ellipse(x,water,14+u*(58+pull*57),4+u*(13+pull*18),0,0,Math.PI*2);ctx.stroke()
 }
 ctx.globalAlpha=1
 // Quadratic rod with a tapered bamboo shaft.
 const ctrlX=305+25*bend,ctrlY=water+12-159*bend*scale
 ctx.save();ctx.lineCap='round'
 for(let i=0;i<16;i++){
  const a=i/16,b=(i+1)/16
  const at=(s,p,c,q)=>(1-s)*(1-s)*p+2*s*(1-s)*c+s*s*q
  ctx.beginPath()
  ctx.moveTo(at(a,338,ctrlX,tipX),at(a,ch+10,ctrlY,tipY))
  ctx.lineTo(at(b,338,ctrlX,tipX),at(b,ch+10,ctrlY,tipY))
  ctx.lineWidth=16-11*a;ctx.strokeStyle='#39200d';ctx.stroke()
  ctx.lineWidth-=3;ctx.strokeStyle=i%4===3?'#915221':'#eaa347';ctx.stroke()
  ctx.lineWidth=1.4;ctx.strokeStyle='#ffdfa3';ctx.stroke()
 }
 ctx.restore()
 ctx.lineWidth=1.9;ctx.strokeStyle='#fff9db'
 ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+x)/2+16*(1-pull),y-32,x,y);ctx.stroke()
 if(!hooked){
  ctx.save();ctx.translate(x,y);ctx.rotate(.1+dip*.24)
  rect(-3,-42,6,30,'#ffdb41',3,'#3b210c')
  rect(-3,-35,6,8,'#e52e10',1)
  rect(-10,-22,20,28,'#fff5d6',10,'#3c1906')
  rect(-10,-22,20,16,'#ff391a',8)
  ctx.restore()
  const arrowY=water-56+5*Math.sin(t*6)
  ctx.beginPath();ctx.moveTo(x-11,arrowY-9);ctx.lineTo(x,arrowY);ctx.lineTo(x+11,arrowY-9)
  ctx.lineWidth=8;ctx.strokeStyle='#642608';ctx.stroke();ctx.lineWidth=5;ctx.strokeStyle='#ffdd45';ctx.stroke()
 }else{
  for(let i=0;i<38;i++){
   const u=age*(1.25+i%5*.15)
   if(u>=1)continue
   ctx.globalAlpha=1-u*u
   const vx=(i%2?1:-1)*(25+(i*19)%93)
   ctx.fillStyle=i%3?'#c2faff':'#fff'
   ctx.beginPath();ctx.ellipse(x+vx*u,water-(60+i%7*8)*4*u*(1-u),2+i%3,5+i%5,vx*.008,0,Math.PI*2);ctx.fill()
  }
  ctx.globalAlpha=1
 }
 const by=bottom-79,w=width(by,53),msg=hooked?(hooked.progress>=65?'快点下方按钮收线！':'上钩了！别让它跑了！'):'浮漂沉了，快提竿！'
 const yy=by-53
 ctx.font='bold 21px '+app.font;ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#251407'
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(msg,180,yy,w)
 text(msg,180,yy,21,'#ffed88',w)
 btn(hooked?'继续拉鱼  ·  '+Math.round(hooked.progress)+'%':'点一下提竿',180,by,w,49,carryCatch,hooked?'#ba5016':'#ff6814',19)
 nextSpotButton(0,bottom-24,width(bottom-24,46))
}

// Each opening uses the actual level. Only the first action starts its clock.
let previewIndex=0, playing=false, belly=0, impact=0
function choosePreview(i){
 previewIndex=i;trial=true;playing=false;hooked=null
 reset();effectTime=0;belly=impact=0
 app.store.spot=null;app.store.line=null
 if(!i)return
 mode=modes[i];begin()
 if(i===2){
  spawnCaneEnemy()
  Object.assign(caneEnemies[0],{y:.493,lane:1})
  caneSpawnTimer=.65
 }else if(i===3){
  dogFalls.push({x:.26,y:.502,vy:.47,rot:0,hazard:false,tpl:DOG_FEASTS[1]})
  dogSpawnTimer=.82
 }else if(i===4)feastOrder=[{dishIdx:0,served:false}]
}
function previewBar(top,width){
 const left=180-width(top+22,44)/2
 btn('全村地图',left+42,top+21,84,36,()=>{trial=false;reset();app.store.line=null;playing=false},'#275244',14)
 btn('换玩法  '+(previewIndex+1)+'/5',180,top+21,110,36,()=>choosePreview((previewIndex+1)%5),'#854113',14)
 btn(muted?'静音':'音效',360-left-29,top+21,58,36,toggleSound,'#4c311c',13)
}
function previewAction(i){
 if(state==='GAMEOVER')return
 if(previewIndex===4&&i<0)return
 playing=true
 switch(previewIndex){
 case 1:handleYardTap(180,ch*.45);break
 case 2:throwBucketLane(i);break
 case 3:dogTargetX=i?.74:.26;break
 case 4:serveFeastDish(i);break
 }
}
// Pass the live round only on the explicit detail action; a cold entry opens the map.
function enterFull(){
 if(state==='GAMEOVER')return
 app.store.resume=()=>{feed=false;trial=false;playing=false;return scene}
 return 'enter-detail'
}
function plate(x,y,r){
 ctx.save();ctx.translate(x,y)
 for(const [f,c] of [[1,'#acb8bf'],[.93,'#fff9e2'],[.76,'#5f8b9c'],[.69,'#efebda']]){
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,r*f,r*f*.49,0,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
function orderIcons(y,w){
 const order=feastOrder.filter(o=>!o.served)
 if(feastFeverActive>0){rect(180-w/2,y-18,w,36,'#962708',12,gold);text('满汉全席 · 随便上菜！',180,y,16,gold,w-8);return}
 const step=Math.min(w/order.length,170)
 order.forEach((o,i)=>{
  const x=180+(i-(order.length-1)/2)*step,d=FEAST_DISHES[o.dishIdx]
  rect(x-step/2+2,y-20,step-4,40,ink,12,gold)
  drawSprite(d.img,x-step/2+23,y,37,0)
  text(d.shortName.trim(),x+18,y,14,gold,step-50)
 })
}
function kitchenButtons(by,w,fn){
 const step=w/4
 for(let i=0;i<4;i++){
  const d=FEAST_DISHES[i],x=180+(i-1.5)*step
  btn(d.shortName.trim(),x,by,step-4,41,()=>fn(i),'#a12b16',12)
  drawSprite(d.img,x,by-40,45,0)
  hits.push({x,y:by-40,w:step,h:40,fn:()=>fn(i)})
 }
}
const routeTips=['等浮漂下沉，连点拉出塘底大货','连点出枪，扎穿七层钢板和星河','看准跑道，甩铁桶砸飞偷蔗贼','左右移动接硬菜，躲开体检单','看图上菜，连开三桌解锁满汉全席']
function switchSpot(next){
 cancelPress()
 hits=[]
 if(trial)choosePreview(next)
 else{mode=modes[next];begin()}
}
function nextSpotButton(idx,y,w){
 const next=(idx+1)%modes.length
 btn('切换下一景点 · '+names[next]+'  ›',180,y,w,44,()=>switchSpot(next),'#11665d',15)
}
function routeResult(top,bottom,width){
 const idx=modes.indexOf(mode),next=(idx+1)%modes.length
 const icons=[POND_POOL[4].img,SPEAR_SRC,BUCKET_SRC,YELLOWDOG_SRC,FEAST_DISHES[0].img]
 const y=(top+bottom)/2, h=Math.min(368,bottom-top-8)
 const w=width(y,h), left=180-w/2, scale=Math.min(1,h/360)
 const row=offset=>y+offset*scale
 const pad=14, inner=w-2*pad
 rect(0,0,cw,ch,'rgba(12,8,3,.46)',0)
 rect(left,y-h/2,w,h,'#271910',20,gold)
 text(ui.resTitle,180,row(-151),19,gold,inner)
 text(ui.resCountLabel+'  '+ui.resCount,180,row(-122),14,'#fff5dd',inner)
 text('战力  '+ui.resScore,180,row(-91),23,'#ffcc54',inner)
 text(ui.resRank,180,row(-63),13,'#fff2d2',inner)
 rect(left+pad,row(-42),inner,1,'#98683c',0)
 const step=inner/5
 for(let i=0;i<5;i++){
  const px=180+(i-2)*step
  if(i===next)rect(px-step*.45,row(-28),step*.9,50*scale,'#794216',10,gold)
  drawSprite(icons[i],px,row(-8),Math.min(36*scale,step*.84),0)
  text(['鱼塘','练武','甘蔗','大黄','大席'][i],px,row(14),11,i===next?gold:'#f1e5d3',step-4)
 }
 text(routeTips[next],180,row(46),14,'#fff0ca',inner)
 const move=()=>switchSpot(next)
 btn((next===0?'再逛一圈 · ':'下一站 · ')+names[next]+'  ›',180,row(86),inner,48*scale,move,'#e3560c',18)
 const half=(inner-10)/2
 btn('回地图',180-(half+10)/2,row(143),half,40*scale,()=>{trial=false;playing=false;cancelPress();reset()},'#554638',14)
 btn('再玩一次',180+(half+10)/2,row(143),half,40*scale,()=>{cancelPress();if(trial)choosePreview(idx);else begin()},'#554638',14)
}

function shortScene(dt,top,bottom,width){
 const idx=previewIndex
 render(dt)
 previewBar(top,width)
 const head=top+70,w=width(head,46)
 const prompts=['','这块钢板，几枪能穿？','谁在偷我家甘蔗？','大黄，接住这条鲲！','第一桌就要吃青龙？']
 const status=['','第 '+(yardLayerIdx+1)+' / 7 层   ·   '+Math.ceil(yardHp)+' / '+yardMaxHp,
 caneFeverActive>0?'金桶横扫三路！':'已击飞 '+sessionRecords.length+' 个   ·   连击 '+caneCombo,
 '大黄 Lv.'+dogLevel+'   ·   接住 '+dogCaughtCount+' 盘',
 '第 '+(feastServedGuests+1)+' 桌   ·   连上 '+feastCombo+' 道']
 rect(180-w/2,head-20,w,40,ink,14,gold)
 text(playing?status[idx]:prompts[idx],180,head,playing?17:19,gold,w-12)
 if(idx===4)orderIcons(head+49,width(head+49,42))
 const by=bottom-127,bw=width(by,50)
 const labels=[[],[unitBoostActive>0?'五倍贯穿 · 连点出枪':'连点出枪！'],['砸左路','砸中路','砸右路'],['向左接','向右接']]
 if(idx===4)kitchenButtons(by,bw,previewAction)
 else{
 const count=labels[idx].length,step=bw/count
 labels[idx].forEach((t,i)=>btn(t,180+(i-(count-1)/2)*step,by,step-5,44,()=>previewAction(i),colors[idx],count===3?14:17))
 }
 if(idx===1&&unitBoostShow>0)btn('点亮枪尖 · 五倍伤害',180,by-50,bw-10,42,boost,'#8341b5')
 if(idx===2&&!playing){
  rect(106,by-56,148,26,ink,12)
  text('点中间跑道甩铁桶',180,by-43,15,'#fff6ae',144)
 }
 if(idx===3&&!playing){
  const h=ch*.35
  text('▼',cw*.26,h+Math.sin(globalTime*5)*4,20,gold,42)
 }
 if(idx===4&&feastChompTimer>0&&feastCombo>=2){
  const dy=Math.sin(feastChompTimer*34)*3
  rect(107,head+81+dy,146,28,'#8a2513',12,gold)
  text('下一桌催菜啦！',180,head+95+dy,14,'#fff3af',138)
 }
 btn(playing?'继续挑战  ·  '+Math.ceil(timeLeft)+'秒':'进入'+names[idx],180,bottom-75,width(bottom-75,46),44,enterFull,'#98431b',16)
 nextSpotButton(idx,bottom-24,width(bottom-24,46))
}
function dogSprite(x,y,size,rot){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot)
 const swell=Math.sin(belly*Math.PI)*.15
 ctx.scale(1+swell,1-.32*swell)
 drawSprite(YELLOWDOG_SRC,0,0,size,0)
 if(belly>.34){
  const mouth=size*.041*Math.sin((belly-.34)*Math.PI/.66)
  ctx.fillStyle='#391718';ctx.beginPath();ctx.ellipse(-size*.009,-size*.19,size*.049,mouth,0,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#ff8578';ctx.beginPath();ctx.ellipse(-size*.009,-size*.19+mouth*.49,size*.025,mouth*.36,0,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
function goldTrail(x,y,p){
 ctx.save()
 ctx.fillStyle='rgba(255,192,27,.46)'
 ctx.beginPath();ctx.moveTo(x-38,y);ctx.lineTo(x-10,ch*.90);ctx.lineTo(x+10,ch*.90);ctx.lineTo(x+38,y);ctx.fill()
 ctx.strokeStyle='#ffe654';ctx.lineWidth=5
 ctx.beginPath();ctx.arc(x,y,48-p*13,0,Math.PI*2);ctx.stroke()
 ctx.restore()
}
function chargeTip(x,y){
 ctx.save();ctx.translate(x,y);ctx.rotate(globalTime*3)
 for(let j=0;j<8;j++){
 ctx.rotate(Math.PI/4)
 ctx.fillStyle=j%2?'#ffaf26':'#fffbb9'
 ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(0,22+12*Math.sin(globalTime*12+j));ctx.lineTo(4,0);ctx.fill()
 }
 ctx.restore()
}

let effectTime=0
function paint(dt){
 hits=[];ch=app.H
 const top=Math.max(8,app.safe.top+5),bottom=Math.min(ch-8,app.safe.bottom-(feed?26:6)),mid=(top+bottom)/2
 const width=(y,h)=>Math.max(100,Math.min(338,app.centeredBand(y-h/2,y+h/2).width-12))
 const w=width(mid,Math.min(320,bottom-top)),x=180-w/2
 if(state==='GAMEOVER'){
  drawCoverBg([pondBgImg,yardBgImg,caneBgImg,dogBgImg,feastBgImg][modes.indexOf(mode)])
  routeResult(top,bottom,width)
  return
 }
 if(trial){if(previewIndex)shortScene(dt,top,bottom,width);else trialScreen(top,bottom,width);return}
 const idx=modes.indexOf(mode)
 if(mode==='MAP')drawCoverBg(mapImg)
 else if(state==='INTRO')drawCoverBg([pondBgImg,yardBgImg,caneBgImg,dogBgImg,feastBgImg][idx])
 else render(dt)
 if(dex){
 rect(0,0,360,ch,'rgba(13,12,9,.83)',0)
 const gap=Math.min(71,(bottom-top-118)/5)
 text('村中奇物  '+unlockedIds.size+' / '+ALL_DEX.length,180,top+21,20,gold)
 if(selected){
 drawSprite(selected.img,180,mid-95,114,0)
 text(selected.rarity+'  '+selected.name,180,mid-18,18,gold,w)
 text(selected.weightLabel,180,mid+8,13,'white',w)
 wrap(selected.desc,mid+38,w)
 btn('回到图鉴',180,bottom-23,145,43,()=>selected=null)
 }else{
 ALL_DEX.slice(page*5,page*5+5).forEach((item,i)=>{
 const y=top+55+gap*(i+.5),found=unlockedIds.has(item.id)
 btn(found?item.name:item.spot+' · 未发现',180,y,w,gap-5,()=>{if(found)selected=item},found?'#784821':'#353135',14)
 if(found)drawSprite(item.img,x+24,y,35,0)
 })
 const a=width(bottom-24,46)/3
 btn('上一页',180-a,bottom-24,a-5,42,()=>page=(page+4)%5)
 btn('关闭 '+(page+1)+'/5',180,bottom-24,a-5,42,()=>dex=false)
 btn('下一页',180+a,bottom-24,a-5,42,()=>page=(page+1)%5)
 }
 return
 }
 {
 const a=width(top+22,44),l=180-a/2
 if(idx<0){rect(l,top+2,Math.min(142,a-153),38,ink,11);text('吴家村 · 全村探险',l+Math.min(142,a-153)/2,top+21,15,gold,Math.min(130,a-165))}
 else btn('地图',l+31,top+21,62,38,reset,'#533626',13)
 btn('图鉴 '+unlockedIds.size,l+a-105,top+21,72,38,()=>{dex=true;drag=false;dogMoveDir=0},'#554529',13)
 btn(muted?'静音':'音效',l+a-33,top+21,60,38,toggleSound,'#463725',13)
 if(idx>=0&&state!=='INTRO'){
 rect(l+65,top+2,a-210,38,ink)
 text(timeLeft.toFixed(1)+' 秒',l+65+(a-210)/2,top+13,14,timeLeft<5?'#ff7961':'white',a-213)
 text('战力 '+formatPower(score),l+65+(a-210)/2,top+30,11,gold,a-213)
 }
 }
 if(idx<0){
 openingMap(top,bottom,width,i=>{mode=modes[i];state='INTRO';sfxTap()})
 return
 }
 if(state==='REVEAL'){
 const panelW=width(mid,360),inner=panelW-30
 const lines=Math.ceil(currentCatch.desc.length/Math.max(1,Math.floor((panelW-22)/14)))
 const half=Math.min((bottom-top-8)/2,Math.max(176,148+lines*10))
 const y=mid-half,lower=mid+half-35
 rect(180-panelW/2,y,panelW,half*2,ink,18,gold)
 text(currentCatch.name,180,y+27,20,gold,panelW-16)
 const art=Math.min(76,Math.max(35,half*2-205-lines*20))
 drawSprite(currentCatch.img,180,y+44+art/2,art,0)
 text(currentCatch.rarity+'  战力 +'+formatPower(currentCatch.power),180,y+art+61,16,gold,inner)
 wrap(currentCatch.desc,y+art+86,panelW-22)
 btn('继续钓鱼',180,lower-53,inner,46,dismissPondReveal)
 nextSpotButton(idx,lower,inner)
 return
 }
 if(state==='INTRO'){
 rect(x,mid-142,w,284,ink,18,gold)
 text(names[idx],180,mid-110,20,gold,w-16)
 const item=[POND_POOL[4],YARD_LAYERS[0],CANE_THIEVES[0],DOG_FEASTS[0],FEAST_DISHES[0]][idx]
 drawSprite(item.img,180,mid-51,76,0)
 text('限时 '+(idx?35:40)+' 秒',180,mid+5,16,gold,w-20)
 wrap(tips[idx],mid+30,w-22)
 if(feed)btn('开始挑战',180,mid+107,w-30,46,()=>{app.store.spot=mode;return 'enter-detail'})
 else btn('开始挑战',180,mid+107,w-30,46,begin)
 return
 }
 const y=top+48,a=width(y+33,66)
 rect(180-a/2,y,a,63,ink,12)
 const label=mode==='FEAST'?feastGuest.name+'  点单':mode==='POND'&&state!=='FIGHTING'?'村口鱼塘':ui.barLabel
 text(label,180,y+15,14,gold,a-10)
 text(mode==='FEAST'?feastOrder.map(o=>o.served?'已上菜':FEAST_DISHES[o.dishIdx].shortName).join('  '):mode==='POND'&&state!=='FIGHTING'?'等浮漂下沉，再点提竿':ui.barPct+'   连击 '+[tapCombo,tapCombo,caneCombo,dogCombo,feastCombo][idx],180,y+36,14,'white',a-12)
 rect(190-a/2,y+50,a-20,7,'#4e4335',4)
 if(parseFloat(meter)>0)rect(190-a/2,y+50,(a-20)*Math.min(1,parseFloat(meter)/100),7,'#ffae30',4)
 if(mode==='FEAST')orderIcons(y+90,width(y+90,42))
 const by=bottom-26,bw=Math.min(285,width(by,54))
 if(idx===4)kitchenButtons(by,bw,serveFeastDish)
 else if(idx<2){
 const t=idx===1?(unitBoostActive>0?'五倍伤害 · 连点出枪':'连点出枪！'):({IDLE:'重新甩竿',BITING:'咬钩了！快提竿',FIGHTING:'连续点击拉鱼',LANDING:'大货上岸',CASTING:'甩竿中'}[state]||'等待咬钩…')
 btn(t,180,by,bw,51,()=>act(180,by),state==='BITING'?'#089857':'#ef5b10',18)
 if(idx===1&&unitBoostShow>0)btn('点我开启五倍伤害',180,by-55,width(by-55,44),43,boost,'#7841ce')
 }else{
 const list=idx===2?['左路','中路','右路']:['向左移动','向右移动']
 const step=bw/list.length
 list.forEach((t,i)=>btn(t,180-bw/2+step*(i+.5),by,step-4,51,()=>{if(idx===2)throwBucketLane(i);else if(idx===3)dogMoveDir=i?1:-1;else serveFeastDish(i)},colors[idx],idx===4?12:16))
 }
 if(toastTimer>0||stageBannerTimer>0){
 const p=y+(idx===4?137:84),b=width(p,34)
 rect(180-b/2,p-16,b,32,ink)
 text(toastTimer>0?ui.toast:ui.stageVfxBanner,180,p,13,gold,b-12)
 }
}
function act(x,y){

 if(mode==='YARD')handleYardTap(x,y)
 if(mode==='POND')handlePondTap(x,y)
 if(mode==='CANE')throwBucketLane(Math.min(2,Math.max(0,Math.floor(x/120))))
 if(mode==='DOG'){drag=true;dogTargetX=Math.max(.14,Math.min(.86,x/360))}
}
function cancelPress(){pressStart=null;drag=false;dogMoveDir=0}
const scene={
 isPainted(){return backgroundPainted||performance.now()-firstPaintAt>=1200},
 pauseEffects:stopEffects,
 interruptSound(value){interrupted=value;if(value)stopEffects()},
 mount(host){app=host;ch=app.H;firstPaintAt=performance.now();audioPrepared=false;interrupted=false;if(!feed&&previewIndex)return;reset();muted=!!app.store?.muted;if(feed&&opening)choosePreview(opening);else startFromFeed()},
 unmount(){backdrop?.dispose();backdrop=null;source=null;gradients.clear();cancelPress();releaseEffects();app=null},
 cancelPress,onLayout(){source=null;gradients.clear();app.invalidate()},
 update(dt){if(trial&&!previewIndex){globalTime+=dt;if(hooked)liftAge+=dt;return true}
 if(trial&&!playing){globalTime+=dt;return true}
 if(dex)return false
 if(mode==='MAP'){globalTime+=dt;return true}
 if(state==='INTRO'||state==='GAMEOVER'||state==='REVEAL')return false
 effectTime+=dt
 advance(dt)
 return true},
 render(context){ctx=context;app.applyDesignTransform(ctx);ctx.save();paint(effectTime);effectTime=0;ctx.restore()
 if(!audioPrepared){audioPrepared=true;prepareVoice(trial&&!previewIndex?1:mode==='POND'?2:mode==='YARD'?3:4)}},
 onPointer(type,p){ app.invalidate();
 if(trial){
  if(type==='pointerdown'){pressStart=app.isPointInteractive(p)?{x:p.x,y:p.y}:null;return}
  if(!pressStart)return
  if(type==='pointercancel'||Math.hypot(p.x-pressStart.x,p.y-pressStart.y)>12){pressStart=null;return}
  if(type!=='pointerup')return
  pressStart=null
  if(!app.isPointInteractive(p))return
  const hit=hits.find(h=>Math.abs(h.x-p.x)<=h.w/2&&Math.abs(h.y-p.y)<=h.h/2)
  if(hit)return hit.fn()
  if(state==='GAMEOVER')return
  if(previewIndex){
   if(previewIndex===1)previewAction(0)
   if(previewIndex===2)previewAction(Math.min(2,Math.floor(p.x/120)))
   if(previewIndex===3)previewAction(p.x<180?0:1)
   return
  }
  lift();return
 }
 if(type==='pointerup'||type==='pointercancel'){cancelPress();return}
 if(type==='pointermove'){if(drag)act(p.x,p.y);return}
 if(!app.isPointInteractive(p))return
 for(let i=hits.length-1;i>=0;i--){const h=hits[i];if(Math.abs(h.x-p.x)<=h.w/2&&Math.abs(h.y-p.y)<=h.h/2)return h.fn()}
 if(!dex&&mode!=='MAP'&&state!=='INTRO'&&state!=='GAMEOVER'&&state!=='REVEAL')act(p.x,p.y)
 }
}

return scene
}
