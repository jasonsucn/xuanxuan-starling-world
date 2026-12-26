# 模型描述表与单模型微调指南（M0.5 解耦收口）

本文件回答两件事：**模型是否与游戏框架解耦？单个模型微调要改多少代码？** 执行结论以本文件与 `tests/models.test.ts` 的解耦守卫为准。

## 1. 现在的分工

| 层 | 文件 / 位置 | 负责什么 | 是否因单个模型改外观而变化 |
|---|---|---|---|
| 代码像素模型生成器 | `tools/art/spirits-extra.js`（风铃雀、露露蜗）、`tools/art/spirits-m1.js`（铃铃兔、星灯鸮） | 用 `PixelCore.Surface` 原语画轮廓、五官、附肢、帧 | 改外观时**只改这里** |
| 烘焙器 | `tools/art/bake.html`、`scripts/bake-art.mjs` | 把生成器输出成 PNG（世界图 + 战斗帧） | 只重跑 |
| 烘焙产物 | `public/assets/pixel/extra/*.png` | 游戏运行时唯一读取的美术文件 | 自动更新 |
| **模型描述表** | `src/content/packs/rongrong-meadow/model-manifest.json` | 贴图 key / 路径 / 图集帧尺寸；动画名/帧范围/FPS；每个角色的世界模型（纹理、帧、锚点、层深、跟随/上下浮动/阻挡偏移/朋友星位置）与战斗模型（纹理、帧、动画、锚点、x/y、层深、待机动作）以及 UI 头像 | 改规格/站位/锚点时**只改条目** |
| 描述表解释层 | `src/content/modelTypes.ts`、`registry.ts` 的 `MODEL_MANIFEST / ACTORS_BY_ID / actorModel / actorModelForSpirit` | 类型契约与查找 | 不改 |
| 场景 | `BootScene.ts`（循环加载全部 assets / 注册全部 animations）；`ExploreScene.ts`（按 `actorModelForSpirit` 生成野生星灵，按角色模型生成主角/跟随者）；`BattleScene.ts`（按 `spiritId → model.battle` 生成对手，按 actor 生成伙伴/布局/待机） | 只解释描述表与玩法意图，**没有角色贴图 key、帧号、画布尺寸、战斗站位写死** | 不改 |
| 内容与文案 | `spirits/<id>.json` 的 `name/title/pronoun/vitality/basicSkill/enhancedSkill/dialogue/invite`；`spiritCopy.ts` 提供通用兜底；`maps/*.json` 的 `interactables`（含 friendLabel/friendBubble） | 数值、台词、邀请奖励、放点 | 改数值/台词只改 JSON |
| 存档 | `types.ts` / `defaults.ts` / `save.ts` | `progress.spirits[id]` 通用关系记录（`met/friend/plays/wins/friendship`）；`wishCount` = 好友数（≤3）；v1 `progress.lulu` 自动迁移至 v2 | 新增野生星灵不改结构 |

**结论：外观微调（轮廓、像素、配色、表情、单帧重画）完全解耦，运行时代码 0 行改动；规格/站位微调只改描述表该 actor 条目；新增可切磋星灵主要是内容 JSON + 描述表条目 + 放点。**

## 2. 单模型微调的四种情况

### A. 只改外观/像素/配色/单帧构图（推荐先看这个）

1. 改 `tools/art/spirits-m1.js` 或 `spirits-extra.js` 中对应的绘制函数（保持设计尺寸或同时更新导出尺寸）。
2. 运行 `node scripts/bake-art.mjs`，覆盖 `public/assets/pixel/extra/` 中对应 PNG（例如 `rabbit-world.png`、`rabbit-battle-idle.png`、`rabbit-battle-bob.png`）。
3. `pnpm exec tsc --noEmit && pnpm exec vitest run && pnpm run build`；`tests/models.test.ts` 会检查 PNG 存在、spritesheet 帧范围、actor 引用。
4. **运行时代码：0 行**。如果只是改配色或线稿，Phaser 场景、存档、题库、家长中心全部不受影响。

> 实例：风铃雀 v2 的四帧重建、M1 铃铃兔/星灯鸮的首版，都只需美术生成器 + 烘焙，没动 Phaser 场景里的贴图 key/尺寸。

### B. 改帧数、画布尺寸、锚点、动画节奏、站位、跟随偏移

只编辑 `model-manifest.json` 中该 actor 的条目：

- 贴图若为新文件：在 `assets` 加 `{ key, src, kind, frameWidth?, frameHeight? }`（与 M1 的 rabbit/owl 同款），并让 actor 引用它；`BootScene` 自动加载。
- 动画若起止帧/帧率变化：改 `animations` 中该 key 的 `start/end/frameRate/repeat`，或新增动画并在 actor 上引用。
- 世界图/战斗图尺寸变化：确保新 PNG 的实际尺寸与 actor 的 `frame`/origin/battle x,y 匹配；`origin` 是 0–1 归一化锚点（如 `[0.5,1]` 底边中心、`[0.5,0.95]` 脚底）；`x/y` 是舞台逻辑像素（480×270）。
- 野生星灵的阻挡/自动走近/朋友星高度：`world.blockOffset`、`autoApproachOffset`、`friendMark.offsetY` 等。
- **运行时代码：0 行**（只改描述表）。

### C. 改数值/名字/技能/台词/邀请奖励

- 在 `src/content/packs/rongrong-meadow/spirits/<id>.json` 改对应字段；战斗用到的技能名、强化伤害、活力星、`dialogue`、`voiceIntro`、`invite` 都由通用控制器和 `BattleSession` 读取。
- 改 `pronoun`（她/他/它）和 `dialogue` 可改变通用文案中的代词/口癖/台词；`spiritCopy()` 会为未覆盖字段提供按 `name/pronoun` 生成的中性兜底。
- 若改的是野生星灵在地图上的气泡/按钮文案：改 `maps/rongrong-meadow.json` 对应 interactable 的 `nearLabel/farLabel/friendLabel/bubble/friendBubble`。
- 运行时代码通常不改；非战斗界面（标题首次提示、地图弹窗等固定文案）仍有 M0 时期的少量露露蜗示例文案，后续 M1 收尾统一。

### D. 新增第二只可切磋星灵 / 新地图

新增三好友时**没有改 `BattleSession`、`BattleScene` 的贴图/站位逻辑或存档结构**，实际接入路径为：

1. 美术：在 `tools/art/` 新建/扩展绘制函数，运行烘焙，输出世界图（PNG）与战斗帧（至少 idle 一张；`frameSwap` 待机需两张同尺寸帧）。
2. 描述表：在 `model-manifest.json` 的 `assets` 加贴图条目（key 唯一，路径相对 `public/`，spritesheet 标 `frameWidth/frameHeight`）；`actors` 加：
   - `world.kind = "wild"`（贴图、帧、origin、depth、bobAmp/bobDurationMs、interactionRadiusBonus、blockOffset、autoApproachOffset、friendMark）。
   - `battle`（textures 数组、origin、x/y、depth、可选 anim/flipX/motion；`frameSwap` 需要第二张贴图，`float` 用 `toY/durationMs`，`scaleY` 用 `scale/durationMs`）。
   - `ui.portrait`（HUD 头像）。
3. 星灵定义：在 `src/content/packs/rongrong-meadow/spirits/<id>.json` 写 `id/name/title/category:"wild"/model/pronoun/description/voiceIntro/vitality/basicSkill/enhancedSkill/dialogue/invite`；`invite.reward` 用 `friend.<id>`；`dialogue` 可覆盖任意台词字段。
4. 注册：`src/content/registry.ts` 导入该 JSON 并加入 `SPIRITS` 数组；`pack.json` 的 `spirits` 列表加路径；`validation.ts` 会核对数量/引用。
5. 放点：`maps/rongrong-meadow.json` 的 `interactables` 加 `{id,kind:"wild",spiritId,x,yOffset,radius,nearLabel,farLabel,friendLabel,bubbleName,bubble,friendBubble,bubbleHeight}`；`wildSpiritSpawns` 加对应刷新点（校验会检查 x/y 在路径带）。
6. 跑 `pnpm exec tsc --noEmit && pnpm exec vitest run && pnpm run build`，以及 `node scripts/e2e.mjs` / `node scripts/e2e-m1.mjs`。`tests/models.test.ts` 会检查新星灵的模型引用、PNG 尺寸、帧号与 HUD 头像是否存在，并确保场景仍未写死角色 key。

**边界（不夸大）**：`ExploreScene` 目前仍使用单一 `WORLD_MAP`（三屏绒绒草原），没有多地图加载/切换；没有 NPC/守护星灵/星灵小屋系统；新星灵目前共用芽芽的「嫩芽拍拍 / 阳光绽放」技能框架，专属星技在 M1 后续扩展。`main.ts` 中首章标题/地图弹窗等少数非战斗文案仍有 Lulu 示例句。

## 3. 描述表条目速查

- `assets[]`: `key`（唯一）、`src`（如 `assets/pixel/extra/rabbit-world.png`）、`kind:"image"|"spritesheet"`、spritesheet 必有 `frameWidth/frameHeight`。
- `animations[]`: `key`、`texture`（必须是 spritesheet 的 key）、`start/end`（帧索引闭区间）、`frameRate`、`repeat`（-1 为循环）。
- `actors[]`:
  - `world.kind:"player"`: `texture/idleFrame/origin/depth/walkAnims{down,up,side}/idleFrames{down,up,side}/idleFps`。
  - `world.kind:"follower"`: `texture/frame/origin/depth/anim/initialOffset/lag/minX/maxX`；地面跟随用 `idleFrames/idleFps/groundOffsetY/groundTargetSideOffset/groundTargetLeftOffset/groundTargetRightOffset`；空中小鸟用 `hoverYOffset/bobAmp/bobFreq/hoverTargetLeftOffset/hoverTargetRightOffset/flipWithMoveDir`。
  - `world.kind:"wild"`: `texture/frame/origin/depth/bobAmp/bobDurationMs/interactionRadiusBonus/blockOffset/autoApproachOffset/friendMark{texture,offsetY,bobAmp,bobFreq,rotateMs,scale}`。
  - `battle`: `textures[]/frame?/anim?/origin/x/y/depth/flipX?/motion?`；`motion:{type:"frameSwap",intervalMs}` 使用 `textures[1]` 轮换；`float` 用 `toY/durationMs`；`scaleY` 用 `scale/durationMs`。
  - `ui`: `portrait`（HUD/头像）、`icon`（可选）。
- 查找 API：`MODEL_MANIFEST`、`ACTORS_BY_ID`、`actorModel(id)`、`actorModelForSpirit(spirit)`。

## 4. 自动守卫与验证

- `tests/models.test.ts`（6 项）：
  1. asset key 唯一、PNG 实际存在、spritesheet 网格可切出至少一帧（读取 PNG IHDR，不依赖外部图像库）；
  2. animation 的 texture/帧区间合法；
  3. 每个 actor 的贴图/动画/帧号/锚点/战斗站位/动作引用都合法；
  4. 每只星灵的 `model` 都解析到 actor，野生星灵有 world+battle+portrait，并带自己的战斗口癖台词；
  5. **解耦守卫**：`BootScene.ts`、`ExploreScene.ts`、`BattleScene.ts` 源码中不得出现 `'luluIdle'/'luluBob'/'luluWorld'/'heroBack'/'sparrow'/'dots'/'lulu-bounce'/'lulu-rest'/'lulu-happy'` 等硬编码；`BootScene` 必须使用 `MODEL_MANIFEST.assets/animations`；
  6. 修改某 actor 的克隆条目不会影响其他 actor（验证单模型局部可调）。
- 真机回归：`scripts/e2e.mjs`（M0 25 项）与 `scripts/e2e-m1.mjs`（M1 首章 14 项）在最终生产构建上通过；覆盖三只星灵各有不同贴图/头像/台词、三好友全流程、v1 存档真实导入迁移、竖屏新对手触控。

## 5. 以后扩大规模前还建议做的（M1 后续）

- 把“星灵专属技能/更多动作帧”也纳入 actor 描述（如每个 actor 可选 action 动画名、受击帧、表情层）；当前战斗特效仍由 `BattleScene` 的通用 `pat/sunbloom/opponent-*` 驱动，动作是程序化 tween。
- 多地图/多 NPC/守护星灵/小屋/节日场景注册表；题库 50–100 题审核与按知识点抽题。
- 非战斗固定界面文案（标题首次提示、地图弹窗等）从 `SPIRITS`/地图定义读取，去掉 M0 示例句；音效/语音缓存与更多语音条目覆盖。
