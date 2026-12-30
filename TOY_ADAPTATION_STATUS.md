# B站 Toy 适配与佩恩配音修复 — 任务交接状态

> 规范依据：[docs/bilibili-toy-sdk.md](./docs/bilibili-toy-sdk.md)（完整版 B站 Toy JS SDK 能力清单）

## 1. 任务目标

1. 将仓库内 3 款游戏适配优化为 **3 个独立可上传的 B站 Toy ZIP 包**，同时保持原有 5 款游戏的 `pocket-arcade` 双语合集完好可玩：
   - 切苹果：`games/apple` → `dist-toy/mad-apple-toy.zip`
   - 佩恩（神罗天征）：`games/storm` → `dist-toy/shinra-tensei-toy.zip`
   - 摸凹猫：`games/cat` → `dist-toy/no-pets-toy.zip`
2. 需接入的 B站 Toy JS SDK 能力：
   - **安全区适配与打包合规**：`getContainerState` / `onContainerChange` / `setContainerMode` / `onPageClose`；`<head>` 引入 `//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js`；纯相对路径；无外站字体、外链、非白名单后缀或 `.map`。
   - **排行榜**：`submitScore` / `getRankInfo`→`getRankList` 降级 / `getMyRank`（本地去重、`307044` 指数退避、3 秒缓存）。各游戏独立榜位规划：
     - 切苹果：`board 1~3` 对应 普通 / 困难 / 极限 难度（分数 = 剩余果肉百分比 × 10，整数）
     - 佩恩：`board 1` = 存活时长（0.1 秒单位）；`board 2` = 弹飞次数
     - 摸凹猫：`board 1` = 撸猫大师综合分；`board 2` = 倔强逗猫躲闪次数
   - **分享与二维码**：`share` / `getQrCode` / `sharePicture`（≤2MB）/ `saveImageToAlbum` + Web `<a download>` 回退，以及三款游戏各自的高清战绩海报。
3. **修复佩恩（`games/storm`）技能配音只播「神罗」就截断的 Bug**。

## 2. 当前已完成状态（截至本次提交）

- **`games/storm/main.js`**（核心修复已落地，待完成下方第 3.1 节 4 个收尾小项）：
  - 核实 `games/storm/assets/7.mp3` 音频本身完整（2.194s，“神羅 → 天征！！”）。
  - 定位截断根因：原 `speakLine` 中 `elapsedMs < captionEnd - 1200` 在约 1.1s 后放行敌方忍术配音调用 `currentVoice.destroy()` 掐断了「天征」，且 `jutsu_rasen` / `rice_opening` / 波次语音等 `force = true` 也会中途打断。
  - 已新增独立预加载 `shinraVoice` 通道（`stopCurrentVoice` / `stopShinraVoice` / `isShinraVoiceLocked` / `ensureShinraVoice` / `playShinraVoice`），为 `VOICE_DATA` 全部 37 条语音补齐真实 MP3 时长与优先级，移除 `- 1200` 提前截断逻辑，`resetMatch()` 与 `triggerShinraTensei()` 已更新。
- **`shared/douyin-web-sdk.js`**：
  - 音频元素补充 `preload = 'auto'`，减少起播解码延迟。
  - `webSafeSnapshot` / `webArea`（`onSafeAreaChange`、`offSafeAreaChange`、`watchSafeArea`）已接入 `window.ToyBridge` 安全区回调（非 Toy 环境默认 0 inset，不影响原合集）。
- **`shared/toy-bridge.js`**（新增）：
  - 完整封装 B站 Toy JS SDK 桥接层：能力探测缓存、`init`（安全区 CSS 变量 + 容器状态/方向/沉浸/`onPageClose`）、`submitScore`（去重 + `307044` 退避）、`getRankBoard`（`getRankInfo`→`getRankList` 降级 + 3s TTL 缓存）、`getMyRank`、`ensureBase64Under2MB`、`getQrCode`、`share`、`sharePicture`、`savePoster`（App 相册 / Web `<a download>`）。
- **`shared/toy-ui.css`、`shared/toy-ui.js`**（新增）：
  - 无外站字体的安全区悬浮栏、排行榜弹窗、战绩海报/二维码分享弹窗、Toast 提示，支持中英双语切换。
- **`shared/i18n/storm.js`**：
  - 已补充 `'连续两次弹飞并抽中此姿势'`、`'点海报隐藏按钮 · 或一键保存/分享'`、`'保存 / 分享'` 的英文条目。
- **`docs/bilibili-toy-sdk.md`**（新增）：
  - 已完整保存 B站 Toy JS SDK 能力清单文档。
- 以上 JS 文件均已通过 `node --check` 语法校验。

## 3. 待在本地继续完成的任务清单

### 3.1 `games/storm/main.js` 收尾小项
1. `speakLine('jutsu_rasen', true)`（约 L1097）改为 `speakLine('jutsu_rasen', false)`。
2. 合围齐射提示 `y: 162`（约 L1247）改为 `y: layout().top + 150`，避免压到 `safeArea.top`。
3. 图鉴文案 `'在详情连续两次弹飞并抽中此姿势'`（约 L3127）改为 `'连续两次弹飞并抽中此姿势'`。
4. `pointerdown`（约 L3358）改为先查找 `control`，再调用 `beginRoundAudio(control?.action === triggerShinraTensei)`，避免首次点击技能按钮时先起播 `rice_opening`；头像点击触发语音处（约 L3243）可按需传第 3 参数 `override = true`。

### 3.2 将 `ToyBridge` 与 `ToyUI` 接入 3 款游戏
- **`games/apple`**：
  - `index.html`：引入 `../../shared/toy-ui.css`、`toy-bridge.js`、`toy-ui.js`；用 `#stage` 容器包裹 `<canvas>` 并基于 `--safe-top/right/bottom/left` 适配留白。
  - `game.js`：弹窗打开时屏蔽 pointer/keydown；`mode === 'won'`（非练习局）上报 `board = difficulty + 1`、分数 `Math.round(remain * 10)` 与 `scoreNote`；挂载 `ToyUI`（榜位 1~3、高清战绩海报、结算/准备页悬浮栏显示与隐藏）。
- **`games/storm`**：
  - `index.html`：在 `douyin-web-sdk.js` **之前**引入 `toy-ui.css`、`toy-bridge.js`、`toy-ui.js`。
  - `main.js`：弹窗打开时屏蔽 pointerdown；初始化 `ToyBridge.init({ gameId: 'storm', orientation: 'portrait', immersive: true, onPageClose: stopAudio })`；`triggerGameOver()` 上报 `board 1`（存活时长 0.1s 单位）与 `board 2`（弹飞次数）；挂载 `ToyUI`（复古扛米战报海报）；`drawPoster()` 非纯净模式新增「保存 / 分享」按钮。
- **`games/cat`**：
  - `index.html`：在 `douyin-web-sdk.js` **之前**引入 `toy-ui.css`、`toy-bridge.js`、`toy-ui.js`。
  - `session.js`：新增 `captureFrame()`（同步 `ball(game); env.render();` 后立即 `canvas.toDataURL('image/jpeg', 0.9)`），并在关键里程碑（结局解锁 / 老吴现身 / 图鉴满 / 切猫与重开）回调 `io.onMilestone`。
  - `main.js`：弹窗打开时屏蔽输入并暂停游戏；持久化本地最佳战绩（`arcade_cat_toy_stats_v1`）；挂载 `ToyUI`（浅色暖白鼠尾草主题、榜位 1~2、3D 猫咪纪念海报、竖屏 `cat-portrait` / 横屏 `bottom-right` 避让，交流演出与图鉴打开时隐藏悬浮栏）。

### 3.3 打包脚本与忽略配置
- 新增 `scripts/build-toy-zips.mjs`，并在 `package.json` 增加 `"build:toy": "node scripts/build-toy-zips.mjs"`：
  - 复制各游戏目录及必需 `shared/` 文件到 `dist-toy/<id>/`（不含 `.DS_Store`、`.map`、`.git`）。
  - 在 `dist-toy/<id>/index.html` 的 `<head>` 注入 `<script src="//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"></script>`，并将 `../../shared/` 改写为 `./shared/`。
  - 从 `dist-toy/<id>/` 内部打标准 `.zip`（保证 `index.html` 在根目录），并做自动化合规校验：`unzip -t`、后缀白名单、禁止文件（`node_modules`/`.git`/`.map`/`server.js`/`package.json`/`Procfile`）、文件总数 < 2000、扫描禁止外站字体 / `window.open` / `target="_blank"` / `../../`。
- 新建 `.gitignore` 忽略 `dist-toy/`、`node_modules/`、`.DS_Store`、`*.log`；在 `.gcloudignore` 追加 `dist-toy` 与 `dist-toy/**`。

### 3.4 本地实测清单
1. 佩恩：`assets/7.mp3` 播放时监控 `HTMLAudioElement.prototype.pause/play`，确认释放「神罗天征」后约 2.19s 完整播完，不被螺旋手里剑、豪火球、一袋米定时语音截断。
2. 模拟 `window.toy`（含 `safeArea: { top: 88, bottom: 34 }`）在 `390×844` 视口分别测试 3 款独立包：检查 HUD/胶囊/底部无遮挡、无报错。
3. 排行榜弹窗：验证榜位/周期 Tab、`scoreNote`、`myRank`、`getRankInfo` 抛 `unsupported` 自动降级 `getRankList`、以及 `307044` 限流提示。
4. 分享/海报弹窗：验证 3 款游戏海报均非空白（含 WebGL 3D 猫）、base64 < 2MB、二维码显示、`saveImageToAlbum` / `sharePicture` / `share` 参数正确。
5. 回归原合集 `index.html`（无 `window.toy` 环境）：验证三款游戏内嵌游玩与中英切换正常。

## 4. 关键避坑备忘

- `shinraVoice.stop()` 在 `douyin-web-sdk.js` 中会同步派发 `dystop`，务必先调用 `sound.stop()`，再设置 `shinraVoiceActive = true` 和 `sound.play()`。
- `games/cat` 的 WebGL 上下文 `preserveDrawingBuffer` 为 `false`，截图必须在同一 JS turn 内先同步调用 `env.render()`，再立刻 `canvas.toDataURL(...)`。
- `games/storm/index.html` 与 `games/cat/index.html` 必须让 `toy-bridge.js` **先于** `douyin-web-sdk.js` 加载，以确保 `webArea` 自动挂接安全区监听。
- 独立 ZIP 内严禁外站字体、`target="_blank"`、`window.open`、`../../` 越界路径与 `.map` 文件。
- 本仓库无现成 B站 SDK CLI 二进制；上传与真机预览需按 B站 Toy 开发者后台流程上传生成的 `.zip` 包完成（详见 `docs/bilibili-toy-sdk.md`）。
