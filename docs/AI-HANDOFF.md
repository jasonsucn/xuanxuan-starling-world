# 《萱萱的星灵世界》AI 接手与扩展指南

> 面向：第一次接手本仓库的 AI 编码助手 / 人类开发者。读完这一份文档，你应当能直接跑起来、定位任意功能、独立扩展星灵/地图/题库/技能/建筑而不破坏既有验收。
>
> 当前基线：**v0.3.0-open**（开放世界重构 + 第二至七轮试玩修订，2026-12-26）｜存档 `schemaVersion = 3`｜**15 个测试文件 / 203 项单测通过**｜**189 项生产 E2E（含离线）通过**｜PWA 预缓存 84 条。
>
> 文档优先级：本文件（工程/扩展/交接）＞ `README.md`（运行、功能、测试状态）＞ `docs/open-world-redesign.md`（设计）＞ `docs/decisions-v0.7-open.md`（决策与排障历史）＞ `docs/open-world-acceptance.md`（验收证据）＞ M0/M1 旧文档（历史）。旧 `docs/model-manifest-guide.md` 描述的是已归档的 M1 线性版 `rongrong-meadow/model-manifest.json`，当前运行时是 `xingya-open/model-manifest.json`，路径以本文件为准。

---

## 0. 60 秒速览（TL;DR）

- **是什么**：面向 4 岁孩子的中文像素风开放世界收集 RPG《萱萱的星灵世界》。全代码生成像素美术（**严禁 AI 生图**）；Phaser 3 只画 canvas 场景（世界/角色/战斗特效），**HUD、按钮、答题、图鉴、家长中心是 DOM**，由 `src/main.ts` 里的 `GameApp` 统一编排。
- **核心循环**：白天在 1600×960 的「星芽世界」自由探索（点击/轻触自动寻路，无虚拟方向键）→ 接近随机刷新的野生星灵 → 回合制切磋（双方 HP、技能、冷却、属性克制；按家长设置需先答题）→ 胜利后答「邀请默契题」→ 捕获/图鉴解锁/可选跟随伙伴 → 傍晚入夜（野生清空、停刷）→ 回晨风镇的家休息 → 晚安 → 下次启动新的一天。
- **当前 10 只星灵**（1 初始 + 9 野生）：芽芽（starter，叶/常见）、露露蜗（露/常见）、绵云咩（露/常见）、铃铃兔（叶/少见）、风铃雀（星/少见）、星灯鸮（星/少见）、星泡鱼（露/少见）、星尾狐（焰/稀有）、栗栗猬（叶/稀有）、星角鹿（星/传说）。扩展新星灵主要只需 **JSON + model-manifest + PNG**。
- **6 个关键纯逻辑模块**（在 `src/open/`，不依赖 Phaser，单测直接 import）：`rules.ts`（属性/稀有度/数值）、`catalog.ts`+`registry.ts`（内容自动注册/校验）、`collision.ts`（碰撞/寻路/回家落点）、`spawnManager.ts`（刷新）、`learning.ts`（答题模式/题库混合出题）、`battleEngine.ts`（战斗数值）、`daytime.ts`（昼夜）。
- **主控制器**：`src/main.ts`（`GameApp`，约 700 行）负责屏幕状态机、DOM 事件、答题 UI、战斗回合播放、捕获/升级、图鉴/伙伴、家长中心接线、昼夜计时、自动存档、退出/晚安流程与 QA debug 钩子。
- **必守红线**：4 岁友好（无失败羞辱、大按钮 ≥44px、中文语音提示）；**所有美术必须本地代码生成像素画，不能用 AI 生成图片**；星灵要「不靠文字一眼认出生肖」，不像就重建；不能弱化/删除既有单测与 E2E 断言来“变绿”；不破坏既有存档与离线能力。
- **当前无 Git 仓库**（目录里没有 `.git`），改动前自己做好备份/记录；`node_modules`、`dist` 已存在。

---

## 1. 用户、产品与不可违反的约定

| 项 | 内容 |
|---|---|
| 作品名 | **《萱萱的星灵世界》**（XUANXUAN'S STARLING WORLD）；工作区文件夹 `萱萱的妖精世界` 是历史路径，不是作品名 |
| 用户/受众 | 用户家的孩子「萱萱」，约 4 岁；所有面向孩子的文案用简单、温暖中文；家长负责设置与题库 |
| 平台 | 浏览器（Phaser 3.90 + TS 5 + Vite 7 + vite-plugin-pwa） |
| 数据 | 全部本机保存（IndexedDB → localStorage → memory），无账号、无云端、无网络请求 |
| 美术 | **100% 本地 JS 代码像素生成**（`tools/art/**` → 烘焙 PNG）；**禁止 GPT/AI 图片或外部贴图**；延续 Modern Code-Pixel JRPG 风格（深面青 HUD、暖金、奶油、露水青、柔粉） |
| 星灵识别门槛 | 不依赖文字标签，先看无文字剪影/世界图/战斗两帧能否一眼辨认生物；不能则**重建，不修修补补**；新星灵需评审板（`docs/review-spirits-*.png`）且待用户最终目检 |
| 交互 | 触控/鼠标关键目标 ≥44×44px；不使用虚拟方向键（点击/轻触寻路，键盘 WASD/方向键仅桌面辅助）；答错只是温和鼓励、可重试；无失败羞辱 |
| 当前分工（用户指定） | coder = `gpt-6.1-sol`（用户习惯写作 `gpt-6.1-sol(max)`）负责应用编码/测试/修复；lead 负责 PM/QA/美术/文档。第五轮因 coder 通道连续 `PI_AI_ERROR`，用户明确授权 lead 临时接手编码。**接手前如涉及角色分工，先核实用户最新意图。** |
| 历史轮次 | ①开放世界 8 项 → ②随机门禁/学习模式与答题/点击寻路/技能分色/保存退出/三区域防遮挡 → ③手机横屏轻量化 → ④一键回家 → ⑤战斗题=题库+随机口算混合 → ⑥刷新多样性权重调整。详见第 11 节与 `docs/open-world-acceptance.md`。 |

---

## 2. 快速开始

```powershell
cd "D:\DeepSeek Harness WorkSpace\萱萱的妖精世界\game"
pnpm install                 # 依赖已装可跳过
pnpm dev                     # 开发 http://127.0.0.1:5173/
pnpm dev:lan                 # 局域网开发（0.0.0.0:5173）
pnpm run build               # tsc --noEmit && vite build -> dist/
pnpm run preview             # 生产预览 http://127.0.0.1:4173/
pnpm run preview:lan         # 局域网生产预览（0.0.0.0:4173）
```

- 交付预览常用 **4173** 端口：本机 `http://127.0.0.1:4173/`；同一 Wi-Fi 手机 `http://<电脑WLAN IPv4>:4173/`。WLAN IP 会随 DHCP 变化（历史出现过 `192.168.3.165` / `192.168.152.4`），以 `ipconfig` 当时为准。**不要随手杀掉用户正在用的 4173 预览**；测试请用 4189/5190 等空闲端口，结束后清理自己启动的进程。
- 手机通过 LAN HTTP 可玩，但 **Service Worker/PWA 安装需要安全上下文**（`localhost` 或 HTTPS）；离线验证请用本机 `127.0.0.1:4173` 生产构建。
- E2E/烘焙依赖已有 Playwright：`C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright`（`scripts/e2e-open.mjs` 与 `scripts/bake-art.mjs` 会自动找 `playwright` 或该绝对路径；否则退回本机 Chrome/Edge）。**安装/下载浏览器需用户明确授权**。
- 当前没有后台任务必须常驻；若 4173 没在监听，执行 `pnpm run preview:lan` 即可（先 `pnpm run build` 确保 `dist` 最新）。

### 核心质量门禁（改完必跑）

```powershell
pnpm exec tsc --noEmit
pnpm exec vitest run --reporter=dot          # 当前 15 文件 / 203 项
pnpm run build
# 另开终端/后台：pnpm run preview:lan
node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v7-report.json
```

E2E 参数：第一个 URL 位置参数为 BASE；`--offline` 只对生产预览（non-dev）有意义；`--report=<basename>` 写入 `docs/qa/<basename>`；`--only=<suite名>` 只跑某个 suite；`--no-shots` 不写截图（但 `shot()` 返回 null，部分断言/截图依赖要小心）。报告 `docs/qa/<basename>` 与日志重名会覆盖历史证据，**新改动请用新文件名**（下文示例 `v7`，按实际轮次取）。截图写入 `docs/screenshots/open-*.png`，同名会覆盖旧图，先确认是否要保留历史截图。

---

## 3. 高层架构

```
┌──────────────────────────────── 浏览器 DOM / CSS ────────────────────────────────┐
│ index.html: #title-screen, #hud-explore, #bubble, #hud-battle,                  │
│   #viewport > #game-host(canvas), #deck > #explore-deck(CTA/dock) + #battle-panel│
│   #night-overlay, #rest-overlay, #modal-root/#modal-panel, #toast-root          │
│ 样式：style.css（旧设计令牌/通用弹窗/父中心/标题）→ open.css（开放世界/战斗/图鉴）│
│        → open-layout.css（最后 import：三区域响应式 + 第三轮横屏轻量工具条）        │
└───────────────▲───────────────────────────────────────────────┬──────────────────┘
                │ DOM 事件 / 动态 HTML / CSS class/data-*       │
┌───────────────┴─────────────────────── src/main.ts ───────────┴──────────────────┐
│ GameApp：init → load save/prepareDayOnLaunch → bindUi/createGame/bindGameEvents   │
│  屏幕状态机 screen: 'title' | 'explore' | 'battle'；modals/pause/settings/rest    │
│  onWorldState(open:state) → HUD/气泡/CTA；onExploreAction；startBattle→playRound  │
│  BattleQuizGate 会话；finishBattle/completeVictory；图鉴/伙伴/家长中心；昼夜时钟   │
│  saveNow 串行链；goToSleep/saveAndExit；window.__XX__ QA debug 接口               │
└───────┬───────────────────────────────┬───────────────────────────┬──────────────┘
        │ 创建/控制                       │ 纯函数/数据（无 Phaser）     │ 读写
┌───────▼─────────────────┐   ┌──────────▼──────────────────────┐  ┌─▼───────────────┐
│ Phaser Scenes (480×270) │   │ src/open/* 纯逻辑                 │  │ src/app/*        │
│ OpenBoot: preload manifest│  │ types/rules/registry/catalog     │  │ save/storage     │
│  + collision JSON        │  │ worldData/collision/spawnManager │  │ questions        │
│ OpenWorld: 自由探索/寻路  │  │ learning/battleEngine/daytime    │  │ audio/exit       │
│  SpawnManager/伙伴/相机   │  └──────────┬──────────────────────┘  │ ui/parentCenter  │
│ OpenBattle: 舞台与特效    │             │ 读取                     │                  │
└──────────┬───────────────┘   ┌──────────▼──────────────────────┐  └─▲───────────────┘
           │ 资源加载           │ 内容包 src/content/packs/         │    │ 存档/设置/题库
           └───────────────────│  xingya-open/{spirits/*.json,     │────┘
                                │    model-manifest.json,pack.json} │
                                │  rongrong-meadow/questions/        │
                                │    builtin.json (当前题库数据源)     │
                                └───────────────────────────────────┘
           tools/art/*.js + bake.html ──(Playwright bake-art.mjs)──► public/assets/pixel/**.png + open-world-collision.json
```

### 运行时的三条关键链路

1. **探索帧循环**：`OpenWorldScene.update()` 读取键盘/寻路目标 → 碰撞移动/相机跟随/伙伴 lerp → `computeNear()`（野生星灵/家/店铺医馆）→ 必要时 `emitState(true)` → `game.events.emit('open:state', state)` → `GameApp.onWorldState(state)` 更新 DOM HUD、气泡、CTA 文案并把坐标写回 `save.progress.player`。`SpawnManager.tick` 只在白天、非锁定模态时被场景调用。
2. **战斗链路**：玩家点 CTA（`onExploreAction` → `near.kind==='wild'` → `startBattle(spawn)`）→ `game.scene.pause('OpenWorld')` + `game.scene.start('OpenBattle', data)` → `new BattleEngine(partner, partnerLevel, enemy, spawn.level, {seed})` + `new BattleQuizGate(this.repo, () => this.save.parent)` → DOM `renderBattleCommand()`。点技能 → `onBattleSkillClick(index)`：若 `needsLearningQuiz` 为真则先 `BattleQuizGate.requestSkill` 并 `renderBattleQuiz`（答题，答错只更新提示，不改引擎/回合）→ 答对或免答时 `playBattleRound(index)` → `engine.playerUseSkill(index)` 同步算出 `BattleEvent[]` → 逐个 `playBattleEventVisual`（先场景 Promise 特效、同步 HUD/日志）→ `engine.phase` 未结束则重新渲染指令；`won` 进入 `renderInvite`（默契题答对 → `completeVictory`）；`lost` 在 `finishBattle` 处理（计数+移除野生+playDefeat+结果卡）。
3. **昼夜/存档链路**：`main.ts` 每 250ms `tickDayTimer` 调 `tickDay`；`nightfall` → `onNightfall` → `worldScene.setDayPhase('night')`（清野生视图+`spawner.clearAtNight()`）+ 夜色 DOM + 提示 + 静默保存。夜晚回家确认 → `goToSleep`：`restAtHome` → **先 await saveNow** → `#rest-overlay` 晚安层 → 尝试 `window.close()`，被浏览器阻止则显示「重新睁开眼睛」(reload)。下次 `init()` 的 `prepareDayOnLaunch` 把 `rested` 变 `day+1` 的白天。玩家/伙伴/野生位置与 `near` 通过 Phaser 事件同步；`open:lock` 锁移动（模态时）。

### Phaser 事件（注意：**回调只有一个 payload 参数**，不是 DOM 的 `(event,payload)`）

| 事件 | 发出方 | 接收方 | 说明 |
|---|---|---|---|
| `open:booted` | `OpenBootScene.create`（延迟 0ms） | `GameApp.bindGameEvents` | 资源/动画/碰撞加载完成，标题按钮解锁；必须在 `new Phaser.Game` 之后注册 |
| `open:state` | `OpenWorldScene.emitState` | `GameApp`（仅 `screen==='explore'` 时处理） | `WorldPublicState`：坐标/区域/移动/朝向/near/spawnCount/bubble 屏幕百分比 |
| `open:lock` | `GameApp.updateWorldLock()`（模态开关时） | `OpenWorldScene` | boolean；锁定时停止虚拟输入与自动移动、暂停刷怪 tick；模态关闭恢复 |
| `pause` | Phaser 自身 | `OpenWorldScene` | 场景 pause/resume 时清自动寻路，防战斗返回后继续跑旧路线 |

场景 key：`OpenBoot`、`OpenWorld`、`OpenBattle`。Phaser 配置：`type: Phaser.AUTO`、逻辑 480×270、`pixelArt: true`、`roundPixels: true`、`scale.mode: NONE`、`audio.noAudio: true`（音频走自研 `AudioManager`）、`parent:'game-host'`、场景 `[OpenBoot, OpenWorld, OpenBattle]`。探索在竖屏会被 `applyLayout()` 用 `game.scale.resize(480, round(480*viewportH/viewportW))` 加高逻辑画布（如 480×580/549/734/656）；战斗固定逻辑 480×270，`#game-host` 被设为 16:9 居中。地图相机 `setBounds(0,0,1600,960)`、`setZoom(0.72)`、`startFollow(hero,true,.11,.11)`、`setRoundPixels(true)`。

---

## 4. 目录与文件职责（当前实际）

```
game/
├─ index.html                    单页 DOM 骨架（所有屏幕/弹层/按钮的 id；见 §5.7）
├─ package.json / vite.config.ts / tsconfig.json  脚本、PWA、Vitest(node 环境)
├─ public/
│  ├─ icons/、assets/bgm/tracks/*.mp3|jpg            PWA 图标、10 首 BGM（运行时缓存）
│  └─ assets/pixel/{extra,icons,open}                烘焙 PNG、开放世界图+碰撞 JSON
├─ src/
│  ├─ main.ts                    GameApp（约 700 行）；**核心编排器**；含 window.__XX__
│  ├─ style.css / open.css / open-layout.css        样式分层（import 顺序决定优先级）
│  ├─ open/
│  │  ├─ types.ts                新开放世界全部类型契约
│  │  ├─ rules.ts                元素/稀有度/公式/skillType/SKILL_TYPES
│  │  ├─ catalog.ts              createOpenCatalog 校验 + SPECIES 构建（纯）
│  │  ├─ registry.ts             import.meta.glob 自动注册 + manifest 查询 + 导出
│  │  ├─ worldData.ts            地图/城镇/建筑/刷新区/区域/服务占位的运行时常量
│  │  ├─ collision.ts            CollisionMap、findHomeArrivalPoint、寻路
│  │  ├─ spawnManager.ts         SpawnManager 随机刷新
│  │  ├─ learning.ts             家长门禁、模式判定、pickBattleQuestion、BattleQuizGate
│  │  ├─ battleEngine.ts         BattleEngine/calculateDamage/BattleEvent/XP
│  │  ├─ daytime.ts              昼夜纯函数
│  │  └─ scenes/                 OpenBootScene / OpenWorldScene / OpenBattleScene
│  ├─ app/
│  │  ├─ save.ts                 SaveService/normalizeSave/旧档迁移/备份/导出导入
│  │  ├─ storage.ts              IndexedDB → localStorage → memory 适配
│  │  ├─ questions.ts            QuestionRepository + 随机口算/邀请题生成
│  │  ├─ audio.ts                AudioManager（WebAudio BGM/SFX + speechSynthesis）
│  │  └─ exit.ts                 persistBeforeExit（先保存再尝试关页）
│  ├─ content/
│  │  ├─ types.ts                Settings/SaveState/QuestionRecord/QuestionCategory...
│  │  ├─ defaults.ts             GAME_NAME/SAVE_SCHEMA_VERSION/SAVE_KEY/默认设置/新档
│  │  ├─ modelTypes.ts           ModelManifest/ActorModel 等类型（开放世界版也复用）
│  │  ├─ packs/xingya-open/      ★ 当前运行时内容包：pack.json、model-manifest.json、spirits/*.json
│  │  ├─ packs/rongrong-meadow/  ⚠ 归档 M1 包；但 questions/builtin.json 仍是**当前题库数据源**
│  │  ├─ registry.ts             ⚠ 归档 M1 registry；仍被 questions.ts/parentCenter.ts 用于 BUILTIN_QUESTIONS
│  │  ├─ validation.ts           ⚠ 题库记录/题目包校验（当前题库仍用）
│  │  ├─ spiritCopy.ts           ⚠ 归档 M1 文案
│  │  └─ ...
│  ├─ ui/parentCenter.ts         mountParentCenter(root,deps)（白天时间/学习与模式/题库管理/存档与备份）
│  ├─ game/scenes/*、app/battleSession.ts、app/bus.ts  ⚠ 归档旧 M0/M1 场景/线性战斗（新 main 不 import；旧单测仍测）
├─ tools/
│  ├─ pixel-src/{pixel-core,icons,world}.js          代码像素绘制原语/旧全景/图标
│  └─ art/{spirits-extra.js, spirits-m1.js, spirits-m2.js, world-open.js, bake.html}
├─ scripts/
│  ├─ bake-art.mjs               烘焙全部 PNG/碰撞网格（Playwright 加载 tools/art/bake.html）
│  ├─ e2e-open.mjs               ★ 当前唯一活跃 E2E（约 345 行，189 项、10 视口）
│  ├─ e2e.mjs / e2e-m1.mjs / seed-content.mjs         ⚠ 旧线性 E2E/旧种子脚本，归档，不再作为门禁
├─ tests/                        15 个 .test.ts + open-fixtures.ts（见 §8）
└─ docs/                         文档、旧里程碑、验收、QA 报告、评审板、截图
   ├─ AI-HANDOFF.md              ★ 本文件
   ├─ README/… 见 §10
   └─ qa/*.json|*.log           各轮自动测试证据（保留历史，新改动写新名字）
```

**归档 vs 活跃的细节**：`src/open/**`、`main.ts`、`open.css`、`open-layout.css`、`index.html` 是新开放世界；`src/app/save.ts`、`questions.ts`、`audio.ts`、`storage.ts`、`exit.ts`、`ui/parentCenter.ts`、`content/{types,defaults,modelTypes,validation,registry}` 是共享/仍活跃；`src/game/scenes/**`、`app/battleSession.ts`、`app/bus.ts`、`content/spiritCopy.ts` 以及旧 `tests/{battle,content,models,generator,repository}.test.ts` 属于归档，但**旧单测仍纳入 203 项总数且必须继续通过**（除非经确认正式退役并同步更新测试/文档/脚本）。尤其 **不要删 `content/packs/rongrong-meadow/questions/builtin.json`、`content/registry.ts` 的 BUILTIN_QUESTIONS**——当前家长中心题库与战斗随机题库就读它。

---

## 5. 关键模块 API 与行为

### 5.1 `src/open/types.ts` —— 数据契约

- `ElementId = 'leaf'|'dew'|'ember'|'star'`；`RarityId = 'common'|'uncommon'|'rare'|'legendary'`；`StatKey = 'hp'|'atk'|'def'|'spd'`；`SpawnZoneId = 'meadow'|'lakeside'|'forest'`。
- `OpenSpiritDef { id,no,name,title,rarity,element,model,description,baseStats{hp,atk,def,spd},skills:SkillDef[], starter?, spawn:SpawnRule|null, intro?,captureLine?,faintLine?,modelingNote? }`
- `SkillDef { id,name,element,category:'attack'|'status',power,cooldown,description,effect? }`；`SkillEffect { kind:'heal'|'buff'|'debuff', target:'self'|'foe', stat?:'atk'|'def'|'spd', stages?:1|2, turns?, healRatio? }`
- `WildSpawn { id,speciesId,level,x,y,spawnedAt }`（运行时对象，不持久化）；`CollisionGrid { width,height,tile,cols,rows,blocked:string[],meta? }`
- `WorldNear` / `WorldPublicState`：当前 near 是 `wild` 或 `home` 或 `building(shop|clinic, available:false)` 或 null。**扩展新建筑类型时这里的联合类型/字面量要一起放宽**（见 §7.6）。
- 其他：`RosterEntry {level,xp,captures,capturedAt}`、`OpenDayState {day,phase:'day'|'night'|'rested',startedAt,endsAt}`（在 `content/types.ts`）。

### 5.2 `src/open/rules.ts` —— 规则与数值

- 四属性相克：**叶→露→焰→叶**（攻击方 strongAgainst ×1.5；weakAgainst 对应 ×2/3；`typeMultiplier(attack, defender)`）。**星**对任何属性、被任何属性打均 ×1。属性定义含 name/color/softColor/blurb。
- 稀有度：`common` 常见 ★1 `xpBonus=0`；`uncommon` 少见 ★2 `0.25`；`rare` 稀有 ★3 `0.6`；`legendary` 传说 ★4 `1.1`。展示颜色在 `RARITIES`；UI 中“★”数来自 `stars`。
- `statsAtLevel(species, level)`：`round(base * (1 + 0.085*(clamp(level,1,20)-1)))`（四项分别，最小 1）。等级上限 20。
- `xpToNext(level) = 18 + (level-1)*12`；`xpReward(species, enemyLevel) = round((11 + enemyLevel*4) * (1 + RARITIES[rarity].xpBonus))`；`addBattleXp(entry, gained)` 循环升级、20 级封顶经验为 `xpToNext(20)-1`。
- `stageMultiplier(stages)`：-2..+2 → `[0.5,0.67,1,1.5,2]`；`STAT_KEYS/STAT_LABELS`。
- `SKILL_TYPES`：`attack` 攻击（`#ffa18b`）、`defense` 防御（`#8bcaff`）、`buff` 增益（`#ffe180`）、`heal` 恢复（`#92edb2`）、`debuff` 减益（`#d3afff`）；`skillType(skill)`：attack 类→attack；heal→heal；debuff→debuff；其余 status 的 stat==='def'→defense，否则 buff。**注意：攻击技能附带自身 buff（如阳光绽放）主类型仍是 attack**。
- 别把 UI 硬编码提示忘了：`main.ts renderBattleCommand` 顶部有「叶 → 露 → 焰 → 叶 · 星不克制也不被克制」固定文案；改元素/克制表时同步。

### 5.3 `src/open/registry.ts` & `catalog.ts` —— 自动注册与内容校验

- `registry.ts`：
  - `import.meta.glob('../content/packs/xingya-open/spirits/*.json', {eager:true,import:'default'})` → `createOpenCatalog(...)`，按 `no` 升序。
  - 导出 `SPECIES`、`SPECIES_BY_ID`、`getSpecies(id)`（未知抛错）、`STARTER_SPECIES`（当前硬编码 `getSpecies('yaya')`）、`WILD_SPECIES`（有 spawn 且非 starter）、`OPEN_MODEL_MANIFEST`、`openActor(id)`、`speciesActor(species)`、`speciesPortrait(species)`、`speciesWorldTexture(species)`、`wildWorldModel(species)`、`OPEN_COLLISION_URL='assets/pixel/open/open-world-collision.json'`。
  - `speciesWorldTexture` 要求 actor.world.kind==='wild'（伙伴跟随/野生均用此；**starter 也需要 kind:'wild' 的 world 模型**，见 yaya 的 dots 帧 28）。
- `catalog.ts` `createOpenCatalog(defs, manifest)` 在导入时严格抛出中文错误（`星灵内容 <id>: ...`）：
  - `id` 合法 `^[a-z][a-z0-9-]{1,39}$` 且唯一；`no` 唯一正整数；`element`/`rarity` 必须存在于 `ELEMENTS/RARITIES`；`name/title/description` 非空；`baseStats` 四项正整数。
  - `model` 必须对应 manifest 里一个 actor，且具备 `world.kind==='wild'`、`battle.textures.length>=1`、`ui.portrait`；`world.texture` 与所有 battle 纹理 key 必须在 `manifest.assets` 中。
  - `skills` 长度 2–4；每技能 `id/name/description` 唯一且非空、`element` 合法、`category` 是 attack/status；`cooldown` 整数 0..8；attack 的 power>0，status 的 power 必须 0 且必须有 effect；effect：kind ∈ heal/buff/debuff，target ∈ self/foe；heal 的 healRatio∈(0,1]；buff/debuff 的 stat∈atk/def/spd、stages 整数 1–2、turns 整数 1–8。
  - 至少一个 `category==='attack' && cooldown===0`（保证永远有免费技可用，也是模式判定中的“基础星技”）。
  - `starter===true` 必须 `spawn===null`；否则 `spawn` 必须存在，habitat 非空且 ⊆ 三个 SpawnZoneId，weight>0，levelRange 两个整数 1..20 且升序。
- 另：`tests/open-content.test.ts` 检查实际 PNG 存在/尺寸、清单动画帧范围、actor 引用与扩展边界（新增物种时不改引擎，只加 JSON+manifest 即可被发现）。vitest 导入 JSON/PNG 路径用 Node fs 验证，无需浏览器。

### 5.4 `src/open/worldData.ts` —— 地图与运行时坐标（当前值）

| 常量 | 值 | 用途 |
|---|---|---|
| `OPEN_WORLD` | `{width:1600,height:960,tile:32,viewW:480,viewH:270,cameraZoom:0.72}` | 世界/相机/碰撞尺寸 |
| `OPEN_START_POS` | `{x:1232,y:844}` | 默认出生点；`content/defaults.ts OPEN_START` 同值（改时同步） |
| `TOWN_RECT` | `{x:1050,y:632,w:498,h:286}` | 城镇区域，`inTown()`；BFS 可达性/刷新区禁止入镇 |
| `LAKE` | `{x:258,y:232,rx:174,ry:122}` | 镜月湖椭圆；`inLake(x,y,scale)` |
| `BUILDINGS` | home `{x:1080,y:644,w:120,h:132,door:{1140,816}}`；shop `{x:1250,y:664,w:102,h:112,door:{1301,816}}`；clinic `{x:1388,y:664,w:102,h:112,door:{1437,816}}` | 建筑 footprint（碰撞由 baked grid 保证）；door 是交互点（须可达、非阻塞、门口 46px 内） |
| `TOWN_SERVICES` | `shop`、`clinic`：`{id,name,exterior,available:false,placeholder}` | 商店/医院占位服务扩展接口 |
| `SPAWN_ZONES` | meadow `{66,388,916,512,weight:.52}`；lakeside `{70,76,420,340,weight:.10}`；forest `{704,64,820,532,weight:.38}` | 刷新区域矩形（**区域名/权重**），刷怪位置由可达 tile 填充 |
| `REGIONS` / `regionAt(x,y)` | town if `inTown`；forest if `y<622 && x>676`；lakeside if `inLake(x,y,1.5)`；否则 meadow | HUD 区域与 BGM 主题；`regionAt` 仅影响展示/主题，不限制移动或出怪（出怪由 SPAWN_ZONES 决定） |
| `NEAR_RADIUS = 48` | 野生交互半径；建筑门点阈值 46（`OpenWorldScene.computeNear`） | |

> 地图 PNG/碰撞 JSON 由 `tools/art/world-open.js` 同源生成，**运行时 `worldData.ts` 的常量是手写镜像，必须与生成器一致**。`tests/open-world.test.ts` 用真实 `public/assets/pixel/open/open-world-collision.json` 检查：尺寸/tile/行列、`blocked` 每行 0/1 长度、出生点开放且在城镇、BFS 覆盖、建筑中心被阻挡、door 可走可达、各 SpawnZone 有足够可达 tile、城镇走廊 1232 列连通、town 不与刷新区重叠、坏网格被拒、圆碰撞与滑动/8 连通示例。

### 5.5 `src/open/collision.ts` —— 碰撞与寻路

- `CollisionMap(data: CollisionGrid)`：`isBlockedTile(tx,ty)`（越界算阻塞）；`tileOf(x,y)`；`centerOf(tx,ty)`；`circleBlocked(x,y,r)`（脚底圆 vs 阻挡 tile 矩形，出界也算阻塞；玩家 r=7，野生放置验证 r=11，伙伴 r=8，寻路默认 r=7）；`computeReachable(x,y)`（从该点 4 邻 BFS 可达图，**链式返回 this**；必须先 `computeReachable(OPEN_START_POS)` 再判断/恢复存档坐标，否则全部误判不可达——`OpenWorldScene.create` 已做）；`isReachableTile/Point`；`reachableCount()`。
- `segmentOpen(a,b,radius)`：沿线段每 3px 采样圆碰撞（扫掠，防对角穿角）；`nearestWalkable(x,y,r)`：若不可走，遍历所有可达 tile 取最近可行走 tile 中心；`findPath(from, click, r=7)`：先 `nearestWalkable` 回退目标 → 若直线 `segmentOpen` 可走直接 [target] → 否则 4 邻 BFS（跳过不可达/阻塞中心）→ 从终点回推路径再用 `segmentOpen` 贪心拉直；返回路点数组（不含起点）。`OpenWorldScene` 消费此路径逐帧移动。
- `findHomeArrivalPoint(collision)`：在 home door 周围 ±3 tile 里找距 door≤46、可达、`!circleBlocked(r=7)` 的 tile 中心，按距离升序、同距优先南侧（`y>=door.y`）与较小 |dx| → 当前返回 `(1136,816)`。一键回家用它。

### 5.6 `src/open/spawnManager.ts` —— 随机刷怪

构造 `new SpawnManager(collision, rng=Math.random, catalog=WILD_SPECIES, zones=SPAWN_ZONES, opts?)`；opts 默认 `{maxActive:4, initialSpawns:3, intervalMinMs:7000, intervalMaxMs:13000, minPlayerDist:150, minSpawnDist:68}`。纯类、无 Phaser，时钟由调用方传入 `now`。

| 方法 | 行为 |
|---|---|
| `pickZone()` | 按 `zones[].weight` 加权抽区域 |
| `pickSpecies(zoneId)` | 该 zone 内 `catalog` 中 habitat 包含它且 weight>0 的物种按 weight 加权；无池抛错 |
| `pickPosition(zone, playerX, playerY, ignoreDist=false)` | 最多 160 次：随机 zone 内 tile → 必须 `isReachableTile` → 中心 ±6/±5px 抖动 → `!circleBlocked(x,y,11)` 且 `!inTown` → 与玩家距离≥minPlayerDist、与其他 active 距离≥minSpawnDist；失败返回 null |
| `startDay(now, px, py)` | 清 active，生成 `min(initialSpawns,maxActive)` 只（每只随机 zone/species/pos）；随后**若初始批次没有任何“星露林物种（habitat 含 forest）”，强制在 forest 抽 1 只替换最后一只**（温柔多样性保底，仍按 forest 权重抽）；设置 `nextSpawnAt = now + interval`；返回新列表 |
| `tick(now, isDay, px, py)` | 非白天直接 `[]`；到 `nextSpawnAt` 且 active<maxActive 时 `spawnOne`，并总是把 nextSpawnAt 推后下一随机间隔；返回新列表 |
| `remove(id, now)` | 从 active 移除并返回；`nextSpawnAt = max(nextSpawnAt, now + interval)`（等下一随机间隔重刷） |
| `clearAtNight()` | active=[]，nextSpawnAt=Infinity |
| `forceSpawn(speciesId, px, py, now, level?, zoneId?)` | QA/调试强制生成，绕过间隔与上限（仍需合法 zone/可达 pos）；不用于普通玩法 |

- 场景只在 `day && !locked` 时调用 `tick`；捕获/战败调用 `removeWild` → `spawner.remove`；晚上 `clearAtNight`。`startDay` 的清空并生成在 `OpenWorldScene.setDayPhase('day')` 与 `create`（白天）中调用。
- **当前默认权重与全局概率（2026-12-26 第七轮，10 物种）**：物种 JSON `weight`：lulu 34 / yunmian 22 / lingling-rabbit 11 / windbell-sparrow 9 / starlamp-owl 11 / xingpao 7 / starfox 5.5 / liliwei 3.5 / stardeer 1.2；区域 weight：meadow .52 / lakeside .10 / forest .38。`P(species)=Σ_z ZoneWeight(z) × [z∈habitat]×weight(species)/Σ_{s∈z}weight(s)`。10000 次确定性抽样：lulu 28.9%、yunmian 19.1%、rabbit 16.6%、windbell-sparrow 12.4%、owl 8.7%、xingpao 6.4%、fox 4.1%、liliwei 2.8%、stardeer 0.95%；稀有度合计 common 48.0% > uncommon 44.1% > rare 6.9% > legendary 0.95%。
- **家长权重覆盖（第七轮新增）**：`SpawnManager.setSpawnWeights(weights)` 接受 `SpawnWeightConfig { species:Record<string,number>, zones:Record<string,number> }`，`pickZone/pickSpecies` 用覆盖值（0–1 / 0–100）替代默认；若某区域/物种权重全为 0 则自动回退默认，永不抛错。`OpenWorldScene.init` 接收 `spawnWeights`，`setSpawnWeights()` 可热更新；`main.ts` 在 `enterExplore` 传入 `save.parent.spawnWeights`，家长中心保存后经 `saveNow({spawnWeightsChanged:true})` 立即生效。QA 钩子 `debug.pickZone()` / `debug.pickSpecies(zoneId)` 用当前权重确定性抽样。
- 调权重时注意 `tests/open-spawn.test.ts`：10000 次采样必须仍 `common>uncommon>rare>legendary`，`20 < legendary < 150`，且指定顺序 `lulu > lingling-rabbit > starlamp-owl > starfox > stardeer`（每只都要递减）；500 批次检查位置可达/不重叠/距玩家≥150/在栖息地矩形内/级别范围；初始批量 3 只；`tick(6999)` 0、`tick(13001)` 1、间隔 14s 后到上限 4；夜间清空不刷新；remove 后 0.9s 不刷、1.9s 刷出新 id；forceSpawn 验证 habitat（fox 不能强放 meadow）、level 钳制 1..20。**新增/调权后务必重算并更新这些断言**（见 §7.2）。

### 5.7 `src/open/learning.ts` —— 门禁、答题模式、混合抽题

- `MODE_LABELS`: `energy:'星能模式'`, `strict:'严格模式'`, `relaxed:'轻松模式'`（`Settings.mode` 默认 `energy`）。
- `isBasicSkill(skill)` = `category==='attack' && cooldown===0`。`needsLearningQuiz(mode, action)`：`action==='invite'` 始终 true；`relaxed` 技能一律 false；`strict` 任意技能 true；`energy` = `!isBasicSkill(skill)`（即 cd>0 攻击与所有 status 辅助先答）。
- `makeParentGateQuestion(rng, previous?)`：随机两个 2..9 乘法、答案乘积、避免与上一次完全同题；**不是安全鉴权**；每次打开家长中心生成，答错温和提示。
- `bankMathAllowed(q, settings, gentle=false)`：解析 `constraints.operators/operation` 或题面 `a op b = ?`；运算未开启返 false；gentle 时仅 add/sub；数字取题面 a,b 与答案数值（选项答案若为数字）否则取 constraints.operands/result/maxNumber；任一 > 上限（gentle 时 `min(mathMax,5)`，正常 `mathMax`）或非法返 false。**家长自定义数学题若缺少规范文本/约束会被保守排除**。
- `pickBattleQuestion(settings, parent, repo, seed, opts?:{invite?,excludeIds?,rng?})`：
  - 题库池：`repo.list(parent,{includeDisabled:false})` → 过滤 `source!=='generated'`、合法 choice（≥2 选项、answer 为有效整数索引）、`enabled!==false`；非 math 类别直接合格；math 类需 `bankMathAllowed`（invite 时 gentle=true）。传入 `excludeIds`（最近 8 题 id）先排除近期，若池空则回退整个合格池。
  - 50/50 混合：`rng()`（默认 mulberry32(hashSeed(seed))）选边；题库空则生成，生成永远可用；生成种子混入 rng 值使其在注入 rng 时确定；生成：技能题 `generateArithmeticQuestion(settings,{seed,difficulty:mathMax<=10?1:3,capOverride:mathMax})`，邀请题 `generateInviteQuestion(settings,seed)`（温柔 ≤5；若 add/sub 都禁用则按启用运算）。
  - 返回 `BattleQuestion`（`QuestionRecord` + `meta:{quizSource:'bank'|'generated', category, operator}`）。
- `BattleQuizGate`：`constructor(repo = new QuestionRepository(), getParent = () => EMPTY_PARENT_STATE, rng = Math.random)`（无参向后兼容旧测试）。`history: BattleQuizHistory[]` 记录每道已出题（id,prompt,category,source,quizSource,operator）。`pending: {action:{kind:'skill',index}|{kind:'invite'}, question, wrong, accepted}`。
  - `requestSkill(skill,index,settings,seed): boolean`：已有 pending 抛错；`needsLearningQuiz` 为 false 返回 false（不建题）；否则出题并返回 true。
  - `requestInvite(settings, seed)`：有 pending 抛错；一定出题。
  - `answer(index): 'correct'|'wrong'|'ignored'`：越界/非整数/已 accepted/无 pending → ignored；错→wrong++ 并返回 wrong；对→accepted=true。
  - `takeAccepted(): QuizAction|null`：只有 accepted 才清空 pending 并返回动作，否则 null。
  - **门禁不碰 HP/冷却/回合/奖励**；`main.ts` 在答对后才 `takeAccepted()` 并执行后续（`playBattleRound` 或 `completeVictory`）。技能题取消按钮直接把 `pending=null`，不消耗回合。
- `generateArithmeticQuestion`（`app/questions.ts`）：依据 `settings.ops` 过滤运算池随机挑 op，`mathMax`/`capOverride` 控制上限；add/sub 用随机数，mul 枚举 2..lim 且积≤cap，div 枚举 a=b*q≤cap；生成 4 个升序不重复非负数字选项（含答案）、中文 `readAloud`/`hint`/`explain`、`constraints {maxNumber,operators,operation,operands,result,generated:true,simplified?}`、`meta.operator`；difficulty1 的 add/sub 带 `media.visual` dots（**战斗 DOM 答题目前只显示文本题面与选项，不渲染 dots**；读题由语音 `readAloud` 完成）。若所选 op 无合法实例则回退 add。
- `generateInviteQuestion(settings,seed)`：优先在启用的 add/sub 中选，5 以内，带 `默契问答/邀请` 标签；add/sub 都未开启时走启用运算，上限 5。
- **UI 答题**（`main.ts renderBattleQuiz/answerBattleQuiz`）：显示模式徽章、标题（`为「技能名」补充星能` 或 `邀请X·默契问答`）、规则短句、米黄 `#quizPrompt` 题面、`.quiz-options` 按钮（`data-quiz-option=i`，2–4 个）、`#quizFeedback`、`#quizRead`（speak readAloud）、技能题 `#quizCancel`；答错显示 `再想一想～没关系，我们一起数一数。${hint}` 并把音频读该提示，不改状态；答对显示 `✦ 真棒！星能充满啦！${explain}`、延迟 350/650ms、执行原动作；邀请题答对 → `completeVictory`。**新增题型时若选项超过 4 个/需要图片/非 choice，需要同步改 UI、`validQuestion`、校验与 E2E 的 `answerQuiz`**。

### 5.8 `src/open/battleEngine.ts` —— 纯数值引擎

- `new BattleEngine(playerSpecies, playerLevel, enemySpecies, enemyLevel, { seed?, rng? })`；默认 mulberry32(hashSeed(seed|'star-arena'))。`player`/`enemy` 为 `Combatant{side,speciesId,name,level,element,rarity,maxHp,hp,atk,def,spd,skills:CombatSkill[],mods:{atk,def,spd:{stages,turns}},species}`；`round=1`；`phase='command'|'won'|'lost'`。
- `calculateDamage(attacker, defender, move, rng)`：`amount = max(1, round(power × (effAtk/effDef) × 0.62 × typeMultiplier × stab(1.15 if move.element===attacker.element else 1) × (0.92+rng()*0.16)))`；返回 `{amount,multiplier,effectiveness:'strong'|'normal'|'weak',effectivenessLabel,isStab}`。`effectiveStat(c,stat)=max(1,round(c[stat]*stageMultiplier(mods[stat].stages)))`。
- `playerUseSkill(index): BattleEvent[]`：校验 phase==='command'、技能存在、`cooldownRemaining<=0`；按有效速度（玩家同速优先）决定顺序；逐个 `useSkill(actor,target,skill)`：先设 `cooldownRemaining = cooldown+1`，push `use-skill`；attack → 计算伤害 → 扣血(≥0) → push `damage` → 若带 effect 且目标未倒 → `applyEffect`；若目标 HP≤0 push `faint` 并立刻停；status → `applyEffect`。**先手击倒对方则对方不再行动**；`phase` 立即按 HP 置 won/lost。若未结束：双方所有技能冷却 -1（≥0）；mods turns-1，到 0 清 stages；`round++`；push `round-end`。返回本轮事件（历史在 `history`）。`rewardXp()`。
- `applyEffect`：heal → `heal = min(maxHp-hp, max(0, round(maxHp*healRatio)))`，hp+=，push `heal{source,target,amount,hpBefore,hpAfter,maxHp}`；buff/debuff → 目标 mods[stat].stages 夹在 -2..2，实际 delta 记录，`turns=max(mod.turns, effect.turns)`，push `stat{source,target,stat,delta,stages,turns}`（即使已到上限也刷新持续并记录 delta=0）。
- `BattleEvent` 联合（`main.ts playBattleEventVisual` 消费）：`use-skill{side,skillId,skillName,element,category,effectKind?}`、`damage{source,target,element,amount,hpBefore,hpAfter,maxHp,effectiveness,effectivenessLabel,multiplier,isStab}`、`heal{source,target,amount,hpBefore,hpAfter,maxHp}`、`stat{source,target,stat,delta,stages,turns}`、`faint{side}`、`round-end{round}`。
- 敌方 AI（`enemyChooseSkill`，私有）：若可用治疗且敌方 HP≤42% 用治疗；否则 rng<0.28 且存在“有意义的 utility”（非治疗 status 且目标对应属性未到极限）随机选一个；否则从可用攻击中选 `power×typeMultiplier(技能元素→玩家元素)×本系1.15` 最高者；都没可用则技能 0（每只星灵至少一个 cd0 攻击保证有招）。**顺序/冷却/伤害边界由 `tests/open-battle.test.ts` 固定，调平衡要同步**。
- `grantVictoryXp(entry, enemySpecies, enemyLevel)`：对 roster entry 原地加经验/升级，返回 `{gained,levelsGained,nextXp}`；战斗胜利由 `completeVictory` 调它。

### 5.9 `src/open/daytime.ts` —— 昼夜纯函数

`dayDurationMs(minutes)=clamp(1..60,round)*60000`；`prepareDayOnLaunch(progress,durationMs,now)`：rested→`{day+1,phase:'day',startedAt:now,endsAt:now+duration}`，day→当天新计时，night→保持夜晚并清空时间戳；返回 `{wokeNewDay,changed}`。`applyDayDurationChange(progress,durationMs,now)`：仅白天时重置当前日计时。`tickDay(day,now)`：白天且 `endsAt!=null && now>=endsAt` → 变 night、时间戳 null，返回 `'nightfall'`，否则 `'none'`。`restAtHome(day)`：phase='rested'、时间戳 null。`remainingMs`、`formatRemaining(ms)` → `mm:ss`（向上取整秒）。

`main.ts`：`init()` 调 `prepareDayOnLaunch`；`enterExplore(fresh)` 对 rested 再 prepare、对 day 重置为满时长、night 保持；`setInterval(tickDayTimer,250)`；`title`/`resting` 不计时；模态/弹窗不暂停时钟；后台不暂停（回来可能已入夜）；父设置保存时 `applyDayDurationChange` 并刷新 HUD；`goToSleep` 前 `await saveNow`；`prepareDayOnLaunch` 在 reload 后把 rested 变新白天。`settings.dayMinutes` 选项 `[1,2,3,5,10,15,20,30]` 默认 5（`defaults.ts`）。

### 5.10 Scenes

#### `OpenBootScene`（key `OpenBoot`）
`preload()` 遍历 `OPEN_MODEL_MANIFEST.assets`：`kind:'spritesheet'` → `load.spritesheet(key,src,{frameWidth,frameHeight})`，其他 → `load.image`；再 `load.json('openCollision','assets/pixel/open/open-world-collision.json')`。`create()` 为 manifest.animations 建 anims（`generateFrameNumbers`）；运行时生成纹理 `mote`(2×2 金黄)、`petal`、`px`；`delayedCall(0, ()=>game.events.emit('open:booted'))`。

#### `OpenWorldScene`（key `OpenWorld`）
- `init(data:{x?,y?,dir?,partnerId?,dayPhase?:'day'|'night'})`；`create()` 建 `CollisionMap` → `computeReachable(OPEN_START_POS)` → 若存档点阻塞/不可达则回退起点 → 再 `computeReachable(pos)` → 背景 `openWorld`、花瓣/光尘粒子、`hero`（xuanxuan world 模型）+ `partner`（起始伙伴，`createPartner` 按 species.world 纹理/帧/origin 创建）、相机、键盘（WASD/方向键 + addCapture 方向键/空格）、`open:lock` 监听、`open:state` 不在这里监听（main 监听）、`SpawnManager`（startDay 若白天/clearAtNight 若夜）；shutdown 清理事件与野生 sprite。**不再有虚拟方向键 DOM**（旧的已移除）。
- 输入：`this.input.on('pointerdown', ...)` 把指针换算世界坐标；命中建筑（`BUILDINGS` 的矩形/屋顶）则目标改为该建筑 `door`；`collision.findPath(pos, target, 7)` 得路点 path；update 中沿路点逐帧移动（约 `speed = 90 px/s`），含分轴圆形滑动（r=7）与边界夹紧；点击新目标重算 path；键盘输入清 path/stop；标记为 `targetMarker`（Arc）。`stopNavigation()` 清 path/destination/moving/marker。与野生星灵交互仍需走到其 48px 内再按 CTA/空格（点击不会自动开战）。
- 每帧 HUD 广播：`emitState(force)` 构建 `WorldPublicState`（x,y,regionId,name,moving,dir,near 公共摘要,spawnCount,bubble 屏幕百分比锚点），仅当 key 变化或 force 或 140ms 节流才 emit；`near` 取最近野生（距离 pos 到 `spawn.y-6` ≤48，且白天才可）或最近建筑门口（≤46）；`bubbleFor()` 把目标世界坐标经 `cam.worldView` 换算 `leftPct/topPct`（clamp 14–86 / 20–86）。
- 伙伴跟随：目标在主角朝向后方约 26px/上 8px 偏移（`tx=pos.x - vx*26, ty=pos.y+8 - vy*18`），若该点被阻挡则留在主角位置；lerp 系数 `min(1,dt*4.4)`，轻微 sin 浮动；朝向翻转随水平移动；深度按 y 排序（hero 20+y*.01，partner 19+y*.01，wild 18+y*.01）。
- 公共 API：`getNear()`、`getPlayerPosition()`、`getSpawner()`、`stopNavigation()`、`setPartner(speciesId)`、`goHome():{x,y}`、`refreshState()`、`setDayPhase('day'|'night')`、`removeWild(spawnId)`、`debugForceSpawn(speciesId,level?,zoneId?)`、`debugTeleport(x,y)`、`debugGoToSpawn(spawnId)`、`debugListSpawns()`、`debugDiagnostics()`（见 §8.3）。
- `goHome()` 细节：`findHomeArrivalPoint` → `stopNavigation` + `input.keyboard?.resetKeys()` + `stepAcc=0` → pos=arrival、dir='down' → hero 停 anim 设 down idle 帧并 setPosition/setDepth → 伙伴放到后方（arrival.x, arrival.y-10；若被阻挡则与主角同位）→ `cam.centerOn` → `computeNear()`+`emitState(true)`。**不触发战斗/不改变时钟/天气/刷新**。

#### `OpenBattleScene`（key `OpenBattle`）
- `init({enemySpeciesId, partnerSpeciesId, reduceMotion?})`；`create()`：背景 `battleBg`；motes；heroBack（actor xuanxuan battle 定义）；`enemy = makeActor(enemyId,150,190,false)`；`partner = makeActor(partnerId,318,190,true)`（右侧伙伴 flipX 朝左）；`makeActor` 用 `openActor(species.model).battle` 的 textures/origin/depth/motion（float 或 frameSwap 或 scaleY）；**实际舞台 x/y 由调用处传入（150/318/190）**，hero 用 manifest 中 x/y；`update` 做 frameSwap 交替纹理（每 `intervalMs`）。`debugActors()` 返回三个 sprite 的本地 480×270 画布包围盒（E2E 再做屏幕换算）。
- 公共 async 特效方法（main 会 await，本身内部 `wait`）：`playUseSkill(side,element,category,effectKind?)`；`playDamage(source,target,amount,element,effectiveness)`；`playHeal(target,amount)`；`playStat(target,stat,delta,stages)`；`playFaint(side)`；`playCapture()`；`playDefeat()`。按元素（leaf/dew/ember/star）用像素星形/水泡/火焰粒子、浮动文字、镜头 shake（`reduceMotion` 时禁用抖动/弱化）。**新增技能效果/事件后，若需要新视觉，在这里加 async 方法并在 `main.playBattleEventVisual` 里映射 await。**

### 5.11 `src/main.ts` GameApp（编排一切）

关键字段：`save:SaveState`、`saveService`、`repo:QuestionRepository`、`audio:AudioManager`、`game:Phaser.Game`、`screen:'title'|'explore'|'battle'`、`booted`、`pendingStart`、`modalOpen`、`resting`、`exiting`、`worldState`、`battleState`、`saveChain`、`parentGate`、`dayInterval`、`lastClockKey/lastRegionId/lastPartnerSignature`、`restButtonTimer`。`BattleState` 字段：`engine, partner, enemy, spawn, partnerEntryId, busy, token, log, displayHp, quiz:BattleQuizGate, inviteReady, outcome`。

方法地图（按文件顺序）：

| 方法 | 作用 |
|---|---|
| `init()` | 加载存储/存档 → `prepareDayOnLaunch` → 建 `AudioManager`/configure/bindVisibility → 标题背景/bindUi/bindGlobal/bindGameEvents/createGame → applyLayout/setScreen('title')/refreshTitle/updatePartnerHud/updateClockUi → 恢复/新一天提示 → 静默保存 → 启动 `setInterval(tickDayTimer,250)` → `visibilitychange(hidden→saveNow)`、`pagehide→saveNow` → 首次指针/键盘 unlock 音频 → **安装 `window.__XX__`**（§8.3） |
| `setupTitleBg()` | 把 `assets/pixel/world-panorama-1440x270.png` 设到 `.title-bg`（旧 M0 全景仍用于标题背景） |
| `createGame()` / `bindGameEvents()` | 创建 Phaser（顺序：bindGameEvents 必须在 createGame 之后，`open:booted/open:state` 监听） |
| `worldScene()/battleScene()/isExploreReady()` | 取场景/判断探索就绪（booted && screen==='explore' && OpenWorld active） |
| `applyLayout()` | 设 `#app.dataset.layout`(portrait/landscape)、`compact`、`--u = stage.clientWidth/480`；战斗时把 `#game-host` 设 16:9 适配 `#viewport`；探索时 host 100%，并按 `#viewport` 实际比例 `game.scale.resize(480, round(480*viewportH/viewportW))`（竖屏加高逻辑画布）；configure audio |
| `setScreen(screen)` | 设 `#app.dataset.screen`、显隐 title/hud-explore/explore-deck/hud-battle/battle-panel/night-overlay，调用 applyLayout |
| `themeForScreen()/themeForRegion(id)` | 标题 `journey`；探索 forest→`startower`，其他→`meadow`；战斗 `friendship` |
| `hasProgress()/refreshTitle()` | 判断是否有进度（introSeen/phase!='day'/roster>1/wins/captures/day>1/位置变化/伙伴非 yaya）；刷新主按钮文案（准备/继续/开始）、重新开始显隐、存档摘要 |
| `bindUi()` | 绑定标题/暂停/声音/战斗暂停/探索 CTA/图鉴/伙伴/一键回家/晚安重开/窗口 blur 停止寻路；模态 data-action 由 `openModal` 动态绑定（**无虚拟方向键**；探索键鼠/触摸输入在场景与 `bindGlobal`） |
| `bindGlobal()` | resize/orientationchange→applyLayout；keydown（Escape 关特定弹窗；探索时空格/E/Enter 触发 CTA） |
| `openConfirmRestart()` / `enterExplore(fresh)` | 重新开始确认；进入探索（fresh=beginNewJourney；重置当天计时或保持夜晚；停止旧场景、`scene.start('OpenWorld',{x,y,dir,partnerId,dayPhase})`；更新 HUD/主题/首次引导） |
| `onWorldState(state)` | 更新 `worldState`、`save.progress.player`、区域/时间/伙伴 HUD；更新 `#bubble`/`#exploreCtaLabel`/`#exploreHint`/`#portraitObjective`；按 near（wild/home/building）设置文案；更新 `lastRegionId` 主题；`updateClockUi()` |
| `onExploreAction()` | 大按钮/空格：无 near 提示；wild→`startBattle(spawn)`；home→白天提示/夜晚 `openRestConfirm()`；building→`openTownService(id)` |
| `openTownService(id)` | 占位服务：`available:false` → toast+speak `placeholder`；未来 `available:true` 在这里开对应商店/医院 UI |
| `openRestConfirm()/goToSleep()/openBattlePause()` | 夜晚回家确认模态（confirm-rest→goToSleep）；goToSleep：restAtHome→save→晚安层+尝试 close+1.5s 后手动关闭提示/重开按钮；战斗暂停菜单 |
| `tickDayTimer()/onNightfall()/updateClockUi()` | 250ms 时钟；nightfall 调 setDayPhase('night')、刷新 overlay、提示+speak+bell+保存；更新 HUD 倒计时/进度条/`data-phase`/night overlay |
| `updatePartnerHud()/setPartner(id)` | HUD 头像/名称/属性/等级；setPartner 存 partnerId→scene.setPartner（若在探索）→HUD→save→toast；无效/roster 外返回 false |
| `startBattle(spawn)` | 见 §3 链路；设置 battleState（`new BattleQuizGate(this.repo,()=>this.save.parent)`）；`scene.pause('OpenWorld')`+`scene.start('OpenBattle',data)`；setScreen('battle')；renderCommand；intro speak |
| `updateBattleHud()` | 刷新双方卡（name/rarity/level/element/HP 条用 `displayHp` 按事件动画推进，而非最终值；status chips 显示 mods）、回合、XP 文本 |
| `renderBattleCommand()/onBattleSkillClick()/renderBattleQuiz()/answerBattleQuiz()/renderInvite()/playBattleRound()/playBattleEventVisual()/finishBattle()/completeVictory()` | 战斗 UI 与回合/答题/邀请/结算编排（见 §5.7/5.8/3） |
| `renderBattleResult()/exitBattleToExplore()/leaveBattleVoluntarily()` | 胜利/失败结果卡与按钮（设为伙伴/回原野）；退出停止 battle、resume world、刷新状态；主动离开（不捕获/不判负，野生留在原地）。`completeVictory`：经验/升级、totals、新物种加入 roster（Lv1）、`battlesWon++`、捕获计数、`removeWild`、playCapture、奖励音效、render result、save、语音。`finishBattle` defeat：`battlesLost++`、removeWild、playDefeat、render result、save、温和语音 |
| `openCodex()/openPartnerModal()/setPartner()` | 图鉴（未捕 `.codex-card.locked` 黑色剪影+全问号；已捕完整信息+技能类型色+设为伙伴）；伙伴列表；`setPartner` 共用 |
| `openPauseMenu()/openSettings()/openParentGate()/openParentCenter()/applyExternalSave()/returnToTitle()` | 暂停（继续/设置/家长中心/战斗中可离开/保存回标题/保存并退出）；设置；随机乘法门禁；挂载家长中心并注入 deps（含 timeChanged 后重算时钟、导入/恢复/清除回调）；导入存档后标题/停止场景/更新；回标题 |
| `saveAndExit()` | 见 `persistBeforeExit` + `#exit-overlay`：先持久化→再尝试 `window.close()`→失败显示“进度已保存…”+回到标题/继续；不改变 day。`exiting` 防重入。 |
| `saveNow(opts)` | 串行化保存（`saveChain`）：快照深拷贝→`SaveService.save(snapshot,{backup})`→`save.updatedAt`；返回 boolean；失败 console.error/温和 toast；不静默吞错（退出流程依赖返回值） |
| `toast()/positionToasts()` | 顶部临时消息；会根据屏幕/角色/面板位置避让（不盖角色或底栏按钮） |

### 5.12 共享 `src/app/*` 与 `src/ui/parentCenter.ts`

- **`save.ts` / `storage.ts` / `defaults.ts`**：见 §6。
- **`questions.ts`**：`QuestionRepository` 以 `BUILTIN_QUESTIONS` 为底，叠加 `parent.overrides`、`customQuestions`，扣除 `deletedBuiltinIds`；`list(parent,{includeDisabled})`、`getById`、`enabledForPractice`（旧接口仅 math）、`addCustom`（生成 `source:'parent'`、id 可指定否则 `parent.custom.001`+）、`update`（builtin 改动写 overrides；非 builtin 改 customQuestions；不可直接改 constraints via UI）、`remove`（builtin → deletedBuiltinIds，自定义删除）、`restoreBuiltin`；`exportPack/importPack`（导入把题目复制进 customQuestions，source 改 `imported`（generated 保留），id 冲突加 `.imp...` 后缀，tags 追加 `导入:pkg@ver`）；`validateQuestionRecord`/`validatePackFile`（`content/validation.ts`）：id 字符、type=choice、category∈math/language/life、skill/prompt/readAloud 非空、difficulty 1–3、options 2–4 个不重复非空、answer 合法下标、hint/explain 非空、source 合法、enabled 布尔、tags 数组。`generateArithmeticQuestion`/`generateInviteQuestion` 见 §5.7。`simplifyGeneratedQuestion` 旧接口仍存在。
- **`ui/parentCenter.ts`**：`mountParentCenter(root,deps)`，`ParentCenterDeps = { getSave, repo, storageLabel, saveNow(opts?:{timeChanged?,spawnWeightsChanged?}), toast(text,tone?), close(), exportSaveFile(), importSaveText(text):Promise<boolean>, restoreBackup():Promise<boolean>, clearEverything():Promise<void> }`。Tabs（`data-tab`，共 5 个）：`time` 白天时间（`#pcDayMinutes` 1/2/3/5/10/15/20/30，默认5，`#pcSaveTime`/`#pcResetTime`；保存调 `saveNow({timeChanged:true})` 让 main 重设今天倒计时）、`learning` 学习与模式（`#pcMathMax` 5/10/20/50/100；`#pcOp-add/sub/mul/div`；`input[name=pcMode][value=energy|strict|relaxed]`；`#pcSaveLearning`/`#pcResetLearning`；默认 10 以内加减+星能；help 文案说明战斗出题来源）、`bank` 题库管理（见 §7.3）、`spawn` 星灵刷新（见 §7.2，`#pcSwZone-<zoneId>` 3 个区域权重、`#pcSw-<speciesId>` 9 个野生星灵权重、`[data-prob]` 实时估算概率、`#pcSaveSpawn`/`#pcResetSpawn`/`#pcSpawnMsg`；保存写 `save.parent.spawnWeights` 并 `saveNow({spawnWeightsChanged:true})`，恢复默认清空覆盖层）、`data` 存档与备份（`#pcExportSave`/`#pcImportSave`/`#pcImportSaveFile`/`#pcRestoreBak`/`#pcAskClear`/`#pcConfirmClear`/`#pcCancelClear`/`#pcDataNote`；`save-meta` 摘要含存储方式/schema版本/最近保存/区域/第几天/已捕获数/当前伙伴/胜负）。**保持 data-tab 值与关键 id 稳定**，E2E 依赖。
- **`audio.ts`**：`AudioManager`（WebAudio 合成音效 + `<audio>` BGM + speechSynthesis 朗读）。`configure(settings)` 应用音量/开关/bgmMode/bgmTheme（`bgmMode:random|sequential|off`；`bgmTheme:auto|all`）、`unlock()`、`setTheme(theme)`、`nextTrack()`、`stopBgm()`、`sfx(name)`、`clickSound(name)`、`speak(text,{rate?})`、`stopSpeaking()`、`bindVisibility()`（隐藏暂停/resume）、`onTrackChange(track)` 回调；内置 10 首原创 BGM `TRACKS`（`meadow-morning-a/b`、`friendship-duel-a/b`、`festival-waltz-a/b`、`journey-dawn-a/b`、`startower-a/b`），文件 `public/assets/bgm/tracks/*.mp3`；本地合成 SFX。`reduceMotion` 影响战斗特效/答对延迟等。
- **`app/exit.ts`**：`persistBeforeExit(persist:()=>Promise<boolean>, close:()=>void)`：`await persist()` 成功(返回 true)才调用 close，返回 `{saved, closeAttempted}`；异常/失败不会 close。

---

## 6. 存档、设置与迁移

### 6.1 Schema（`schemaVersion = 3`）

```jsonc
{
  "schemaVersion": 3,
  "createdAt": "ISO", "updatedAt": "ISO",
  "progress": {
    "player": { "x": 1232, "y": 844, "dir": "down" },     // 开放世界逻辑像素 + 朝向
    "partnerId": "yaya",                                   // 必须在 roster 中
    "roster": {                                            // 存在即捕获/图鉴解锁；yaya 始终补齐
      "yaya": { "level": 1, "xp": 0, "captures": 1, "capturedAt": "ISO" }
    },
    "day": { "day": 1, "phase": "day", "startedAt": null, "endsAt": null }, // phase: day|night|rested
    "flags": { "introSeen": false },
    "totals": { "battlesWon": 0, "battlesLost": 0, "captures": 0 }
  },
  "settings": {
    "mathMax": 10, "ops": { "add": true, "sub": true, "mul": false, "div": false }, // 学习设置默认
    "mode": "energy",                                     // energy|strict|relaxed
    "dayMinutes": 5,                                      // 1,2,3,5,10,15,20,30
    "bgmMode": "random", "bgmTheme": "auto",              // random|sequential|off ; auto|all
    "musicOn": true, "sfxOn": true, "voiceOn": true,
    "musicVolume": 0.45, "sfxVolume": 0.65, "voiceVolume": 0.85,
    "reduceMotion": false
  },
  "parent": { "customQuestions": [], "overrides": {}, "deletedBuiltinIds": [] }
}
```

- **存储 key 保留历史 `v1` 后缀**（不是 bug，为了发现旧存档）：`SAVE_KEY='xuanxuan-starling-world.save.v1'`、`SAVE_BACKUP_KEY='xuanxuan-starling-world.backup.v1'`（定义在 `content/defaults.ts`）；IndexedDB 数据库 `xuanxuan-starling-world` store `kv`；`detectStorage()` 顺序 IndexedDB → localStorage → memory。数据全部本地、无网络上报。
- **迁移/清洗**（`src/app/save.ts normalizeSave(raw, now)`）：`isSaveLike` 接受 schemaVersion ∈ [1,2,3] 且 progress 为普通对象；若不合法返回新档。v3（有 `progress.roster` 且 `progress.player`）：roster 仅保留 `SPECIES_BY_ID` 中存在的 id 且值为普通对象，用 `cleanRosterEntry` 洗 level 1..20、xp 0..`xpToNext(level)-1`、captures 1..9999、capturedAt 有效日期否则 now；强制补 yaya（starter）若缺；partnerId 不在 roster→yaya；player x clamp 24..1576/y 40..930（**硬编码范围**，改世界尺寸需同步）、dir 合法否则 down；day 清洗 day 1..9999、phase、时间戳合理性（day 时整数正数，过去/未来范围处理见源码）；flags/totals；parent 自定义题/overrides/deletedBuiltinIds 清洗。旧 v1/v2（没有 roster/player，旧 `progress.spirits` / `progress.lulu`）：将旧 `friend===true` 且 id 属于当前 SPECIES_BY_ID 的好友迁入 roster（level 2、xp 0、captures = wins+1(1..10)、capturedAt=now；若 lulu 是好友则 partnerId='lulu' 否则 yaya；totals.captures = roster 大小-1；其他重置；settings/parent 保留经 normalizeSettings）。`settings` 用 `normalizeSettings`（无效值回默认；若四个 ops 全关则回默认加减；dayMinutes 无效→5；volumes clamp 0..1）。`parent` 仅做基本清洗。
- `SaveService`：`load()` 返回 `{save, source:'main'|'backup'|'new', recovered, notice?}`（主档坏→备份→新档）；`save(next,{backup})` 先规范化/克隆，写入前把上一份有效主档写入 backup（除非 backup:false/backendNoBackup），再写入主档；`loadBackupExplicit()`；`clearAll()`；`exportSave(state)` 返回 `{schemaVersion:3,exportedAt,game:'萱萱的星灵世界',save}`；`importSave(raw)` 接受外层 `{save}` 或裸存档，`isSaveLike` 后规范化。`beginNewJourney(prev,now)` / `resetProgressOnly` 只重置 progress，保留 settings/parent；`makeDefaultSave/makeNewProgress` 见 defaults。`storage.ts` 的 `IndexedDbAdapter` 每个操作新事务，key/value 字符串。
- **自动保存时机**：`saveNow({silent:true})` 于 init 若 prepare 改变、进出探索、战斗开始/结算（victory/defeat）、setPartner、设置/学习/题库/时长改动、`onNightfall`、`goToSleep` 前、`saveAndExit` 前、`returnToTitle`、外部存档导入/恢复、`visibilitychange(hidden)`、`pagehide`；探索位置在 `onWorldState` 只更新内存，刷新落盘发生在上述时机（**纯走路不会逐帧写盘**）。`saveAndExit` 与 `goToSleep` 都在 `persistBeforeExit`/`await saveNow` 成功后才尝试 `window.close()`；`saveNow` 返回 boolean。
- **昼夜语义**（与存档相关）：`startedAt/endsAt` 为毫秒 epoch；标题页停留不计时；进入探索重置当天满时长；父改 `dayMinutes` 调 `applyDayDurationChange`（仅白天重置倒计时）；nightfall 清空野生并停刷；夜晚重载仍是夜晚；rested 仅在 `goToSleep` 写入；下次启动/刷新 `init()` prepare 成次日白天满计时。**别在休息前漏掉 await save**（历史 bug）。
- **增加存档字段的检查清单**：`content/types.ts` → `content/defaults.ts`（`makeNewProgress`/`DEFAULT_SETTINGS`/`normalizeSettings`）→ `app/save.ts normalizeSave`（提供默认+清洗+迁移路径）→ `main.ts` 使用与自动保存时机 → `tests/save.test.ts`（默认值、清洗、旧档迁移、导入导出、重新开始保留设置/题库、备份恢复）→ `docs`。若破坏旧结构则提升 `SAVE_SCHEMA_VERSION` 并保留旧档迁移测试；单纯新增可选字段可继续 v3 但必须在 normalize 赋默认。新增设置项还要在 `normalizeSettings` 加合法值校验、`parentCenter` 加 UI 与保存回调（`saveNow({timeChanged:true})` 只用于时长改变）。

---

## 7. 扩展手册（Cookbook）

### 7.1 新增星灵（核心扩展路径，推荐先读）

> 目标：只改内容 JSON + manifest + PNG（用代码美术生成），**不改** `main.ts`、`BattleEngine`、`OpenBattleScene`、图鉴渲染或刷新器。`registry.ts` 的 glob、`SPECIES`、图鉴、`SpawnManager`、`BattleEngine`、`createPartner` 都会自动识别。

**步骤**

1. 选定 `id`（小写字母开头，`[a-z0-9-]`，2–40 字符）、唯一 `no`、`name/title`、`rarity`、`element`、`model`（= manifest actor id）。`baseStats` 四项正整数；设计 2–4 个技能（见 §5.3 的合法范围）；至少一个 `category:'attack', cooldown:0`；非 starter 必须有 `spawn {habitat:[...],weight,levelRange:[min,max]}`（habitat ∈ `meadow|lakeside|forest`；`starter:true` 则必须 `spawn:null`，当前只有 yaya 作为初始伙伴，`STARTER_SPECIES_ID` 硬编码为 yaya）。
2. 新建 `src/content/packs/xingya-open/spirits/<id>.json`。示例（新野生星灵，权重 2.0，森林稀有）：
   ```json
   {
     "id": "moonferret", "no": 7, "name": "月貂", "title": "月绒星灵",
     "rarity": "rare", "element": "star", "model": "moonferret",
     "description": "喜欢在星露林月光下打滚的长身小星灵……",
     "baseStats": { "hp": 48, "atk": 15, "def": 10, "spd": 14 },
     "skills": [
       { "id": "moon-pounce", "name": "月绒扑扑", "element": "star", "category": "attack", "power": 12, "cooldown": 0, "description": "轻快地扑一下，随时可用。" },
       { "id": "moon-slash", "name": "星月回旋", "element": "star", "category": "attack", "power": 24, "cooldown": 1, "description": "转个圈甩出星月弧光，需要休息 1 回合。" },
       { "id": "moon-veil", "name": "月纱护身", "element": "star", "category": "status", "power": 0, "cooldown": 2, "description": "披上月光轻纱，自己防御提高 1 级（3 回合）。", "effect": { "kind": "buff", "target": "self", "stat": "def", "stages": 1, "turns": 3 } }
     ],
     "spawn": { "habitat": ["forest"], "weight": 2.0, "levelRange": [3, 4] },
     "intro": "……（出现时读的短句）", "captureLine": "……", "faintLine": "……",
     "modelingNote": "设计特征说明"
   }
   ```
   （测试示例里的虚构内容不要真的提交除非真的做了美术并通过评审；`spawn` 权重需按 §7.2 重算整体分布。）
3. **美术**（必须在 `tools/art/` 用 `PixelCore.Surface` 代码绘制，**不得 AI 生图**）：新建或扩展 `tools/art/spirits-*.js`，提供世界图 + 战斗 idle/bob 两帧（可与现有 M1/M2 文件同模式：`PixelCore.Surface(w,h)`、`S.x/y/rect/poly/ellipse/line/set...`）；在 `tools/art/bake.html` 的 `<script>` 引入新 JS、在 `window.BAKE` 注册返回 dataURL 的函数；在 `scripts/bake-art.mjs` 加输出循环（保存到 `public/assets/pixel/extra/` 或 `public/assets/pixel/open/`）。运行 `pnpm art:bake`（或 `node scripts/bake-art.mjs`），确认 `errors 0`。当前生成器分组：`spirits-extra.js`（风铃雀、露露蜗世界图）、`spirits-m1.js`（铃铃兔、星灯鸮）、`spirits-m2.js`（星尾狐、星角鹿）、`world-open.js`（开放世界）。新物种需过「无文字辨识度」评审，产出评审板；用户明确要求不像就重建。
4. `src/content/packs/xingya-open/model-manifest.json`：在 `assets` 加世界图/战斗两帧/肖像条目（`src` 相对 `public/`，如 `assets/pixel/extra/moonferret-world.png`；`kind:'image'`；spritesheet 需 `frameWidth/frameHeight`）；在 `actors` 加该 actor，示例：
   ```json
   {
     "id": "moonferret", "name": "月貂",
     "world": { "kind": "wild", "texture": "moonferretWorld", "frame": 0, "origin": [0.5, 0.95], "depth": 4, "bobAmp": 2, "bobDurationMs": 620, "interactionRadiusBonus": 10, "blockOffset": 0, "autoApproachOffset": 0, "friendMark": { "texture": "pixelStar", "offsetY": -40, "bobAmp": 1.2, "bobFreq": 2, "rotateMs": 4200, "scale": 0.45 } },
     "battle": { "textures": ["moonferretIdle", "moonferretBob"], "origin": [0.5, 1], "x": 154, "y": 190, "depth": 4, "motion": { "type": "frameSwap", "intervalMs": 620 } },
     "ui": { "portrait": "assets/pixel/extra/moonferret-world.png" }
   }
   ```
   字段说明：`world.kind` 必须 `wild`（野生/伙伴跟随/图鉴都读它）；`world.texture` 对应 manifest asset key（或已有 `dots`/`pixelStar`）；`frame` 为初始帧（spritesheet 用，普通图写 0）；`origin` 归一化锚点（`[0.5,1]` 底边中央，常 `[0.5,0.95]`）；`depth` 场景基础深度；`bobAmp/bobDurationMs` 用于伙伴呼吸浮动（野生视图按这些生成 tween）；`interactionRadiusBonus/blockOffset/autoApproachOffset` 为旧模型字段，现开放世界场景目前只读 texture/frame/origin/bob；保留即可；`battle.textures` 第一张为 idle，第二张（可选）frameSwap 呼吸帧；`battle.origin/x/y/depth/motion`（`frameSwap:intervalMs` 或 `float:toY,durationMs` 或 `scaleY`）——实际敌人/伙伴 x/y 由场景固定 150/318/190，manifest x/y 用于 hero/旧逻辑，保留一致即可；`ui.portrait` 指向 PNG（图鉴/伙伴/头像/结果卡）。所有引用必须存在于 `assets`。
5. 训练/测试：`pnpm run validate:content`（`open-content` + `open-world` + 旧 content/generator）→ `pnpm exec tsc --noEmit`、`pnpm exec vitest run`；**更新被新物种数量/列表钉住的测试**：`tests/open-content.test.ts` 的 `toHaveLength(10)`、`WILD_SPECIES).toHaveLength(9)`、`Object.keys(SPECIES_BY_ID)).toHaveLength(10)`；`tests/open-spawn.test.ts` 的 ordered 列表（当前 9 个野生 id，加入新 id 并保持权重递减，否则重排/调权）；E2E 中如 `.codex-card.locked` 计数（当前 9）、`spawn-weights-v7` 的 9 个野生权重输入、标题/捕获数断言等（grep `locked`/`toHaveLength(9)`/`toHaveLength(10)`）。然后 `pnpm run build`、重启生产预览并跑完整 E2E+`--offline`（见 §8）。
6. 可选：若新物种有特殊机制（新元素/稀有度/新技能效果/新状态），按 §7.4 同步改动；若是新 starter（替换 yaya）：需改 `STARTER_SPECIES_ID`（defaults.ts）、`registry.ts` 的 `STARTER_SPECIES` 取 id、旧档迁移、`makeNewProgress/starterRosterEntry`、测试与文档，并在 JSON 中让旧 starter 不再是 starter 或保留为不可野生？当前设计只有 yaya 是 starter；**不要同时有多个 `starter:true` 而 `STARTER_SPECIES_ID` 只指一个**，会造成图鉴/初始伙伴/迁移不一致。

**清单速记**：`spirits/<id>.json` ＋ `model-manifest.json`（assets+actor）＋ PNG（`public/assets/pixel/...`）＋ 重新烘焙（若用代码美术）＋ 测试计数/权重更新 ＋ 辨识度评审板 ＋ 截图验收。**不需要**改 `main.ts`/`BattleEngine`/图鉴/刷新器的物种分支。

### 7.2 调整刷新、栖息地与稀有度分布

- 规则位置：区域权重与矩形 `src/open/worldData.ts SPAWN_ZONES`；物种栖息地/权重/等级范围 `src/content/packs/xingya-open/spirits/*.json` 的 `spawn`；初始/上限/间隔/最小距离 `SpawnManager` 默认 opts；初始批次森林物种保底在 `SpawnManager.startDay`（`hasForest` 检查 habitat 含 forest 并用 `spawnOne({zoneId:'forest'})` 替换最后一只）。
- 公式：`P(s)=Σ_z Zw(z) * [z∈habitat(s)] * W(s)/Σ_{t∈z}W(t)`；稀有度总概率按 `rarity` 汇总。当前值见 §5.6。
- 约束：`tests/open-spawn.test.ts` 强制：10000 次采样 `common > uncommon > rare > legendary`；`20 < legendary < 150`（即 0.2%–1.5%）；且 `lulu > lingling-rabbit > starlamp-owl > starfox > stardeer` 每只递减。新增/调权重后先算理论概率（脚本或手算），改权重直到满足，再跑单测；如果新物种插入顺序需同时更新 ordered 数组与（必要时）E2E/文档。
- 若新增栖息地/区域：见 §7.5；`SpawnManager.pickSpecies` 动态读取 `WILD_SPECIES` 与 `SPAWN_ZONES`，无须改刷新器（但 `SpawnZoneId` 联合类型与 `catalog.ts` 的 habitat 允许值要改）。
- 初始保底只影响 `startDay` 的一次替换（不改变全局采样概率的断言口径——单测用 `pickZone/pickSpecies` 直接采样）；若调小 `initialSpawns`/`maxActive` 注意保底替换逻辑（`spawned.length>0` 时）与测试。`setDayPhase('day')` 重新 `startDay` 也会获得初始批量。

### 7.3 题库与战斗出题扩展

**当前数据流**：`public`→无；内置题库来源是 `src/content/packs/rongrong-meadow/questions/builtin.json`（`BUILTIN_QUESTIONS` via `content/registry.ts`）→ `QuestionRepository` 叠加 `save.parent`（`customQuestions`、`overrides`、`deletedBuiltinIds`）→ `pickBattleQuestion` 以约 50% 概率抽题库（`language/life` 全过；`math` 过 `bankMathAllowed`）＋50% 调 `generateArithmeticQuestion/generateInviteQuestion` 实时生成；`BattleQuizGate` 生成 `QuestionRecord`，`main.renderBattleQuiz` 渲染（选项按钮 2–4 个、`data-quiz-option`、题面 `#quizPrompt`、读题 `#quizRead`、反馈 `#quizFeedback`）。

**方式 A：家长中心添加（推荐给家长/不改代码）**
1. 标题/暂停 → 家长中心 → 回答随机 2–9 乘法门禁 → 「题库管理」→ `＋ 新增题目`。
2. 填写：分类（math/language/life）、知识点、难度、启用/停用、题干 `prompt`、朗读文本 `readAloud`（留空=题干）、2–4 个选项（A–D 空项会被裁掉并重排正确下标）、正确答案、提示 `hint`、讲解 `explain`。保存后写 `save.parent.customQuestions`（`source:'parent'`，id `parent.custom.NNN`），立即进入题库池（下次出题生效；无需刷新）。
3. **数学类要让战斗抽到**：题干必须是可解析的 `a op b = ?` 格式（`+`、`-`/`−`、`×`/`*`、`÷`/`/`），且运算在「学习与模式」中开启、操作数与答案结果 ≤ `mathMax`（UI 新增表单不写 `constraints`，但 `bankMathAllowed` 会解析题面并取正确选项的数值作为结果；答案选项必须是数字文本）。若不符合（如应用题文字），会被战斗题库池保守跳过（仍可管理/导出，不会报错）。非数学（语言/生活）题不校验运算/上限，启用即进入题库池。
4. 题库页支持搜索、按分类筛选、编辑、停用/启用、删除内置题（写入 `deletedBuiltinIds`，可恢复原题）、导出/导入 JSON（`QuestionPackFile{schemaVersion:1,id,name,version,questions}`；导入到 customQuestions，`source` 变 imported，id 冲突加后缀）。
5. 停用题不会进战斗；删除内置题等同从题库隐藏（恢复原题可恢复）。

**方式 B：直接编辑内置题库 JSON（开发/内容扩充）**
- 文件 `src/content/packs/rongrong-meadow/questions/builtin.json`（数组）。每条须通过 `validateQuestionRecord`：`id`(3–80 字母数字._-)、`type:'choice'`、`category` math/language/life、`skill` 非空、`difficulty` 1–3、`prompt/readAloud/hint/explain` 非空、`options` 2–4 个不重复非空、`answer` 索引、`source:'builtin'`、`enabled` 布尔、`tags` 数组。可选 `media.visual`（dots/groups，`op` +/−）与 `constraints`：数学题建议同时提供 `{operators:['+']|['-']|['×']|['÷']（或 operation:'add'|'sub'|'mul'|'div'）, maxNumber, operands:[a,b], result}`，否则靠题面解析（保守：解析失败被跳过）。旧 `tests/content.test.ts`/`validation.ts` 会校验内置题总数/运算符；改数量时更新 `tests/content.test.ts` 与 `tests/open-learning.test.ts`（如停用 lang.builtin.01 的用例）。
- 改完内置题后检查 `tests/generator`/`repository` 旧归档单测是否对 `BUILTIN_QUESTIONS` 数量/内容有硬编码，必要时同步。

**方式 C：新增/扩展“生成题”题型或类别**
- 现有生成仅 `generateArithmeticQuestion`（算术，category math）和 `generateInviteQuestion`；`pickBattleQuestion` 决定混合。要加入新生成题型（例如看图、拼音、生活常识自动题）：① 在 `app/questions.ts` 写生成器返回合法 `QuestionRecord`（choice、2–4 个不重复选项、answer 下标、prompt/readAloud/hint/explain、source:'generated'、category 可为现有或扩展 `QuestionCategory`）；② 在 `learning.pickBattleQuestion` 中纳入混合策略（例如按权重/设置选用新生成器）；③ 若增加 category 枚举，更新 `types.ts`、`validation.ts`（CATEGORIES）、`parentCenter` 的筛选/表单标签/CAT_LABEL、`open-learning.bankMathAllowed`（非 math 默认放行）、`e2e` 断言/题库筛选；④ UI 选项网格天然支持 2–4 个文本按钮，但若 >4、图片选项或需要特殊输入，改 `renderBattleQuiz`/`answerBattleQuiz` 与校验；⑤ 单测确定性覆盖新题型与 `settings`/题库混合边界。
- 出题配比目前硬编码在 `pickBattleQuestion` 的 `rng() < 0.5`；若要做成家长可配设置需按 §6 增加 `Settings` 字段并在 `normalizeSettings`/家长中心接线。**邀请题** `requestInvite` 用 `invite:true` 走温柔池；若扩展新题型给邀请题用需保持其 ≤5 加减或非算术温柔题，并在单测中验证。
- 不要在 `main.ts` 里重新写一套抽题逻辑；保持 `pickBattleQuestion` 纯函数可单测、`BattleQuizGate` 只做门禁。
- QA 接口：`window.__XX__.getState().battle.quiz`（当前题的 prompt/options/answer/category/source/quizSource/operator）与 `quizHistory`、`debug.setQuizRngSeed(seed)` 用于确定性测试；它们仅测试使用，**不是普通 UI**。

### 7.4 新增/修改技能、属性、稀有度、战斗效果

- **新技能（仅用现有机制）**：直接在 `spirits/<id>.json` 的 `skills` 加一个合法技能（用现有 attack/status + heal/buff/debuff）。UI 技能类型色 `skillType()` 自动按规则分类；无需改代码。
- **新属性（如 'ice'）**：`open/types.ts` 的 `ElementId` 联合 + `open/rules.ts` 的 `ELEMENTS`/`ELEMENT_ORDER`（含 name/color/softColor/strongAgainst/weakAgainst/blurb）；`open/catalog.ts` 自动按 ELEMENTS 校验；`main.ts renderBattleCommand` 顶部硬编码的克制提示文案；`SKILL_TYPES` 颜色无需变（按技能功能分色，不按元素）；`OpenBattleScene` 的元素特效颜色 `ELEMENT_COLORS`（`src/open/scenes/OpenBattleScene.ts` 顶部，缺键会 undefined 颜色）需补；`tests/open-battle.test.ts` 属性克制/伤害断言；E2E 如元素徽章文案。新增属性会改变既有属性相克表（请同步更新 strong/weak）；确保总循环/克制关系符合设计。
- **新稀有度（如 'mythic'）**：`types.ts RarityId` + `rules.ts RARITIES` + `RARITY_ORDER`（若测试/统计使用）；`catalog.ts` 自动校验；`tests/open-spawn` 的 `tiers` 初始对象（在测试里硬编码四个 rarity 键）与概率断言要更新；图鉴/战斗稀有度读 `RARITIES` 自动显示（stars/name/color），`xpBonus` 影响经验；若加高于 legendary 的稀有度，重算权重与概率约束；`Settings`/存档元数据无稀有度枚举（不用迁移）。
- **新技能效果 kind / 新状态（如护盾、持续伤害）**：
  1. `open/types.ts SkillEffect.kind` 与相关字段；`open/catalog.ts` 的 effect 校验分支（healRatio/stages/turns 等规则）；
  2. `open/rules.ts` `skillType()`（若是辅助类要归入 defense/buff/heal/debuff 或新增 `SkillType` 与 `SKILL_TYPES` 颜色/标签，`SKILL_TYPES` 的 `Object.values` 数量断言在测试里）；
  3. `open/battleEngine.ts`：`applyEffect` 实现新逻辑、新增 `BattleEvent` 变体、AI/状态持续时间/胜负判定；`Combatant/StatMod` 扩字段；`calculateDamage` 若受影响；
  4. `open/scenes/OpenBattleScene.ts`：新增视觉 async 方法（或复用现有），`ELEMENT_COLORS`/粒子；
  5. `main.ts`：`updateBattleHud` 状态 chips 若新状态；`playBattleEventVisual` 映射新事件（日志/特效/等待）；`renderBattleCommand`/`skillKindLabel`/`skillType` UI 标签/说明；`renderBattleQuiz` 不受影响；`BattleState` 若需追踪；
  6. `tests/open-battle.test.ts`（公式/效果/先后手/胜负）、`tests/open-content.test.ts`/`catalog` 校验、`tests/open-learning.test.ts` skillType/颜色数量；E2E 可能需新断言。确保 `OpenBattleScene` 的 `effectKind` 参数对 status 招式传对。
- **平衡数值**：`rules.ts` 中的公式常量/成长/经验/倍率与物种 JSON `baseStats`/技能 power/cooldown/weight。改后重跑 `tests/open-battle.test.ts`（有“level 1 对 1 合理伤害/HP 范围”“x 回合内结束”等断言，可能需调整阈值/期望并保证仍 4 岁友好）；全局刷新概率用 §7.2 重算并更新 `open-spawn.test.ts`。

### 7.5 地图、区域与刷新区扩展

**改现有地图**：`tools/art/world-open.js`（常量为 `T=32, COLS=50, ROWS=30, W=1600, H=960`，顶部 `TOWN`, `BUILDINGS`, `LAKE`, `PATHS`，内部 `drawHome/drawShop/drawClinic` 等绘制函数，`build(seed)` 负责放置/绘制/碰撞）。修改后运行 `node scripts/bake-art.mjs`（`BAKE.openWorld()` 同时生成 `public/assets/pixel/open/xingya-open-world.png` 与 `open-world-collision.json`）。然后**同步** `src/open/worldData.ts` 中 `OPEN_WORLD`/`TOWN_RECT`/`LAKE`/`BUILDINGS` door 坐标/`SPAWN_ZONES`/`regionAt`；如果世界尺寸改变，还需同步 `content/defaults.ts OPEN_START`（以及 `save.ts normalizeSave` 里硬编码的 x∈[24,1576]、y∈[40,930] 夹紧范围）、`OpenWorldScene` 相机/边界自动读 OPEN_WORLD、`world-open.js` 的 W/H/COLS/ROWS。运行 `tests/open-world.test.ts`（地图尺寸、碰撞、BFS、门点可达、SPAWN_ZONES 可达样本、城镇无刷新区、走廊连通）与 `open-spawn.test.ts`（500 批次位置合法）。**别只改 PNG 不改碰撞**——移动/寻路/刷新都依赖 collision JSON；反之亦然。

**新增区域/刷新区**：
1. `src/open/types.ts` `SpawnZoneId` 增加新 id（如 `'beach'`）；同时把 `src/open/scenes/OpenWorldScene.ts debugForceSpawn` 与 `src/main.ts debug.spawn` 的 `zoneId` 参数类型改为 `SpawnZoneId`（目前硬编码三个字面量联合）。
2. `worldData.ts`：在 `SPAWN_ZONES` 添加矩形与 `weight`（所有 zone 权重和为 1 非强制但请保持）；`REGIONS` 加条目（`id,name,kicker,subtitle`）；更新 `regionAt(x,y)` 判定顺序；必要时 `LAKE/TOWN_RECT` 等。
3. `worldData.ts` 无需专门的绘制——新地形要在 `tools/art/world-open.js` 画出并在 `build` 中注册碰撞（用 `blockRect/blockCircle` 或自定义），重烘。确保区域内有足够可达、非 blocked 的 tile（`tests/open-world` 可按 `SPAWN_ZONES` 动态检查；`open-spawn.test` 会验证你放进新区域的物种能落在区域内/可达）。`tests/open-spawn.test.ts` 中 `SPAWN_ZONES` 的引用保持；若新 zone 的权重显著，重算 §7.2 的理论概率并更新断言/文档。
4. 物种 JSON `spawn.habitat` 可加入新 zone id；`catalog.ts` 的 habitat 合法列表（当前硬编码三值）要加；`SpawnManager` 自动读 zones/catalog，无需 switch；初始 batch 的森林保底逻辑按 habitat 包含 forest，如新区域要保底需扩展该逻辑。
5. 主题/音乐：`main.ts themeForRegion(regionId)` 目前 forest→startower，其他→meadow；新区域若需要新主题，改这里 + 在 `app/audio.ts TRACKS/theme` 或复用已有主题。`regionAt` 变动的 HUD 显示自动跟随；`tests/open-world`/E2E 可能断言区域名。
6. 截图与文档更新（新区域地图/夜/雨等）。

**新增/修改建筑与城镇服务**（当前商店/医馆只是外观+占位）：
- 需要同时改：`tools/art/world-open.js` 的 `BUILDINGS` 数组（id,name,x,y,w,h,doorX,doorY，及 draw 函数/绘制调用与碰撞）→ bake；`src/open/worldData.ts` 的 `BuildingId` 联合、`TownServiceDef`/`TOWN_SERVICES`（`available:false` 字面量目前要改成 `boolean` 才能开放）、`BUILDINGS` 条目（`door` 点；`service` 可选）；`src/open/types.ts` 的 `WorldNear` 联合（buildingId/service 联合及 `available`）及 `WorldPublicState.near` 类型字段；`OpenWorldScene.computeNear`（door 距≤46）与 `main.ts onWorldState` 的 `building` 气泡/CTA 分支、`onExploreAction`、`openTownService(id)`（当前签名 `'shop'|'clinic'`，新建筑需扩展类型/处理，实际功能在这里开 UI，如商店购买、医院治疗——注意当前游戏规则伙伴战后自动满血、无持久伤害，医院设计需先想清用途）；`tests/open-world.test.ts` 建筑 footprint/door 可达断言（会按 `BUILDINGS` 动态？查看实际测试；确保新建筑被检查）、`open-spawn` 位置不能落镇内、E2E/截图。 
- 新增服务占位时至少要让玩家走到门口看到名字/描述/占位话；不要破坏 `城镇内无自然刷怪`。
 
### 7.6 UI / 布局 / 触屏 / 样式

- 样式 import 顺序（`src/main.ts` 顶部）：`./style.css` → `./open.css` → `./open-layout.css`，后面的规则覆盖前面；改响应式布局优先改 `open-layout.css`（V3 探索媒体查询在文件尾部）并避免旧 `open.css`/`style.css` 的高优先级规则反向覆盖（历史踩过旧 `56vh` 规则造成竖屏空白）。`index.html` 没有 `<link rel=stylesheet>`，CSS 通过 main.ts import 由 Vite 注入。
- 根 `#app` 状态属性：`data-screen="title|explore|battle"`、`data-layout="portrait|landscape"`、`data-compact="true|false"`（`applyLayout`）、`data-phase="day|night"`（时钟）。许多 CSS 选择器依赖这些属性（如 `#app[data-screen="explore"] #stage { grid-template-rows: ... }`、`#app[data-layout="portrait"] ...`、`[data-compact="true"] ...`）。不要随意改名/删除。
- **布局结构**：
  - 标题：`#title-screen` 全屏 overlay（`.title-bg` 旧全景、`.title-inner`、`#btnTitlePrimary/btnTitleRestart/btnTitleParent`、`#titleSaveNote`），`.title-fox/.title-deer/.title-sparrow` 装饰。
  - 探索（`#app[data-screen="explore"] #stage` 网格）：`#hud-explore` 顶栏（`.world-card` 内 `#locKicker/#locName/#regionTag/#worldSub/.day-clock`：`#dayPhaseText/#dayNumber/#dayTimer/#dayBarFill`；`#partnerChip` 头像/名称；`.hud-tr` 声音/暂停）、`#viewport`（`#game-host` canvas、`#night-overlay`、`#hud-explore`里的 `#bubble`）、`#deck`（`#explore-deck` 大 CTA `#exploreCta/#exploreCtaLabel` + `#exploreHint` + 图鉴 `#btnCodex`/伙伴 `#btnSpirit`/一键回家 `#btnGoHome`；战斗面板 `#battle-panel` 同挂 #deck）。桌面默认行高 84/1fr/112；宽横屏（`(orientation:landscape) and (max-width:1050px)` 或 `(orientation:landscape) and (min-aspect-ratio:19/10)`）为 **50px / 1fr / 58px** 轻量深青工具条（顶栏隐藏 kicker/tag/sub/partner-cap/day-bar，只显示区域名+昼夜/天数/倒计时+伙伴头像名等级+声音/暂停；底栏 CTA 46px + 内联提示 + 图鉴/伙伴/一键回家 ≥44px）；竖屏 `#app[data-layout="portrait"]` 行 74/1fr/174，底部 `#explore-deck` 纵向（CTA+提示+三按钮行），顶栏隐藏 partner-chip 等。历史测试要求 10 视口下：宽横屏 top≤54、bottom≤66、mapPercent≥72、关键目标≥43.5（实际44）px、无文字裁切/横向溢出；桌面保持 84/112；竖屏保持 74/174。
  - 战斗（`#app[data-screen="battle"]`）：三区域互不重叠（HUD / 舞台 / 面板）：`#hud-battle` 双卡（`.battle-card.foe-card/.ally-card`：`#enemyName/#enemyRarity/#enemyLevel/#enemyElement/#enemyHpFill/#enemyHpText/#enemyStatus`；`#partnerNameBattle/#partnerRarity/#partnerLevel/#partnerElement/#partnerXpText/#partnerHpFill/#partnerHpText/#partnerStatus`；`#battleRoundChip`、`#btnBattlePause`）；`#viewport` 里的等比 480×270 舞台（`#game-host` canvas 居中）；`#battle-panel`（DOM 指令/答题/邀请/结果，横屏在右侧栏 30%+、竖屏下栏；见 §5.7/5.11）。**不要再把面板绝对定位盖在舞台底部**（第二轮 bug；E2E 用 Phaser `debugActors()` 与 DOM rect 做无交叠断言，10 视口 × command/quiz/cooldown/result 四态）。改舞台角色坐标/缩放/面板高度要重跑全量几何断言。
  - 弹层：`#night-overlay`（z-index 在 canvas 上、HUD 下，pointer-events none，夜色/月/星/提示；`data-phase=night` 时 `#game-host` 做暗色 filter）；`#rest-overlay`（晚安层，z-index 200）；`#modal-root`/`#modal-panel`（`openModal(html,{wide?,noAudio?})`、`closeModal`；`modalOpen` 状态 + `open:lock`；`data-action="close"` 自动绑定，`data-pause` 自动绑定 pause menu 动作）；`#toast-root`（`toast()` 动态插入，`positionToasts` 避让）；退出提示层 `#exit-overlay`（由 saveAndExit 创建/显示，含回到标题/继续游戏）。
- **新按钮/控件**：`<button type="button" aria-label/title>`；触控目标 ≥44px；用现有 `.px-btn`（primary/cool/dark/small/ghost 等）、`.dock-btn`、`.pixel-round-btn`、`--gold/--cream/--dew/--font-title/--u` 等设计变量，保持像素硬边/深青+暖金风格；在 `main.ts bindUi()` 绑定；若按钮只在某屏使用由 `setScreen` 显隐父容器；测试需更新目标列表/截图。不要用 emoji 作核心图标（现有 `⌂` 为文本符号，可接受），不引入外链字体/图片。
- **响应式与防遮挡**：探索角色/伙伴不被 HUD/底栏/按钮遮挡；toast 不盖底栏按钮（`positionToasts` 动态避让）；战斗三舞台角色（敌人/伙伴/萱萱）不可被 HUD 卡片/回合/暂停/面板遮挡、不可被画布裁切；任何屏幕无横向滚动（`document.scrollingElement.scrollWidth <= innerWidth`）。测试视口：`1446×791`、`1440×810`、`1366×768`、`844×390`、`932×430`、`915×412`、`390×844`、`360×740`、`906×405@deviceScaleFactor:2`（物理截图 1812×810）、`1812×810`。新增布局改动要保证这些断言/截图继续过。
- **文本与可读性**：孩子端文案简短、中文、无失败羞辱；家长/说明可用稍长；最小字号保持手机可读（约 11–12px+，重要按钮更大）；关键数字用等宽/清晰字重；英文标识只出现在代码/ID 中，不显示给孩子。
- **修改 DOM id/类**：E2E 脚本大量依赖 ID（如 `#exploreCta`、`#btnGoHome`、`#pcOp-mul`、`[data-bs-skill]`、`[data-quiz-option]`、`#gateQuestion`、`#gateAnswer`、`#gateGo`、`.q-item`、`[data-action="toggle"]`、`#codexGrid`、`.codex-card[data-species]`、`[data-codex-partner]`、`#partnerModal` 等）与 `data-*` 属性；改这些必须同步改 `scripts/e2e-open.mjs` 与（如文档截图/说明）。

### 7.7 美术资产与烘焙（tools/art）

- **只用代码像素画**：`tools/pixel-src/pixel-core.js` 提供 `PixelCore.Surface` 等；`tools/art/*.js` 用设计坐标画轮廓/颜色/像素点；`world-open.js` 是 IIFE 挂 `global.PixelOpenWorld = {build, T, COLS, ROWS, W, H}`；`spirits-extra.js` → `PixelExtra`，`spirits-m1.js` → `PixelM1`，`spirits-m2.js` → `PixelM2`。新绘制函数放在对应/新 JS（新 JS 要在 `tools/art/bake.html` `<script src>` 引入并注册 `window.BAKE.<fn>` 返回 PNG dataURL 或 `{png,collision,meta}`）。
- **烘焙器**：`scripts/bake-art.mjs` 用 Playwright 打开 `tools/art/bake.html`（`file://`），依次执行 `BAKE.*` 写 PNG 到 `public/assets/pixel/...`；输出：旧 M0/M1 资源（`sparrow-v2-*`、`lulu-world`、rabbit/owl 世界+战斗）、M2（starfox/stardeer 世界+战斗 idle/bob）、开放世界 `public/assets/pixel/open/xingya-open-world.png` + `open-world-collision.json`（含 meta `{seed,treeCount,buildings,blockedTiles,totalTiles}`）、icons、`extra-meta.json`、旧 rotation/grass/flower/butterfly。命令 `pnpm run art:bake`（= `node scripts/bake-art.mjs`）。烘焙会覆盖公有 PNG，**运行中的 `dist/` 不会自动更新**，需要 `pnpm run build` 重打包并重启预览（PWA precache 按构建文件列表生成）。`bake-art.mjs` 里若加新物种，沿用 `for (const [file,fn,arg] of [...])` 的保存循环即可。
- **评审/验收**：新星灵或重画后 `docs/review-spirits-*.png`（可用 Pillow/脚本把世界图+战斗帧+标注拼成评审板）；自检“不靠文字一眼辨认”；截图 `docs/screenshots/open-*`（真实游戏）。目前星尾狐/星角鹿自检通过但**待用户最终目检**（若判定不像要重建，不做小修硬解释）。
- **不要**引入 AI 生成图片、外链素材、非原创贴图；不要把世界图直接放大当战斗图（现有做法是同设计函数按不同比例 `painter(S,k)` 重绘）。

### 7.8 音频与语音

- `app/audio.ts` `TRACKS` 列表（10 首：`meadow-morning-a/b`、`friendship-duel-a/b`、`festival-waltz-a/b`、`journey-dawn-a/b`、`startower-a/b`，字段 `{id,title,theme,file,description}`；文件位于 `public/assets/bgm/tracks/<id>.mp3`，封面 jpg 同目录）。加新曲目：放 mp3（jpg 可选）→ 在 `TRACKS` 加条目（`theme` 决定在 `bgmTheme:'auto'` 时是否随场景选中）→ 若新 `theme` 在 `main.ts themeForScreen/themeForRegion` 里映射；PWA 的 runtimeCaching 用 `/assets/bgm/tracks/.*\.(?:mp3|jpg)` CacheFirst 缓存 `xx-bgm-v1`（首次播放才缓存，离线不保证未播曲目）。`bgmTheme:'all'` 随机/顺序跨全部；`bgmMode` 随机/顺序/关；`musicOn/sfxOn/voiceOn` 与音量由 `configure(settings)` 应用。
- 场景主题：标题 `journey`；探索默认 `meadow`、forest `startower`；战斗 `friendship`。音效：`click/open/close/correct/wrong/star/reward/bell/leaf/step/...`（见 `audio.ts` `sfx` switch）。答对/答错/捕获/入夜/按钮均有语音或音效；语音用 `speechSynthesis` 中文（`speak(text,{rate})`，环境没有中文 voice 会静默/默认音色）。`reduceMotion` 影响延迟（350 vs 650ms）和战斗粒子/抖屏。
- 新动作音效或语音文案直接调用 `audio.sfx('...')`/`audio.speak(...)`；需要新 SFX 名在 `AudioManager` switch 添加合成逻辑；不要在 `main.ts` 直接 new Audio 绕过统一管理。

### 7.9 PWA / 离线 / 构建

- `vite.config.ts`：`base:'./'`；`VitePWA({registerType:'autoUpdate', injectRegister:'auto', includeAssets:['icons/...'], manifest{name:'萱萱的星灵世界',short_name:'星灵世界',display:'standalone',orientation:'any',start_url:'./index.html',scope:'./',icons(...)}, workbox{globPatterns:['**/*.{js,css,html,png,json,webmanifest,svg,ico}'],maximumFileSizeToCacheInBytes:8MB, cleanupOutdatedCaches, clientsClaim, skipWaiting, runtimeCaching:[BGM/jpg CacheFirst cacheName 'xx-bgm-v1', expiration 24/30d]}, devOptions:{enabled:false} })`。`pnpm run build` 生成 `dist/{index.html,assets/*,sw.js,workbox-*.js,manifest.webmanifest,registerSW.js}`；当前约预缓存 75 条 / 2.3MB。所有放在 `public/` 且扩展名匹配的 PNG/JSON 会自动进预缓存清单（世界 PNG/碰撞 JSON、星灵贴图、题库 JSON 内嵌进 JS bundle 非必需）。新增外部资源若不在 glob 中需改 globPatterns 或 runtimeCaching。
- 离线验证：`pnpm run build` → `pnpm run preview`（本机 127.0.0.1，不能用局域网 IP 因为没有安全上下文）→ 等 SW 接管（`e2e-open.mjs` 的离线测试：加载后等待 controller，`context.setOffline(true)`，reload，验证标题→探索→点击移动）。`--offline` E2E 只适合生产 preview（devOptions disabled，dev 下没 SW）。BGM 首次离线未缓存的曲目不能离线播；SMIL/语音依赖系统。临时测试用非 4173 端口，不污染用户预览。

---

## 8. 测试、QA 与调试接口

### 8.1 单测（Vitest，node 环境，`test.include=['tests/**/*.test.ts']`）

当前 **15 个 .test.ts + open-fixtures.ts，共 203 项**（`pnpm exec vitest run --reporter=dot`；历史报告 `docs/qa/unit-v3-report.json` 187 项、`e2e-v4-*` 等，最新一次运行用 `pnpm exec vitest run` 确认）。文件职责：

| 文件 | 覆盖 |
|---|---|
| `open-content.test.ts` (17) | 当前包：glob 自动发现 10 只、id/no 唯一、字段/技能/刷新/模型校验；manifest PNG 存在/尺寸/动画/actor 引用；扩展边界（只加 JSON+manifest 即可被 catalog/spawn 识别）；坏内容抛错；未知 id 抛错。**硬编码 10/9 数量**（新增物种同步改）。 |
| `open-battle.test.ts` (23) | 属性克制/伤害公式/STAB/浮动/等级成长；确定性完整回合流程（先手/后手、HP 归零即停、冷却、buff/debuff 阶段与回合、治疗上限、AI 可用性、各物种自然等级合理性、XP/升级）；按当前 6 物种数据提数值预期。 |
| `open-spawn.test.ts` (8) | 10000 次权重采样 rarity 顺序与 `<20..150`、物种顺序；初始/间隔/上限；500 批次位置（可达/不阻挡/非镇/距玩家/栖息地矩形/等级/互距）；夜间清空不刷；remove 后间隔重刷；forceSpawn habitat/level/安全；reset/异常配置。 |
| `open-daytime.test.ts` (22) | dayDuration、prepareDayOnLaunch（rested/day/night）、tickDay nightfall 边界、applyDayDurationChange、remaining/format 等。 |
| `open-world.test.ts` (12) | 读取真实 `open-world-collision.json`：尺寸/行数/二进制列、起点/城镇/BFS 可达；建筑中心阻挡、门口可走可达；各 SPAWN_ZONE 可达样本>30；town 走廊连通；town 无刷新区；坏网格拒绝/边界阻挡；圆碰撞/滑动；`map` 生成数据与 `worldData` 对照。 |
| `open-pathfinding.test.ts` (9) | `CollisionMap` 路径/绕障/最近可走点/水面点击/建筑门/扫掠防穿角/直线平滑；`findHomeArrivalPoint` 真实碰撞落点可达/不阻挡/距门≤46/不在建筑内。 |
| `open-learning.test.ts` (23) | 随机门禁（范围/变化/不连续重复）；模式语义（基础/强化/邀请）；无参/注入 gate 不碰引擎；历史/兼容；门禁答案校验；技能类型/颜色；题库+随机生成混合（来源、语言/生活/数学分类、停用/删除、8 题不重复、乘除/上限过滤、邀请温柔、history）。 |
| `open-exit.test.ts` (5) | `persistBeforeExit`：成功才关、保存失败不关、异常不关等。 |
| `open-audio.test.ts` (3) | 旧播放器静音/休眠生命周期。 |
| `save.test.ts` (30) | 设置归一化；v3 清洗（等级/xp/partner/roster/未知键/原型键）；v1/v2→v3 迁移；主/备份/恢复/导出/导入；`beginNewJourney` 保留设置题库重置 progress；day/settings 默认值。 |
| 归档旧测：`battle.test.ts`(10)、`content.test.ts`(9)、`generator.test.ts`(8)、`models.test.ts`(6)、`repository.test.ts`(8) | 旧 M0/M1 模块仍须绿；如果改 `BUILTIN_QUESTIONS` 数量/内容/旧 registry/旧 `battleSession` 可能受影响，需同步或经确认退役。 |

注意：`tests/open-fixtures.ts` 提供 `seededRng(seed)`、`collisionData`（Node fs 读真实 JSON）、`makeCollision()`（`new CollisionMap(collisionData).computeReachable(OPEN_START_POS)`）；新单测复用它。当前终端 `vitest run` 汇总为 15 文件 / 203 项通过；如用 JSON 报告，请用 `pnpm exec vitest run --reporter=json --outputFile=docs/qa/xxx.json`（不要用下面的危险写法）。

### 8.2 E2E（`scripts/e2e-open.mjs`，Playwright）

- 运行：`node scripts/e2e-open.mjs <BASE_URL> [--offline] [--report=<name>] [--only=<suite>] [--no-shots]`；默认 BASE `http://127.0.0.1:5190/`。Playwright 从 `playwright` 或 `C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright` 加载；若无 chromium.executablePath 则尝试已装 Chrome/Edge；不自动下载。报告写 `docs/qa/<basename(REPORT_NAME)>`（默认 `e2e-v3-dev.json` 名字旧，请显式给新名）；日志自行重定向（PowerShell `> docs/qa/xxx.log 2>&1`）；截图写 `docs/screenshots/open-<name>.png`（已有同名会被覆盖）。
- 当前 **6 组 suite**（`--only` 精确匹配名字）：`home-v4`（906×405@DPR2 白天回家/夜间确认取消/再次确认/晚安）；`home-hint-v4`（10 个视口循环：回家提示单行、探索几何）；`quiz-mix-v5`（题库+生成混合：40 题来源/分类、乘除 mathMax20、停用 lang.builtin.01）；`parent-learning`（1446/390 家长模式表单排版/保存/重置）；`full-flow`（1446×791 主流程：新档→探索→图鉴锁→战斗答题/强化/严格/轻松/邀请/捕获→伙伴切换→战斗色→战败移除→保存退出→夜晚→休眠→离线等）；以及一组按视口循环的 10 个 suite（`906x405-dpr2`、`1812x810`、`1446x791`、`1440x810`、`1366x768`、`844x390`、`932x430`、`915x412`、`390x844`、`360x740`），每个视口检查探索触控/几何/角色无遮挡、战斗 command/quiz/cooldown/result 无遮挡、≥44px、真实触摸/点击寻路、完整触屏答题→捕获→换伙伴、0 错误；`906x405-dpr2` 与 `1812x810` 另有夜间/回家/布局细节。`--offline` 时额外在最后验证 SW 离线重载→标题→探索→点击。
- 辅助函数（改 E2E 时复用）：`boot/explore/enter/state/save/shot/closeModal/teleport`、`parent(p,from)`（读 `#gateQuestion` 题面由 `calculate()` 算答案→填 `#gateAnswer`→`#gateGo`）、`setMode(p,mode,from)`、`meet(p,species,level)`（debug.clearSpawns→debug.spawn→debug.goToSpawn→读 CTA→点）、`leave(p)`/`finish(p)`/`answerQuiz(p,wrong?)`（**用 `window.__XX__.getState().battle.quiz` 的 prompt/options/answer 做 DOM 校验与点击，支持非算术题；答错一次验证不扣状态**）、`targets(p,selectors)`/`compactGeometry`/`explorationLayout(p,name,requireMoveHint)`/`homeHint`/`actorsClear(p,name,battle)` 等。`explorationLayout` 断言：canvas 填满地图轨道无黑边、轨道无缝贴底、像素比例误差<.02、compact 顶≤54 底≤66 且 mapPercent≥72、普通桌面 top=84 bottom=112、目标≥43.5px 在视口内不被 toast 盖、标签不裁切、页面无横向溢出；`actorsClear` 把 Phaser `debugActors()`（480×270 坐标系）按 canvas CSS rect 换屏幕坐标，与 HUD/面板/卡片 DOM rect 做不交叠+不裁出画布断言。**新增 UI/布局/物种/题库时更新这些断言而不是删除它们。**
- 报告 `tests[].ok`、`errors`、`runtimeErrors`、`screenshots`、`explorationLayouts`、`offline{requested,status,controlled,caches?}`、`passed/failed/ok`。当前期望：**189/189 passed，0 errors/runtimeErrors，offline.status=passed**。测试约需 5–8 分钟（10 视口×多状态 + 全流程）。若某 suite 要快速迭代：`--only=spawn-weights-v7`、`--only=quiz-mix-v5` 或 `--only=906x405-dpr2` 等；全量通过才可交付。
- 浏览器错误监控 `watch(p, errors)` 捕获 `pageerror/console.error/HTTP>=400/requestfailed`（忽略 `ERR_ABORTED`）；`suite` 结束断言 errors 为空并把 runtimeErrors 聚合。新功能加 DOM 时确保无 404 图片/console 报错。

### 8.3 `window.__XX__` QA/调试 API（`src/main.ts init` 内安装；仅自动化/控制台使用）

| API | 返回/作用 |
|---|---|
| `getState()` | `{screen, modalOpen, booted, resting, exiting, hasProgress, day:{day,phase,startedAt,endsAt}, partnerId, rosterCount, world: WorldPublicState\|null, battle: null\|{phase:'command'\|'won'\|'lost', uiPhase:'command'\|'skill-quiz'\|'invite-quiz'\|'quiz-feedback'\|'invite-intro'\|'result', round,busy,cooldowns:number[],playerHp,playerMax,enemyHp,enemyMax,enemySpeciesId,partnerSpeciesId,outcome,quiz:{prompt,options,answer,category,source,quizSource,operator}\|null,quizHistory:BattleQuizHistory[]}}` |
| `getSave()` | 深拷贝当前 `save` |
| `getCatalog()` | `[{id,no,name,rarity,element,skills:[name],starter}]` |
| `tracks` | 10 个 BGM id |
| `debug.teleport(x,y)` | 探索中安全传送（检查 reachable/不阻塞 r7）并清寻路；返回 bool |
| `debug.spawn(speciesId, level?, zoneId?)` | 强制在可达点生成一只野生（仅白天探索；用于确定性遇敌）；返回 `WildSpawn|null` |
| `debug.goToSpawn(spawnId)` | 把玩家移到该野生旁的安全可达点（探索中）返回 bool |
| `debug.listSpawns()` | `[{id,speciesId,level,x,y}]` |
| `debug.setDayRemaining(ms)` | 白天时设 `startedAt=Date.now()`、`endsAt=now+max(0,ms)` 并刷新时钟（用于快进夜晚）返回 bool；`setDayRemaining(0)` 后等主循环 250ms 变夜晚 |
| `debug.clearSpawns()` | 移除所有当前野生（走 removeWild→spawner.remove 重刷计时）返回 bool |
| `debug.nearestOpen()` | 玩家位置/朝向（同 getPlayerPosition） |
| `debug.worldDiagnostics()` | 探索中/暂停时：`{player,partnerId,partner:{x,y,texture,frame},actors:{hero,partner}(画布相对包围盒),navigation:{destination,waypoints},locked,phase,camera:{x,y,width,height,zoom}}` |
| `debug.battleDiagnostics()` | 战斗激活时 `{enemy,partner,hero}` 各 sprite 本地包围盒（480×270 舞台坐标） |
| `debug.setQuizRngSeed(seed)` | 战斗中将 gate.rng 设为 `mulberry32(hashSeed(seed))`，后续技能/邀请题可复现；返回 bool |
| `debug.quizHistory()` | 当前战斗已出题历史（id/prompt/category/source/quizSource/operator） |

**手动调试例**（在 Playwright/浏览器控制台）：
```js
await page.evaluate(() => window.__XX__.getState());
// 快进夜晚：
await page.evaluate(() => window.__XX__.debug.setDayRemaining(0));
await page.waitForFunction(() => window.__XX__.getState().day.phase === 'night');
// 确定性遇敌（默认白天探索）：
const sp = await page.evaluate(() => window.__XX__.debug.spawn('lulu', 1, 'meadow'));
await page.evaluate(id => window.__XX__.debug.goToSpawn(id), sp.id);
await page.locator('#exploreCta').click(); // 进入战斗
```
`debug.*` 是 QA/开发用，不要暴露到正常 UI，也不要在游戏逻辑里依赖它们（除了 `main` 的 debug 对象本身）。`OpenWorldScene` 还导出 `debugListSpawns/debugForceSpawn/debugTeleport/debugGoToSpawn/debugDiagnostics` 作为底层；`OpenBattleScene.debugActors()`。

### 8.4 常见排障（历史踩坑）

| 症状 | 根因/处理 |
|---|---|
| 页面卡在「正在准备星芽原野…」/ `open:booted` 收不到 | `bindGameEvents` 必须在 `new Phaser.Game` 之后调用；Phaser EventEmitter 回调只接单参数 payload（DOM 风格 `(event,payload)` 会导致 lock/dpad 等失效，历史已修）。 |
| 存档位置每次被重置到起点 | `OpenWorldScene.create` 先 `computeReachable(OPEN_START_POS)` 再判断存档点是否可达；没有可达图时所有点都 false。 |
| 模态打开角色还乱走/自动寻路不停 | `main` 通过 `game.events.emit('open:lock', modalOpen)` 锁场景；场景 `open:lock` 处理器只接受单布尔；`goHome/debugTeleport` 要 `stopNavigation`；场景 `pause` 也要清 path。 |
| 战斗面板盖住角色（1446×791/手机横屏） | 现在是 HUD/舞台/面板三独立分区（`open-layout.css`），面板为侧栏/下栏；不要回退成覆盖式绝对定位。 |
| 竖屏底部地图/按钮有空隙或被旧规则裁剪 | `open-layout.css` 的探索网格行必须与 `#stage` 实际高度匹配；旧 `56vh` 规则已删，新增规则注意媒体查询顺序与 `!important` 覆盖。 |
| 战斗捕获后伙伴没变/HP 棒提前跳终值 | 战斗暂停时 world 场景 `setPartner` 要立即更新实际 sprite；`displayHp` 在事件播放时更新而非直接读引擎终值（`playBattleEventVisual` 同步 `bs.displayHp`）。 |
| 旧 M1 题库“不见”/新题没抽到 | 家长中心 tab 现在是「题库管理」；数学自定义题必须满足可解析题面/约束且 ops/mathMax 放行；检查 `debug.quizHistory()`/`__XX__.getState().battle.quiz`。 |
| 烘焙后页面仍是旧 PNG / 离线缓存旧资源 | 运行 `pnpm run build` 重新生成 `dist` 与 SW 预缓存清单；浏览器旧 SW 可能需刷新/重新打开；`preview` 服务读 `dist`。`bake-art` 只更新 `public/` 源资产，不改 `dist`。 |
| E2E 莫名失败在某个视口/几何断言 | 先看报告 `errors/runtimeErrors` 与 `docs/screenshots/open-v3-fail-*.png`（失败截图命名 `v3-fail-<suite>.png`）；常见是新增按钮挤压/文字换行/新增 toast/布局改动、或 4173 没有最新 dist、或测试遗留状态（每次 suite 是新 context，但 full-flow 内部会跨步骤）。用 `--only=<suite>` + 单独日志定位。 |
| E2E 修改后报 `ERR_ASSERTION` 文案/状态不匹配 | 看 `scripts/e2e-open.mjs` 的具体断言；不要为通过测试而弱化断言，先判断是否 UI/文案/行为真的变了，更新断言与文档（如 tab 改名「题库管理」）。 |
| 4173 端口已占用 / 无服务 | `Get-NetTCPConnection -LocalPort 4173` 查进程；若没有服务 `pnpm run preview:lan`；用户交付预览不要无故杀；测试用 4189/5190，结束清理。 |
| 打包/类型报错 | `tsconfig` strict + `noImplicitOverride`；新 scene 方法注意 `override update`；`import.meta.glob` 类型由 `vite/client` 提供；JSON import 已开 `resolveJsonModule`。 |
| E2E/烘焙找不到浏览器 | Playwright 路径见 §2；没装浏览器时需先获用户授权安装或提供 Chrome/Edge 路径。不要自动安装软件。 |
| AI coder 通道 TIMEOUT/TRANSPORT/PI_AI_ERROR | 历史发生过 gpt-6.1-sol 通道失败；lead 在用户授权下临时接手或换 coder 会话（成功案例：coder-home3 medium effort）。保留已有改动、先写盘再跑全量；不要反复盲重试。 |
| 测试计数/旧单测因新增内容变红 | 更新被钉住的期望（§7.1 步骤 5、§7.3、§7.4）并在改动说明中写清原因；不要删除旧测试掩盖回归。 |
| ⚠️ `vitest list --json tests/xxx.test.ts` 把测试文件写成 JSON（实测事故） | **不要运行 `pnpm exec vitest list --json tests/xxx.test.ts`**：Vitest CLI 把 `--json` 后面的位置参数当成输出文件，会覆盖该测试文件导致 `No test suite found`、只剩 170 项。需要 JSON 报告用 `vitest run --reporter=json --outputFile=docs/qa/xxx.json`。本项目未初始化 Git，此类误覆盖需从 `C:\Users\17600\.dsh\sessions\<workspace>\<session>\session.v4.jsonl.zstd` 的历史工具调用恢复（zstd 多帧，需逐帧解压）；日常改文件前最好先备份 `tests/`。 |

---

## 9. 快速定位表（Where to change X）

| 我想… | 改这些 |
|---|---|
| 加一只新星灵（数据/图鉴/刷新/伙伴/战斗全自动） | `src/content/packs/xingya-open/spirits/<id>.json` + `model-manifest.json`（assets+actor）+ PNG（`tools/art/*` 画→`bake.html` 注册→`bake-art.mjs` 输出）+ 更新被数量/顺序钉住的测试与评审板；详见 §7.1 |
| 调刷新权重/概率/初始批量/间隔/上限 | 家长中心「星灵刷新」可让玩家改权重（写 `save.parent.spawnWeights`，`SpawnManager.setSpawnWeights`）；默认区域权重 `worldData.ts SPAWN_ZONES`、物种权重 `spirits/*.json spawn`；保底逻辑 `spawnManager.startDay`；默认 opts `SpawnManager`；测试 `open-spawn.test.ts`（+ 公式 §7.2） |
| 加/改题库题目（游戏内） | 家长中心「题库管理」新增/导入（写 `save.parent.customQuestions`/`overrides`/`deletedBuiltinIds`）；或直接改 `content/packs/rongrong-meadow/questions/builtin.json`（当前内置数据源）+ 校验测试；详见 §7.3 |
| 改战斗出题规则（比例/新题型/新生成器） | `open/learning.ts`（`pickBattleQuestion`/`BattleQuizGate`/`needsLearningQuiz`/`bankMathAllowed`）+ `app/questions.ts` 生成器 + `main.ts renderBattleQuiz/answerBattleQuiz/renderInvite` + tests/e2e；详见 §7.3/§5.7 |
| 改属性相克/加属性/稀有度/数值公式/技能效果 | `open/types.ts`、`open/rules.ts`、`open/catalog.ts`、`open/battleEngine.ts`、`open/scenes/OpenBattleScene.ts`、`main.ts` UI 文案/事件播放、`tests/open-battle`/`open-content`/`open-learning`、数据 JSON；详见 §7.4 |
| 改地图/加区域/改城镇/加建筑/加服务 | `tools/art/world-open.js` + bake；`open/worldData.ts`；`open/types.ts`；`OpenWorldScene.computeNear`；`main.ts onWorldState/onExploreAction/openTownService`；`tests/open-world`/E2E；详见 §7.5 |
| 改一键回家 | `open/collision.ts findHomeArrivalPoint`、`OpenWorldScene.goHome`、`main.ts bindUi btnGoHome/save`、`open-layout.css` 底栏；测试 `open-pathfinding`/e2e `home-v4`/`home-hint-v4` |
| 改布局/颜色/HUD/按钮/弹窗 | `index.html`、`style.css`（基础）、`open.css`、`open-layout.css`（最后覆盖；探索行高在媒体查询里）、`main.ts applyLayout/setScreen/toast`；改完跑全量几何/E2E+截图 |
| 改存档/设置/迁移/备份 | `content/types.ts`、`content/defaults.ts`、`app/save.ts`、`ui/parentCenter.ts`、`main.ts saveNow/applyExternalSave/...`、`tests/save.test.ts`；详见 §6 |
| 改美术（新贴图/重画） | `tools/art/**`、`tools/art/bake.html`、`scripts/bake-art.mjs`、`model-manifest.json`；`pnpm run art:bake` → build；详见 §7.7 |
| 改音频/加歌/语音 | `app/audio.ts TRACKS/sfx switch`、`public/assets/bgm/tracks/`、`main.ts themeForScreen/themeForRegion`；详见 §7.8 |
| 改 PWA/离线/缓存/图标 | `vite.config.ts`、`public/icons/*`、`public/assets/**`、`pnpm run build`；详见 §7.9 |
| 改测试/调试验证 | `tests/**`、`scripts/e2e-open.mjs`、`window.__XX__`（`main.ts init`）、`docs/qa/*`；详见 §8 |
| 查历史为何这样设计 | `docs/decisions-v0.7-open.md`（D1–D20）、`docs/open-acceptance.md`、`docs/open-world-redesign.md`、`docs/art-bible-m0.md`、`docs/feature-one-click-home-spec.md`、`docs/PAUSE-STATE.md` |

---

## 10. 文档与证据索引（当前权威 vs 历史）

- **入口/总览**：`README.md`（根目录与 `game/README.md`）、**本文件 `docs/AI-HANDOFF.md`**。
- **设计与决策**：`docs/open-world-redesign.md`（15 节，含各轮修订）、`docs/decisions-v0.7-open.md`（D1–D20，含排障/角色/取舍）、`docs/feature-one-click-home-spec.md`、`docs/PAUSE-STATE.md`（暂停/恢复记录，已归档）。
- **验收/测试证据**：`docs/open-world-acceptance.md`（第一至七轮验收；最终第七轮 189/189、203 单测、离线通过）；`docs/qa/` 下按轮次保留的报告/日志：`qa-open-final-v7-report.json`/run.log（最新完整 E2E）、`qa-v7-build.log`、`docs-v7-unit-confirm.log`（193 项时确认；之后增至 203 项以 `pnpm exec vitest run` 终端汇总为准）、`qa-open-final-v{6,5,4,3,2}/…`、`e2e-v7-spawn-smoke.json` 等；`docs/screenshots/open-*.png` 各轮截图（最新：`open-v7-spawn-weights.png`、`open-v5-quiz-bank.png`、`open-v5-quiz-mul.png`；`open-906x405-dpr2-home-v4.png` 等；历史 v2/v3/v4 保留对照）；评审板 `docs/review-spirits-m3.png`（新 4 只）。
- **美术**：`docs/art-bible-m0.md`（含 M2 追加章节：星尾狐/星角鹿/开放世界），`docs/review-spirits-m2.png`（狐/鹿评审板，待用户最终目检）、`docs/review-spirits-m1.png`（兔/鸮）、`docs/review-sparrow-v2.png`（风铃雀重建）、`docs/M0-board.png` / `M1-board.png`（历史）。`docs/model-manifest-guide.md` 是 M1 旧手册（路径指旧 `rongrong-meadow` manifest；新包见本文件 §7.1 与 `src/content/packs/xingya-open/model-manifest.json`）。
- **历史里程碑**：`docs/M0-acceptance.md`、`docs/M1-increment-1.md`、`docs/decisions-v0.5-m0.md`、`docs/decisions-v0.6-m1.md`、旧 `scripts/e2e.mjs`/`e2e-m1.mjs`、旧 `tests/{battle,content,models,generator,repository}.test.ts` 均为归档/历史，不代表当前开放世界玩法；旧 `rongrong-meadow` 除 `questions/builtin.json`（+校验依赖）外不再驱动运行时。

---

## 11. 六轮修订简史（便于理解现状来源）

1. **第一轮（开放世界重构）**：搭建新 `src/open/*`、`xingya-open` 包、1600×960 手绘代码地图、6 种星灵（新增星尾狐/星角鹿）、回合制 `BattleEngine`、随机刷新、图鉴剪影、伙伴、昼夜/家/晚安层、商店医院外观占位、v3 存档迁移；最终 156 单测 / 47 生产 E2E。**当时未接答题模式与旧题库、无方向键点击寻路、战斗面板覆盖舞台**。
2. **第二轮（6 项反馈）**：随机 2–9×乘法家长门禁；恢复家长学习设置（mathMax/ops/energy|strict|relaxed）并在新战斗接入 `BattleQuizGate`（星能基础免答/强化先答、严格全答、轻松技能免答；所有模式胜利后邀请默契题，答错温和重试不扣回合）；取消虚拟方向键→点击/轻触 BFS 寻路+扫掠碰撞+门点/最近可达；技能按功能分色；暂停菜单「保存并退出游戏」（先落盘后尝试关页，失败提示）；战斗/探索三区域布局防遮挡（1446×791 等 8 视口）；187 单测 / 独立 98 E2E。
3. **第三轮（横屏探索轻量化）**：1812×810 物理截图=906×405 CSS@DPR2 复现；宽横屏探索 `50px/1fr/58px` 深青轻量工具条，906×405 地图 58%→73.33%；隐藏冗余信息、CTA 46px、图例内联；10 视口 geometry 断言；187 单测 / 145 E2E。
4. **第四轮（一键回家）**：底栏第三按钮「⌂ 一键回家」；`findHomeArrivalPoint` → (1136,816)，`goHome` 清寻路/标记/动画、同步伙伴/镜头；白天 toast，夜晚自动休息确认；只保存坐标不改时空/胜败/野生；home hint 缩短单行；189 单测 / 182 生产 E2E（独立）+ 小专项。
5. **第五轮（题库+随机口算混合）**：`pickBattleQuestion` 约 50/50 已启用题库（内置 20 数学+2 语言+2 生活/自定义导入；数学按 ops/mathMax 过滤，语言/生活直通）与实时随机生成混合；邀请题温柔 ≤5；家长中心「题库管理」与文案；QA 钩子 `battle.quiz/quizHistory/setQuizRngSeed`；193 单测 / 186 E2E；截图 v5 生活题/`10×2`。**原 coder 通道连续 PI_AI_ERROR，用户授权 lead 编码。**
6. **第六轮（刷新多样性）**：区域权重 `.52/.10/.38`；物种权重 lulu36/rabbit14/owl16/fox8/deer1.3；`startDay` 初始三只保底一只森林物种；概率 common 48.2% > uncommon 43.0% > rare 7.6% > legendary 1.2%，蜗牛+兔子 86.2%→76.0%；193 单测 / 186 E2E（最终独立重跑，最新报告 v6）。
   - 注：题库“看起来消失”是 tab 改名「题库管理」+ 以前确实没参与战斗，不是数据丢失；现在 24 道完整并用约一半战斗题比例。
7. **第七轮（家长权重设置 + 风铃雀入野 + 10 星灵）**：家长中心新增第 4 个 tab「星灵刷新」（`data-tab="spawn"`，9 个野生星灵权重 + 3 个区域权重 + 实时全局概率 + 保存/恢复默认，写 `save.parent.spawnWeights`，`SpawnManager.setSpawnWeights` 热更新）；风铃雀（`windbell-sparrow` no=10，复用 `sparrow-v2-*.png`）正式成为野生星灵；新增 `yunmian` 绵云咩（no=7）、`xingpao` 星泡鱼（no=8）、`liliwei` 栗栗猬（no=9）与 `tools/art/spirits-m3.js` 代码像素画，评审板 `docs/review-spirits-m3.png`；默认权重重平衡保证 10 物种 rarity 递减（common 48.0% > uncommon 44.1% > rare 6.9% > legendary 0.95%）；203 单测 / 189 E2E（离线通过，82 截图，最新报告 `qa-open-final-v7-report.json`），QA 钩子 `debug.pickZone/pickSpecies`。美术与物种内容由子代理 art-species 产出，lead 完成权重系统/接线/测试/E2E/文档。

---

## 12. 已知限制 / 待办（接手者可继续做）

**限制（当前产品真实边界）**
- 普通浏览器标签页不允许脚本 `window.close()`：晚安层与保存退出显示安全回退（手动关闭提示、重新睁开眼睛 / 回到标题 / 继续游戏）；下次启动 rested→次日白天已实测。
- 商店/医馆仅外观+占位对白；医院数值上不需要（伙伴战后自动满血，无持久伤害）；接入真实功能需按 §7.5 扩接口。
- 星灵 10 只（1 初始+9 野生）；扩展接口已就绪但仍需美术与评审。星尾狐/星角鹿与 M3 新增 4 只自检通过**待用户最终目检**，若认为辨识不足按规则重建。
- 物理 iOS/Safari/Android 真机未实测；现有验证为 Chromium 桌面+10 视口+906×405@DPR2+真实触摸模拟。360×740 竖屏地图占比 66.49%，若要求更高需另优化；竖屏战斗固定 480×270 上舞台+下面板。
- 题库/出题：内置数学仅 10 以内加减（乘除仅来自启用后的生成题与导入/自定义带 ×÷ 题）；自定义数学题需规范题面/约束才进战斗（否则保守跳过）；邀请题固定温柔 ≤5 加减（除非只开乘除）；`generateArithmeticQuestion` 的 `media.visual` dots 未被战斗 DOM UI 使用（只读题/文字选项）；BGM 首次离线未听过的曲目不保证离线；`speechSynthesis` 依赖设备中文语音。
- 无 Git 仓库；无 `.gitignore`；构建产物 `dist` / `node_modules` 存在目录中。无云存档/多人/账号；全部本地。家长门禁非安全鉴权。
- 旧归档代码/测试保留（旧 `game/scenes`、`battleSession`、`rongrong-meadow` 非题库部分）；维护时勿误删 `content/registry.ts`/`BUILTIN_QUESTIONS` 数据依赖。
- 当前 `360×740`、`legacy docs` 等历史文本可能描述旧版；以本文件/README/最新 QA 为准。

**建议后续优先级（未擅自实施）**
1. 用户试玩验收新 UI/一键回家/混合出题/新概率；收集真实孩子体验调优。
2. 扩展更多星灵（按 §7.1，先美术+辨识度评审）；保持稀有度概率梯度并更新测试/文档。
3. 实现商店（购买贴纸/装饰/道具，注意 4 岁友好与无失败惩罚）与医馆的**实际业务**或重新设计占位；先加 `available:true` 与 `openTownService` 界面、存档持久化、测试。
4. 扩充题库内容与生成题型（生活/语言/看图等自动生成、家长统计）；让 `media.visual` 真正在答题 UI 渲染；可考虑「学习报告」给家长。
5. 真机 iOS/Android、低端性能、无障碍（更多 aria/live、键盘可达、对比度）、i18n（目前中文硬编码）；PWA 图标/离线更完整；自动关闭在 PWA 独立窗口下的验证。
6. 代码可维护性：`main.ts` 拆分（可选，但注意 E2E/QA 钩子与热路径稳定）、归档旧模块与旧测试的正式退役流程、目录加 `.gitignore`/初始化 Git；仅为建议，不在当前范围。

---

## 13. 术语表

| 词 | 含义 |
|---|---|
| 星芽世界 / 星芽原野 | 游戏世界；地图含晨风镇、绒绒原野、镜月湖、星露林 |
| 星灵 | 本作收集/对战生物（旧称“小精灵”统称星灵；风铃雀等旧素材属归档但部分美术复用） |
| 星能模式 / 严格 / 轻松 | 答题门禁三模式（energy/strict/relaxed），见 §5.7 |
| 基础星技 / 强化星技 | `category==='attack' && cooldown===0` 为基本；其他（cd>0 攻击、所有 status 治疗/增益/减益）为强化/辅助；轻松模式仅邀请题；星能下辅助也要先答 |
| 邀请默契题 | 战斗胜利后答对才发经验/捕获的温柔题（≤5 加减或题库语言/生活/≤5 数学；所有模式都要） |
| 图鉴剪影 | CSS 将未捕获 portrait 过滤成纯黑剪影 + 全部问号，捕获后正常显示 |
| 一键回家 | 底栏按钮 `#btnGoHome`；传送到 (1136,816) 的家门口范围；夜晚自动打开休息确认 |
| 晚安层 / rested | 夜晚在家确认后写入的 `day.phase='rested'` 与覆盖层；下次启动变 day+1 新白天 |
| saved / 存档 | 本机 IndexedDB/localStorage 的 v3 JSON；备份为上一份主档 |
| wx / 玩家 | 主角「萱萱」与她的伙伴；故事里 4 岁孩子 |

---

*本文件随代码同步维护：每次新增/变更架构、扩展边界、测试基线或重要交互后更新对应章节与 §11–§12；不要让它再次变成过时文档。*
