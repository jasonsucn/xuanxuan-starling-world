# M1 第一批增量验收记录 · 解耦收口 + 三好友首章

- 日期：2026-12-24
- 版本：`0.2.0-m1`（内容包 `0.2.0-m1`）
- 状态：已完成并通过回归；**新模型辨识度待用户目检确认**，随后继续 M1 剩余内容（小屋、更多星灵/NPC、题库 50–100 题与抽题、沉浸竖屏等）。

## 1. 为什么先做这一步

用户确认按计划推进，并追问“单个模型微调是否会引发大范围代码改动”。在 M0 里，模型外观由生成器+烘焙解耦，但贴图 key/帧尺寸/动画/站位/战斗特效/Lulu 文案与 `progress.lulu` 仍有写死。因此先做 M1 前置收口，再落地第一批可玩增量：

1. **模型描述表 + 渲染适配**（本次完成）
2. **通用进度映射 + 旧存档迁移**（本次完成）
3. **M1 新星灵（铃铃兔、星灯鸮）经无文字辨识度评审 + 三好友闭环**（本次完成）
4. 余下 M1：星灵小屋、3 位朋友 NPC、守卫星灵、星光嘉年华、8–10 只星灵总量、50–100 道审核题入战斗、竖屏沉浸布局、更多动作帧、多地图注册（后续增量）

## 2. 本次改动清单

### 2.1 模型描述表
- 新增 `src/content/modelTypes.ts`：`TextureAssetDef / AnimationDef / PlayerWorldModel / FollowerWorldModel / WildWorldModel / BattleActorModel / ActorModel / ModelManifest`。
- 新增 `src/content/packs/rongrong-meadow/model-manifest.json`：36 张贴图、5 个动画、6 个 actor（`xuanxuan / yaya / windbell-sparrow / lulu / lingling-rabbit / starlamp-owl`，其中 3 个野生星灵、2 个伙伴、1 个主人公）及各自 world/battle/ui 描述。
- `BootScene.ts`：只遍历 `MODEL_MANIFEST.assets` 与 `.animations` 预加载/注册；保留程序化 `mote/petal` 微粒子纹理；无角色 key、无帧尺寸硬编码。
- `ExploreScene.ts`：删除单一 `lulu/luluInteract/wildModel/luluFriend`；按地图中每个 `kind:"wild"` interactable 逐一只读取 `spirit.model → actor.world` 创建世界模型、上下浮动、朋友星与阻挡；`friendIds` 来自进度；最近可互动对象、自动走近、世界气泡、跟随者参数全部来自描述表与地图；碰撞按“未结识的星灵朋友是友好路障”从 Lulu 扩展到三位。
- `BattleScene.ts`：对手从传入的 `spiritId` 解析 `actorModelForSpirit(spirit).battle`；玩家/伙伴按 actor id 创建；纹理、帧、动画、origin、x/y、depth、flipX、待机动作（float/scaleY/frameSwap）全部由描述表驱动；特效改名通用 `opponent-bounce/opponent-rest/opponent-happy`，目标基准取自 actor base 坐标。
- `main.ts`：`startBattle` 使用 `SPIRITS_BY_ID[spiritId]`；HUD 名称/称号/头像/心情、战斗台词、结算、提示、再玩按钮全部由 `SpiritDefinition` + `spiritCopy()` + `MODEL_MANIFEST` 读取；图鉴、星愿、好友摘要来自通用 `progress.spirits` 与 `SPIRITS`；自动带路/主按钮指向下一位未结识星灵。
- `bus.ts`：`ExploreSnapshot.luluFriend` → `friendIds: string[]`；`battle:fx` 的 `lulu-*` → `opponent-*`。

### 2.2 进度泛化与迁移
- `types.ts`：`LuluProgress` → `SpiritProgress`；`SaveProgress.lulu` → `spirits: Record<string, SpiritProgress>`；新增 `SpiritDialogue` 与 `SpiritDefinition.model/pronoun/dialogue/invite`。
- `defaults.ts`：`SAVE_SCHEMA_VERSION = 2`（存储 key 仍保留 v1 后缀，就地发现旧数据）；新增 `emptySpiritProgress / getSpiritProgress / ensureSpiritProgress / friendCount`；`friendCount` 上限 3；`wishCount` 由好友数推导；`makeNewProgress` 使用 `spirits: {}`。
- `save.ts`：`normalizeSave` 清洗 `spirits` 映射；v1 `progress.lulu` 自动迁入 `progress.spirits.lulu`；`wishCount = friendCount`；备份/损坏恢复/导入导出沿用。
- `parentCenter.ts`：存档页好友摘要、导入导出、重置全部兼容 v2；`beginNewJourney` 重置 `spirits`。
- 旧存档兼容：真实浏览器 E2E 通过家长中心“导入存档 JSON”导入一份 schemaVersion=1 / 只有 `progress.lulu` 的旧档，验证 `schemaVersion=2`、`spirits.lulu` 字段保留、`wishCount=1`、`progress.lulu` 不再存在，继续游戏到 x=420 正常。

### 2.3 M1 新星灵
- 美术生成器 `tools/art/spirits-m1.js`：铃铃兔与星灯鸮，设计坐标重绘到世界/战斗两种分辨率，无 AI。
- 烘焙产物：`rabbit-world.png`（46×44）、`rabbit-battle-idle.png`/`rabbit-battle-bob.png`（78×75）；`owl-world.png`（52×50）、`owl-battle-idle.png`/`owl-battle-bob.png`（81×78，含脚爪留白）。
- 评审板 `docs/review-spirits-m1.png`（世界 4× + 战斗 3×）。
- 内容 JSON：`spirits/lingling-rabbit.json`（活力星 3，wishSlot 2）与 `spirits/starlamp-owl.json`（活力星 4，wishSlot 3），各自完整 `dialogue`、`voiceIntro`、`invite.reward`、`modelingNote`；`pronoun` 均为“她”。
- 地图：windmill 区增加 `lingling-windmill`（x=700，yOffset 3，blockOffset 37，铃铃兔）；star-terrace 区增加 `starlamp-startower`（x=1080，yOffset 2，blockOffset 44，星灯鸮）；`wildSpiritSpawns` 同步三项；地区目标更新为“风车下住着铃铃兔…”“星塔旁有星灯鸮…”。`windbell-sign` 与 `star-dais` 地标保留，位于花径/星塔。
- 文案：`spiritCopy.ts` 通用兜底 + `dialogue` 覆盖；Lulu 的原有口癖台词完整保留在 `lulu.json`。

## 3. 用户试玩路径（三好友首章）

1. 新存档开始，在晨露花径向右走，会被露露蜗（x=286）友好挡在 x=250；点主按钮或空格开始切磋。星能模式下「嫩芽拍拍」免答、−1；「阳光绽放」先答题，答对 −2；4 颗活力星耗尽后回答默契题 → 露露蜗成为朋友，星愿 1/3。
2. 继续向右进入风车镇入口，被铃铃兔（x=700）挡在 x=663；切磋（3 颗活力星）→ 默契题 → 星愿 2/3。
3. 继续向右进入星塔远眺，被星灯鸮（x=1080）挡在 x=1036；切磋（4 颗活力星）→ 默契题 → 星愿 3/3。星辉石台就在前方（x=1210）。
4. 回标题/刷新/重新打开，进度显示“星愿 3 / 3 · 露露蜗、铃铃兔、星灯鸮是好朋友”；星灵图鉴显示 3 位星愿朋友与全部已收录星灵。
5. 旧版 M0 存档会自动迁移；也可以通过 家长中心 → 存档与备份 → 导入存档 JSON 导入旧档。

## 4. 测试与验收

- `pnpm exec tsc --noEmit`：通过。
- `pnpm exec vitest run`：**6 个测试文件、52 项全部通过**。新增/更新：
  - `tests/models.test.ts`（6 项）：描述表完整性、PNG 真实尺寸/帧范围、actor 引用、星灵→模型解析、场景解耦守卫、单模型局部可调。
  - `tests/save.test.ts`（11 项）：schema v2、v1 `progress.lulu` 迁移、幂等、通用 `spirits` 清洗、好友数上限 3 → wishCount、重置通用进度。
  - `tests/content.test.ts`：5 个星灵定义、三只野生朋友顺序、三愿望槽。
  - 生成器/题库/战斗状态机原有测试保持通过。
- `node scripts/e2e.mjs`（M0 回归）：25 项通过（最终在生产预览复跑）。
- `node scripts/e2e-m1.mjs`（M1 首章增量）：**14 项通过**（最终在生产预览复跑）：
  - 桌面 1440×810：真实键盘行走与 Lulu 障碍；三场真实 DOM 战斗（三张不同模型/头像/台词的 HUD、不同活力星数 4/3/4）；风车镇与星塔地区切换、任务与气泡、两位新障碍点；三位好友、星愿 1→2→3；图鉴；回标题、刷新、继续游戏后位置与三位好友全部保留；0 页面/控制台错误。
  - 旧版 v1 存档经家长中心 UI 导入迁移：schema v2、`progress.spirits.lulu`、`wishCount=1`、继续游玩正常；0 错误。
  - 竖屏 390×844 触屏：铃铃兔 HUD/立绘、强化星技答题、选项 85×66px、无横向溢出、完整成为朋友；星愿 1/3 与主按钮更新；0 错误。
- 生产构建 PWA 离线：通过（`docs/qa/pwa-offline.json`，最终构建复测）。
- 三好友实机截图：`docs/screenshots/m1-desktop-rabbit-meet.png`、`m1-desktop-rabbit-quiz.png`、`m1-desktop-rabbit-success.png`、`m1-desktop-owl-meet.png`、`m1-desktop-owl-success.png`、`m1-desktop-star-terrace-3of3.png`、`m1-desktop-codex.png`、`m1-desktop-title-three-friends.png`、`m1-portrait-rabbit-quiz.png` 等。
- 总览板：`docs/M1-board.png`；新星灵评审板：`docs/review-spirits-m1.png`。

## 5. 当前边界（M1 第一批之后）

- M1 未完成项：星灵小屋、3 位朋友 NPC、守卫星灵、星光嘉年华、8–10 只星灵总量、50–100 道审核题入切磋抽题、专属星技/更多动作帧与表情、竖屏沉浸式世界构图、多地图内容包注册。
- 切磋仍为友好简化版（无对手攻击、我方无失败值）；三只野生星灵共用芽芽的基础/强化星技框架，各自活力星数与口癖台词不同。
- 固定 24 题与家长自建的语言/生活题仍不进切磋抽题（当前为口算生成器 + 邀请题规则）。
- 图鉴已是动态数据驱动，但小屋仍是后续；非战斗固定文案（标题初次提示、地图弹窗等）仍有少量露露蜗示例句。
- 仅 Chromium 桌面与移动仿真验证。

## 6. 需用户确认的评审点

请先看 `docs/review-spirits-m1.png`：**铃铃兔是否不靠文字一眼读作兔子、星灯鸮是否一眼读作猫头鹰**。若否，按硬规则重建；若是，下一增量继续扩充星灵阵容并做星灵小屋/题库 50–100 题接入。
