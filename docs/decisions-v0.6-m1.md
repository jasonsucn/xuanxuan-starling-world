# 决策记录 v0.6 · 模型解耦收口与 M1 首批增量

- 日期：2026-12-24
- 触发：用户确认“那就按计划推进”，此前追问“模型是否与框架解耦、单个模型微调是否大范围改代码”。
- 状态：M0.5 解耦与 M1 第一批增量已实现并通过回归；新模型辨识度待用户目检；余下 M1 继续。

## 决策

1. **先收口再铺量**：在增加更多星灵前，先做模型描述表 `model-manifest.json` 与场景解释层，使角色外观/规格/站位/动画全部数据驱动；`tests/models.test.ts` 设解耦守卫，防止场景重新写死角色贴图 key/帧号/站位/特效名。
2. **存档进度从单星灵字段升级为通用映射**：`progress.spirits[id]`；`wishCount` 由好友数推导（上限 3）。`schemaVersion` 升到 2，但存储 key 保留 v1 后缀，`normalizeSave` 自动迁移 v1 `progress.lulu`；导入旧档同样迁移。理由是后续星灵不能再改存档 schema，同时必须保住 M0 玩家进度。
3. **台词/奖励/名字数据化**：`SpiritDefinition` 增加 `model/pronoun/dialogue/invite`；`spiritCopy.ts` 提供按名字/代词生成的兜底；战斗 HUD、头像、结算与图鉴全部读定义与进度。Lulu 原口癖台词完整保留。
4. **M1 第一批新星灵只加 2 只野生星灵，先完成三位星愿朋友的完整首章闭环**（露露蜗→铃铃兔→星灯鸮，3/3 星愿），验证通用模型管线、未结识阻挡、好友后放行、自动带路、不同活力星（4/3/4）、不同台词与 HUD 头像。守住“每只先过辨识度评审”的规则：先交世界图 + 战斗两帧 + 无文字评审板，用户确认后再量产余下 3–5 只（朋友 NPC / 守卫星灵 / 嘉年华角色等）。
5. **M1 余下内容不在本次硬塞**：星灵小屋、3 位朋友 NPC、守卫星灵、星光嘉年华、50–100 道审核题与按知识点抽题、专属星技与更多动作帧、沉浸式竖屏、多地图内容包注册，列下一增量按顺序推进。M1 第一批新增固定题/家长题库进入切磋抽题尚未接入，切磋仍按口算生成器 + 邀请题，文档如实说明。

## 新增/变更的关键文件

- 模型：`src/content/modelTypes.ts`、`content/packs/rongrong-meadow/model-manifest.json`、`tools/art/spirits-m1.js`、`tools/art/bake.html`、`scripts/bake-art.mjs`。
- 场景/总线：`BootScene.ts`、`ExploreScene.ts`、`BattleScene.ts`、`app/bus.ts`。
- 数据/控制器：`types.ts`、`defaults.ts`、`save.ts`、`registry.ts`、`spiritCopy.ts`、`main.ts`、`ui/parentCenter.ts`。
- 内容：`spirits/lingling-rabbit.json`、`spirits/starlamp-owl.json`、更新 `lulu/windbell-sparrow/yaya`（加 model/pronoun/dialogue，移除运行时不再读取的 `art`）、`maps/rongrong-meadow.json`、`pack.json`。
- 测试：`tests/models.test.ts`、更新 `tests/save.test.ts`、`tests/content.test.ts`、`scripts/e2e.mjs`、新增 `scripts/e2e-m1.mjs`、烘焙评审板 `docs/review-spirits-m1.png`。
- 文档：`README.md`、`docs/model-manifest-guide.md`、`docs/M1-increment-1.md`、`docs/art-bible-m0.md`（追加 M1 新星灵规范）、本文件。

## 验证门槛

单元 52 项（含模型描述表 6 项与 v1 迁移）、M0 E2E 25 项、M1 E2E 14 项、PWA 离线验证，全部通过后方可交付用户；详见 `docs/M1-increment-1.md` 与 `docs/qa/`。
