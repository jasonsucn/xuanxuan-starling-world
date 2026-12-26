# AGENTS.md — 《萱萱的星灵世界》AI 接手入口

> 完整架构、模块 API、存档格式、扩展步骤、测试/QA 与历史踩坑见 **[`docs/AI-HANDOFF.md`](docs/AI-HANDOFF.md)**。开始改动前请先读它。

## 你在改什么

- 工程目录：本文件所在目录（`game/`）。技术栈：TypeScript + Phaser 3 + Vite + vite-plugin-pwa + Vitest。
- 作品：面向 4 岁孩子的中文像素风开放世界收集 RPG《萱萱的星灵世界》，当前 `v0.3.0-open`。
- 当前基线（2026-12-26 第七轮）：15 个单测文件 **203 项通过**；生产 E2E **189/189 通过**（含 PWA 离线）；`schemaVersion=3`；10 只星灵（1 初始 + 9 野生，含风铃雀）；内置题库 24 题（20 数学+2 语言+2 生活）。
- 入口：`src/main.ts`（`GameApp`）编排 DOM、Phaser 场景与纯逻辑；`src/open/**` 是开放世界核心纯逻辑；`src/content/packs/xingya-open/**` 是当前星灵/模型内容包；`src/content/packs/rongrong-meadow/questions/builtin.json` 仍是**当前题库数据源**；`src/game/**`、`app/battleSession.ts`、旧测试/旧 E2E 是归档（不要删依赖、不要让其测试变红）。

## 不可协商的规则

1. **美术 100% 本地代码像素生成**（`tools/art/**` → `scripts/bake-art.mjs`），严禁 AI 生图/外部图片；星灵必须不靠文字可辨认，不像就重建。
2. **4 岁友好**：中文简短温暖、无失败羞辱、答错温和重试不扣回合；关键触控目标 ≥44px。
3. **不破坏既有验收**：不要删/弱化单测和 E2E 断言来变绿；新增内容导致的硬编码数量/顺序断言（如 `open-content` 的 10/9、`open-spawn` 的 ordered 列表、E2E 的 `.codex-card.locked` 计数 9）要按新内容同步更新并在说明里写清。
4. **保留既有存档/离线/布局**：改设置/存档字段必走 `defaults.ts → save.ts normalizeSave → tests/save.test.ts`；改地图必同步 `tools/art/world-open.js` + `src/open/worldData.ts` + 重新烘焙 + `tests/open-world.test.ts`；改布局要过 10 视口几何/无遮挡断言。
5. **角色分工**：用户原指定 coder=`gpt-6.1-sol`，lead=PM/QA/美术/文档；第五轮 coder 通道连续失败后用户明确授权 lead 临时接手编码。接手前如涉及分工/提交/下载安装等先确认用户最新意图（安装 Playwright 浏览器等环境变更需用户授权）。
6. 用户正在使用的 4173 交付预览不要无故杀掉或换成旧 dist；自己测试用独立端口，结束后清理自己的进程。

## 常用命令（在 `game/` 下）

```powershell
pnpm dev                              # 开发 127.0.0.1:5173
pnpm run build                        # tsc --noEmit && vite build -> dist
pnpm run preview:lan                  # 生产预览 0.0.0.0:4173（用户交付常用）
pnpm exec tsc --noEmit
pnpm exec vitest run --reporter=dot   # 203 项
pnpm run validate:content             # 内容/题库/世界快速校验
pnpm run art:bake                     # 重烘全部代码美术（会覆盖 public/assets PNG）
node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v7-report.json
# 单组调试：--only=spawn-weights-v7 / quiz-mix-v5 / home-v4 / full-flow / 906x405-dpr2 …（套件名精确匹配）
```

E2E 报告写入 `docs/qa/<basename>`，截图写入 `docs/screenshots/open-*.png`；新改动请换新报告名（如 `...v7-report.json`），保留历史证据。E2E 需要已有 Playwright（`C:/Users/17600/.dsh/profiles/desktop/node_modules/playwright`）或系统 Chrome/Edge；不自动下载。

> ⚠️ 别运行 `pnpm exec vitest list --json tests/xxx.test.ts`：`--json` 后面的位置参数会被 Vitest 当作输出文件，**覆盖测试源码**（实测事故，已从会话日志恢复）。需要 JSON 报告用 `pnpm exec vitest run --reporter=json --outputFile=docs/qa/xxx.json`。

## 常见扩展入口

- **新星灵**：`src/content/packs/xingya-open/spirits/<id>.json` + `model-manifest.json`（assets+actor）+ 代码美术 PNG（`tools/art/*` → `bake.html` → `bake-art.mjs`）+ 内容测试/评审板。默认不改引擎。
- **刷新/区域/地图/建筑/服务**：家长中心「星灵刷新」提供 9 个野生星灵 + 3 个区域的权重覆盖（写 `save.parent.spawnWeights` → `SpawnManager.setSpawnWeights` 热更新）；默认权重在 `worldData.ts SPAWN_ZONES` 与 `spirits/*.json spawn`，保底在 `spawnManager.startDay`；地图/建筑另需 `types.ts`、`tools/art/world-open.js`、`main.ts onWorldState/onExploreAction/openTownService`；改完重烘+build+全量 E2E。
- **题库/出题**：家长中心「题库管理」（写 `save.parent`）；战斗约 50% 题库 + 50% 随机生成（`open/learning.ts pickBattleQuestion`、`app/questions.ts`）。数学题库题受 `settings.ops`/`mathMax` 过滤；家长自定义数学题需规范题面 `a op b = ?`（或导入带 `constraints`）才进战斗；语言/生活/自定义非算术题启用即参与；邀请题保持温柔 ≤5 加减（或纯启用运算）。
- **技能/属性/稀有度/效果**：`open/types.ts`、`rules.ts`、`catalog.ts`、`battleEngine.ts`、`OpenBattleScene.ts`、`main.ts` UI/事件播放 + 对应测试；细节见 `docs/AI-HANDOFF.md` §7.4。
- **存档/设置**：`content/types.ts`、`defaults.ts`、`app/save.ts`、`ui/parentCenter.ts`、`main.ts` + `tests/save.test.ts`。
- **音频/PWA/布局**：`app/audio.ts`、`public/assets/bgm/tracks/`、`vite.config.ts`；`index.html`+`style.css`+`open.css`+`open-layout.css`（import 顺序 style→open→open-layout，后者最后覆盖；探索行高/媒体查询见文件尾）。

## 改完的交付清单

1. 更新/新增对应单测与（若涉及 UI/流程）`scripts/e2e-open.mjs` 断言。
2. 跑 `tsc --noEmit`、`vitest`、`pnpm run build`、在独立或重启的 4173 生产预览上跑**全量** E2E（含 `--offline`）并记录新报告；不只看单个用例。
3. 目检受影响截图（用视觉能力或让有图像输入的模型看）；更新 `README.md`、`docs/open-world-acceptance.md`、`docs/decisions-v0.7-open.md`、`docs/AI-HANDOFF.md`（架构/扩展边界/基线数字变了就必须更新本文件及 §11–§12）。
4. 确认没有遗留自己启动的后台端口/进程；最终用中文简洁汇报：改了什么、为什么、验证数字、证据路径、已知边界。

## 证据与文档

- 工程/扩展总指南：`docs/AI-HANDOFF.md`
- 总览与运行：`README.md`（本目录）、根目录 `../README.md`
- 设计与决策：`docs/open-world-redesign.md`、`docs/decisions-v0.7-open.md`、`docs/feature-one-click-home-spec.md`
- 验收与 QA 证据：`docs/open-world-acceptance.md`、`docs/qa/`（最新：`qa-open-final-v7-report.json` / `qa-open-final-v7-run.log`）、`docs/screenshots/open-*.png`（最新 `open-v7-spawn-weights.png`）
- 美术：`docs/art-bible-m0.md`、`docs/review-spirits-m2.png`（星尾狐/星角鹿待用户目检）、`docs/review-spirits-m3.png`（绵云咩/星泡鱼/栗栗猬/风铃雀待用户目检）
- M0/M1 旧文档与 `docs/model-manifest-guide.md` 为历史参考；当前内容包是 `xingya-open`，路径以 `docs/AI-HANDOFF.md` 为准。
