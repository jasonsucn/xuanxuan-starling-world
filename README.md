# 《萱萱的星灵世界》· 开放世界重构版（v0.3.0-open · 第二至七轮试玩修订已合入）

> **🤖 其他 AI / 新开发者接手请先读：[`docs/AI-HANDOFF.md`](docs/AI-HANDOFF.md)（AI 接手与扩展指南）**，以及同目录的 [`AGENTS.md`](AGENTS.md)（精简规则/命令入口）。该指南覆盖架构、模块 API、存档格式、星灵/地图/题库/技能/建筑/音频/PWA 扩展步骤、测试与调试钩子、历史踩坑与已知限制。本 README 继续保留为面向人的运行/功能/验收总览。

> **🌐 线上试玩（GitHub Pages）**：**https://jasonsucn.github.io/xuanxuan-starling-world/** ｜ 源码仓库：https://github.com/jasonsucn/xuanxuan-starling-world （`main` 推送后由 `.github/workflows/deploy-pages.yml` 自动发布 `dist/`）。

正式作品名 **《萱萱的星灵世界》**（XUANXUAN'S STARLING WORLD）。本版本按用户 2026-12-25 新方向，从线性“三好友 + 口算切磋”原型重构为 **开放世界自由探索 + 随机星灵 + 回合制战斗 + 图鉴/伙伴 + 昼夜与家**；已合入第二轮试玩反馈 6 项修订（随机家长门禁、恢复学习模式与战斗答题、点击寻路取代虚拟方向键、技能类型分色、“保存并退出游戏”、手机角色不被 UI 遮挡的三区域布局）、第三轮反馈：**手机横屏探索界面轻量化**、第四轮反馈：**「一键回家」**、第五轮反馈：**战斗题库 + 实时随机口算混合抽题**、第六轮反馈：**刷新多样性调整**，以及第七轮反馈：**家长设置星灵出现权重 + 风铃雀入野 + 星灵扩充至 10 只**。旧 M0/M1 版本作为归档保留（见文末“版本与归档”）。

- 技术：Phaser 3.90 + TypeScript 5 + Vite 7 + PWA（Workbox）；全代码像素美术，无 AI 图片 / 外部贴图。
- 面向 4 岁孩子：大按钮（手机端关键目标 ≥44px）、中文语音提示、无失败羞辱、无倒计时答题。
- 角色分工：PM/QA/美术由 lead 负责；应用编码、测试与修复原由 coder（gpt-6.1-sol / max）完成；第五轮因 coder 通道连续 `PI_AI_ERROR`，经用户明确授权由 lead 临时接手编码并按常规独立 QA 复跑。

## 快速开始

```powershell
cd game
pnpm install
pnpm dev            # 开发 http://127.0.0.1:5173/
pnpm build
pnpm preview        # 本机生产预览 http://127.0.0.1:4173/
pnpm run preview:lan  # 同一 Wi-Fi 的手机访问：监听 0.0.0.0:4173（先 ipconfig 查看电脑 IPv4）
```

> 当前服务也已在 `0.0.0.0:4173` 上运行（开发机当前 WLAN IPv4 为 **`192.168.3.165`**；此前曾为 `192.168.152.4`，DHCP 可能变化，请以 `ipconfig` 重新确认）。手机连接同一 Wi-Fi 后打开 `http://<电脑IPv4>:4173/`。局域网 `http://IP` 不是安全上下文，浏览器不会启用 Service Worker/PWA 安装，但核心玩法可玩；要验证离线 PWA 请用本机 `http://127.0.0.1:4173/` 或 HTTPS。

## 本轮 8 项设计要求的落地情况

| 用户要求 | 当前实现（v0.3.0-open） |
|---|---|
| 1. 开放世界、自由探索、捕获；视野更开阔 | 1600×960 俯视角开放地图，50×30 个 32px 地块：**晨风镇 / 绒绒原野 / 镜月湖 / 星露林**。**无任务线/无强制顺序**。第二轮起取消屏幕虚拟方向键：**点击/轻触地图自动寻路走过去**（可达点 BFS + 碰撞安全移动，点击障碍/湖/建筑自动选最近可达点/门前）；键盘 WASD/方向键仍作桌面辅助。探索相机 zoom 0.72（视野等效约 667×375，比旧 480×270 面积约 +93%）；手机竖屏探索采用加高的逻辑视口（390×844→480×580，360×740→480×549），等比不拉伸。 |
| 2. 属性/技能/数值/稀有度体系；高稀有难刷新 | 四属性 **叶 / 露 / 焰 / 星**（叶→露→焰→叶，星中性；克制 ×1.5、被克 ×2/3）；四稀有度 常见★/少见★★/稀有★★★/传说★★★★。每只星灵有生命/攻击/防御/速度种族值（+8.5%/级）、3–4 个技能（物攻/辅助/恢复/增益/削弱、冷却）与经验升级。刷新按区域权重 + 物种权重抽取；实测综合概率约：常见 44%、少见 48%、稀有 7%、传说 1%（详见验收报告），高稀有低刷新并出现在更深的星露林。 |
| 3. 小星灵随机生成、玩家去交互 | `SpawnManager` 在白天按区域权重选栖息地、按物种权重选星灵、随机可达空地放置；初始 3 只，以后每 7–13 秒有机会补到上限 4 只；不会卡在障碍/湖/镇内/重叠/玩家出生旁边。不再有固定位置。接近后出现世界气泡，按大按钮/空格交互。 |
| 4. 回合制、双方血量、完整特效与数值；玩家被击败后野生星灵原地消失等待重刷 | `BattleEngine`（纯状态机）与 `OpenBattleScene` + 战斗面板：双方 HP、速度决定行动顺序、伤害公式含攻击/防御/属性克制/本系加成/±8% 浮动、最少 1 点、冷却、状态增减益、治疗、敌方启发式 AI、胜负判定；回合逐事件播放飞行道具/属性爆发/受击抖动/伤害数字/克制提示/回血/升降级/倒下/捕获等特效。**玩家 HP 归零**：野生星灵立即从地图移除、`SpawnManager.remove` 重置下次随机刷新计时；伙伴战后自动恢复，无永久损失、无羞辱文案。 |
| 5. 完整图鉴，未捕获剪影+问号，可扩展 | `图鉴` 弹窗：未捕获卡片为羊皮纸底**纯黑剪影** + “？？？”名称 + 属性/稀有度/生命/攻击/防御/速度/技能全问号 + 占位介绍；捕获后显示立绘、名称/称号、属性、稀有度、基础数值、当前等级/经验/捕获次数、完整介绍与每个技能（类型/威力或恢复%/冷却/描述），并可“设为跟随伙伴”。图鉴/刷新/战斗/伙伴均由 `src/content/packs/xingya-open/spirits/*.json` 自动注册，**新增物种=加 JSON + 贴图与 manifest 条目**，不须改图鉴/工厂 switch；校验器与测试提供扩展门禁。 |
| 6. 捕获星灵选一只跟随（战斗也是它） | 初始伙伴为芽芽（已捕获）。捕获任意野生星灵后可在战果页“让 xx 跟随”，或在大厅/探索中点「伙伴」/「图鉴」切换；切换会立刻改变地图跟随的模型并保存；下一场切磋由该伙伴的等级/数值/技能出战。 |
| 7. 城镇与家；家长设白天时长；夜晚停刷；回家休息后尝试退出，次日白天 | 晨风镇包含 **我们的家（可进入休息）**、星芽杂货铺、晨风小医馆（外观+接口占位）。家长中心 → 白天时间可选 **1/2/3/5/10/15/20/30 分钟**（默认 5，4 岁推荐）；HUD 显示第几天、☀/🌙、倒计时与进度条。白天结束自动入夜：野生星灵立刻消失、不再刷新、全屏夜色、提示回家。夜晚点击家 → 确认 → 保存 `day.phase='rested'` → 晚安覆盖层 → 尝试 `window.close()`（普通浏览器标签页受安全限制不能脚本关闭：显示手动关闭提示与“重新睁开眼睛”按钮）→ **下次打开自动进入第 N+1 天白天，满时长重新计时**；若夜晚未休息就关闭，重开仍是夜晚，需回家休息。 |
| 8. 城镇可扩展商店/医院接口，本轮仅外观 | `worldData.ts`：`BUILDINGS[]`（外观点、门交互点、文案）与 `TOWN_SERVICES`（`shop` / `clinic`，`available:false` + 外形/占位对白）；`main.ts` 提供 `openTownService(id)` 集中接入入口，接通过`available:true`注册即可。本轮两个建筑只能外观交互与提示“以后会开放哦”，不实现店内功能。后续新增建筑 = 在生成器画外观 + 在 `BUILDINGS`/`TOWN_SERVICES` 注册 + 实现服务打开器。 |

## 第二轮试玩修订（2026-12-25，6 项全部已实现）

| 用户反馈 | 修订后的行为 |
|---|---|
| 1. 家长模式题永远是 6×7，要随机 10 以内乘法 | 每次打开家长验证都随机生成两个 **2–9** 的乘数（两个因数都不超过 10），答案动态计算；避免连续重复同一题；输错温和提示可重试，答对进家长中心。E2E 从可见题面动态计算答案，不再硬编码 42。 |
| 2. 战斗不答题，“星能模式”等选项不见了 | 家长中心新增 **「学习与模式」** tab：口算范围 5/10/20/50/100（默认 10）、运算方式 加/减/乘/除（默认只开加减）、切磋学习模式三选、恢复默认（10 以内加减、星能模式）。战斗按模式接入答题：**星能模式（默认）**—无冷却基础攻击免答，强化攻击（有冷却）与所有辅助技能先答一题；**严格模式**—所有技能先答一题；**轻松模式**—技能全部免答。**所有模式**在击败野生星灵后都有一道“邀请默契题”，答对才结算经验/胜利/捕获/图鉴解锁并移除野生；答错不扣血、不消耗回合、不扣冷却，可温和重试；答对后自动执行原先选的技能回合。题面+4 个大选项，可点「读题」语音。数字题服从家长设置的范围与运算方式。 |
| 3. 取消虚拟方向键，改为点击屏幕后人物自动走向该点 | 已从活动 DOM/输入逻辑/共用样式移除 `.dpad`；桌面鼠标点击、手机轻触地图：自动寻路（BFS 四邻格路径 + 圆形扫掠碰撞）走到目标，继续播放行走动画/朝向/伙伴跟随。点击新位置立即改道；点击湖面/树/建筑等不可走点会走到**最近可达地点**（点击建筑会走到门前）；模态/切磋/暂停/晚安时点击无效；键盘仍可随时接管并取消自动路线；落点有短暂像素标记。 |
| 4. 不同类型技能用不同颜色 | 统一技能功能类型并上色：**攻击=珊瑚红**、**防御=湖蓝**（自身防御增益）、**恢复=翠绿**、**增益=金黄**（自身攻击/速度增益）、**减益=紫色**（对敌削弱）。每个技能按钮同时显示功能类型徽章 + 元素徽章；图鉴技能行与伙伴技能列表同步类型色；附带增益的攻击（如阳光绽放）主类型仍为攻击。已实机截取露露蜗防御、铃铃兔增益、星灯鸮减益/恢复与攻击对比。 |
| 5. 菜单增加“保存并退出游戏” | 探索与切磋的暂停菜单都新增精确文案 **「保存并退出游戏」**（保留“保存并回到标题”另作选项）。点击后等待保存完成才尝试 `window.close()`；浏览器拒绝关页时显示“进度已保存，可以放心关闭页面啦～”及「回到标题」「继续游戏」按钮。未结束的切磋不会误计胜败/捕获/天数；保存失败会如实提示且不尝试关闭。 |
| 6. 手机模式下角色被游戏界面遮挡（用户 1446×791 截图中技能面板盖住角色脚部） | 战斗界面改为 **HUD / 等比游戏舞台 / 指令面板三个独立区域**：横屏指令面板在右侧栏，竖屏在下栏（不再绝对定位覆盖舞台）；技能、答题、冷却、结果各阶段都不遮三个角色（对手、出战伙伴、萱萱背影）。探索模式顶部 HUD、地图、底部 CTA/Dock 亦分区排布，移除 D-pad 后无空列；旧的 `56vh` 限制已去掉，地图画布与底栏相接。8 个视口逐阶段用实际角色包围盒与 UI 矩形做无交叠断言。 |

## 第三轮试玩修订（手机横屏探索轻量化，2026-12-25）

**用户反馈**：“手机横屏上下黑底太厚，造成视野太窄，重新优化一下，不要给玩家造成压抑的感觉”（附 1812×810 截图，即 906×405 CSS @DPR2）。

- **宽横屏紧凑探索布局**：针对宽横屏手机/横屏高宽比（aspect ≥ 约 1.9）的探索模式，上下工具条改为轻量深青渐变条：**顶栏 50 CSS px、底栏 58 CSS px**（原 906×405 为 76 + 94 = 170px），地图成为绝对主体；标题页、普通桌面（1446×791 / 1440×810 / 1366×768）、竖屏（390×844 / 360×740）和所有战斗布局保持原有实测值不变。
- **信息不丢失、视觉更轻**：顶栏用细金分隔与紧凑单行展示区域名、☀/🌙 与第几天、倒计时、伙伴头像/名称/等级，声音与暂停仍 ≥44px；去掉嵌套厚框与次要信息行。底栏为深青渐变工具条：主 CTA 高 46px（大而清晰）、移动提示“点击地图 / 轻触地面，自动走过去”内联在主按钮旁（不再单独占行，首次进入的欢迎提示也会说明点击移动）、图鉴/伙伴按钮保持 ≥44px。不再使用整块厚重纯黑背景，探索不再压抑。
- **实测占比（最终 lead 独立生产复核）**：906×405@DPR2 → 顶 50 / 底 58 / 地图 **297px = 73.33%**（物理截图 1812×810；相比旧版约 58%）；844×390 → 282px = **72.31%**；915×412 → 304px = **73.79%**；932×430 → 322px = **74.88%**；1812×810 CSS → 702px = **86.67%**；桌面 1446×791 仍为 84/112/595=75.22%，竖屏 390×844 仍为 74/174/596=70.62%。地图 canvas 真正填满中间区域，无额外黑边/留空；新的角色/按钮/点击触控/夜间回家/临时提示几何在 10 个视口全部验证通过。
- **保留功能**：点击/轻触寻路、无虚拟方向键、答题三模式与邀请默契题、技能类型分色、保存并退出、图鉴/伙伴、昼夜/晚安、PWA 离线全部回归通过；只改探索布局/首次引导与 E2E，数值/存档/美术/战斗布局未动。
- **第三轮截图**：`docs/screenshots/open-906x405-dpr2-explore-v3.png`（1812×810，对应用户原截图尺寸）、`open-844x390-explore-v3.png`、`open-932x430-explore-v3.png`、`open-915x412-explore-v3.png`、`open-1812x810-explore-v3.png`，以及夜间版本 `open-*-night-v3.png` 等；旧 `open-*-explore-v2.png` 保留为第二轮对照。

## 第四轮试玩修订（「一键回家」，2026-12-25 提出 / 2026-12-26 恢复后完成最终验收）

**用户需求**：“加一个‘一键回家’的功能”。完整规格与实现记录见 `docs/feature-one-click-home-spec.md`。

- **按钮与布局**：探索底栏在「图鉴」「伙伴」后新增第三个按钮 **「⌂ 一键回家」**（`#btnGoHome`，`title/aria-label` 含“一键回家”）。触控目标 ≥44px：906×405@DPR2 / 844×390 约 122×44px，390×844 约 115×44px，360×740 约 105×44px；10 个测试视口下不裁切、不溢出、不遮挡角色，**不改变第三轮横屏 50px/58px 与地图 73.33%**，战斗四阶段布局与零遮挡不受影响。
- **即时安全传送**：点击后由 `OpenWorldScene.goHome()` 立即把萱萱送到 `findHomeArrivalPoint()` 在真实 baked collision 中算出的安全落点 **`(1136, 816)`**——距「我们的家」门点 `(1140, 816)` 仅 **4px**，可达、圆形碰撞（r=7）不阻塞、不在建筑内。旧的点击寻路、路径、目的地、落点标记、方向/步进残余全部清空；角色停止行走动画、朝下待机；hero、跟随伙伴、相机与 near/bubble/CTA 同步；之后不会继续往旧目标走（E2E 等 550ms 确认稳定）。
- **白天**：到家显示温和 toast「到家啦～这是我们的家。」（首页/伙伴状态正常），不弹休息确认、不改时段；重复点击幂等。
- **夜晚**：传送到门前并**自动打开现有“要回家休息了吗？”确认弹窗**：点「晚安，去睡觉啦」走既有 `rested` → 晚安层 → 次日白天完整流程；点「再待一会儿」关闭后仍在门前、夜晚 CTA 为「回家休息」，再次点「一键回家」可再次弹确认。**不直接强制休息**；模态/暂停/战斗/标题/保存处理中不触发；防连点。
- **数据与边界**：仅更新 `save.progress.player` 的坐标并静默落盘（重载后仍在门前）；**不改变** day/dayMinutes/day.day/phase/rested、totals、roster、partner；不触发战斗/捕获，不刷新或清除原有野生星灵；不修改数值/存档 schema/美术。
- **最终验证（lead 独立重建并复跑，2026-12-26 恢复后）**：`tsc --noEmit` 0 错误；`vitest` **15 文件 / 189 项全部通过**（新增 home 落点 ×2）；`pnpm run build` 通过（`dist/assets/index-k9mAHpKg.js` 1,397,352 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2305.31 KiB）；在 `0.0.0.0:4173` 生产预览（PID 21840）上独立运行 `scripts/e2e-open.mjs --offline` **182/182 项全部通过**，runtime/console/HTTP/request 错误 **0**，**PWA 离线通过**，报告记录 **79 张截图**。182 项 = 原 V3 145 项全部保留 + 5 项一键回家日夜/重载/专项 + 10 视口 home hint 单行/布局断言 + 相关 0 错误断言。coder 自测：`e2e-v4-prod.json` 150/150（home 文案缩短前）+ 文案微调后 `e2e-v4-home-polish-prod.json` 7/7 与 `e2e-v4-home-hint-prod.json` 30/30；lead 最终全量 182/182 已覆盖微调后最终源码。
- **证据**：`docs/qa/qa-open-final-v4-report.json`（lead 最终独立复核 182/182，offline passed，79 截图）、`docs/qa/qa-open-final-v4-run.log`、`docs/qa/qa-v4-unit-final-run.log`（189/189）、`docs/qa/qa-v4-build-final.log`、`docs/qa/e2e-v4-prod.json`（coder 150）、`docs/qa/e2e-v4-home-polish-prod.json`（7）、`docs/qa/e2e-v4-home-hint-prod.json`（30）；历史 V3/V2/V1 报告继续保留。
- **第四轮截图**：`docs/screenshots/open-906x405-dpr2-home-v4.png`（1812×810，三按钮+单行提示）、`open-844x390-home-v4.png`、`open-390x844-home-v4.png`、`open-906x405-dpr2-home-night-confirm-v4.png`、`open-906x405-dpr2-home-night-after-cancel-v4.png`。
- **过程备注（如实）**：2026-12-25 11:12–11:47 coder 通道曾连续 TIMEOUT/TRANSPORT 未写入任何代码；lead 在 11:45 将任务转给新的 coder 会话（coder-home3，同为 gpt-6.1-sol），随后完成实现/单测/E2E；用户 12-25 12:02 要求安全暂停，12-26 17:34 恢复（“继续”）后由 lead 完成最终独立复测与文档。暂停/接续记录保存在 `docs/PAUSE-STATE.md`。

## 第五轮试玩修订（战斗题库 + 随机口算混合，2026-12-26）

**用户质疑**：「为什么算术题是基于题库而不是随机生成，题库里没有乘除法题目，那设置里的乘除法选项岂不是毫无意义。另外，战斗过程中基本没有出现算术题之外的题型，你确定题目是随机出现的吗」。

**核对结论（如实）**：改造前战斗题**确实是随机生成**（`BattleQuizGate` → `generateArithmeticQuestion(settings, ...)`，种子含 `Date.now()+Math.random()`），并不读题库；`operatorPool()` 会按 `settings.ops` 过滤，勾选乘除后就会出 ×、÷，只是默认只开加减。但用户指出的**真实缺陷成立**：① 战斗只有算术题，内置题库里的语言/生活题与家长自定义题完全没进战斗；② 邀请默契题固定 5 以内加减，不受乘除开关影响；③ 家长中心「题库（预留）」标签与实际“随机生成”的关系容易误导。用户选择方案：**战斗接入题库 + 随机口算混合**。

- **混合抽题**：`src/open/learning.ts` 新增纯函数 `pickBattleQuestion()`，`BattleQuizGate` 可选注入 `QuestionRepository` 与 `() => save.parent`；每道题约 50% 从**已启用题库**（内置 20 道数学 + 2 道语言 + 2 道生活，以及家长自定义/导入题）随机抽、50% 按 `settings.ops` / `settings.mathMax` **实时随机生成**，避免连续重复本场最近 8 题。`main.ts` 传入实时题库状态并暴露 QA 钩子 `debug.setQuizRngSeed` / `debug.quizHistory` / `battle.quiz`。
- **设置真正生效**：题库中的数学题按 `constraints` / 题面解析，只有运算在 `settings.ops` 中开启且数字不超过 `settings.mathMax` 才允许入池；语言/生活/家长自定义非算术题只要启用即参与。勾选乘、除后**生成题会出现 ×、÷**（如 `10 × 2 = ?`），并正确筛选题库数学题；停用或删除的题不再被抽到。邀请默契题仍保持温柔（≤5、加减），同时可来自题库语言/生活题与温柔数学题。
- **家长中心说明**：tab「题库（预留）」改为「题库管理」，学习与模式与题库页均明确写出“战斗题目 = 已启用题库随机题（数学/语言/生活/家长自定义）＋ 按范围与运算实时生成的口算题”。
- **不变**：答错不扣血/不消耗回合/可重试、答对后执行原动作、邀请题门禁捕获、战斗引擎/数值/存档 schema/美术/布局均未改。
- **最终验证（lead 独立复跑，2026-12-26）**：`tsc --noEmit` 0 错误；`vitest` **15 文件 / 193 项通过**（+4 项混合抽题单测）；`pnpm run build` 通过（`dist/assets/index-X6ufwUF2.js` 1,400,646 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2308.53 KiB）；4173 生产预览（PID 24036）独立全套 E2E **186/186 通过**，离线通过，runtime/console/HTTP/request 错误 0，81 张截图。V5 专项实测 40 道题中 bank 22 / generated 18、涵盖 life/math/language 分类；开启乘除后 21 题中 5 道 ×/÷；停用 `lang.builtin.01` 后不再出现。证据：`docs/qa/qa-open-final-v5-report.json` / `.run.log`、`docs/qa/qa-v5-unit-run.log`、`docs/qa/qa-v5-build.log`；截图 `docs/screenshots/open-v5-quiz-bank.png`（生活题「看到红灯亮了…」）、`open-v5-quiz-mul.png`（`10 × 2 = ?`）。
- **分工备注**：本轮原 coder（gpt-6.1-sol）通道连续 `PI_AI_ERROR` 无法写入，经用户明确授权由 lead 临时接手编码并按常规独立 QA 复跑；美术/数值/存档/布局未受影响。

## 第六轮调整（刷新多样性，2026-12-26）

用户反馈：“原来的题库怎么不见了？打了几轮几乎只看到蜗牛和兔子，为什么？”核对结果：题库仍在家长中心第 3 个 tab「题库管理」（24 道齐全，第五轮起已参与战斗）；蜗牛兔子刷得多是因为旧概率 `lulu 50.8% + rabbit 35.4% = 86.2%`，且镇子南/西是只有这两种的原野，星露林在北边。按用户选择「适度提高多样性」调整区域与物种权重（`worldData.ts` + 5 个物种 JSON），并在 `SpawnManager.startDay()` 增加“每天初始 3 只至少 1 只来自星露林”的温和保底。重抽样 10000 次：常见≈48.2% > 少见≈43.0% > 稀有≈7.6% > 传说≈1.2%，保持稀有度递减与物种顺序，蜗牛+兔子降至约 76.0%，星灯鸮≈15.2%、星尾狐≈7.6%、星角鹿≈1.2%。`tsc` 0 错误、193 单测、build（`index-BXBJcMRc.js`，PWA 75 条）、4173 生产全套 E2E **186/186**（含离线、0 错误）通过；证据 `docs/qa/qa-open-final-v6-report.json`、`qa-open-final-v6-run.log`、`qa-v6-build.log`。

## 星灵阵容（6 种，全部可捕获 + 图鉴收录）


| No. | 名称 | 称号 | 属性 | 稀有度 | 基础 HP/攻/防/速 | 出没 | 获取 |
|---|---|---|---|---|---|---|---|
| 1 | 芽芽 | 嫩芽星灵 | 叶 | 常见 | 52 / 12 / 11 / 11 | —（初始伙伴） | 开局即有；4 个技能：嫩芽拍拍、飞叶小旋、阳光绽放、晨露滋养 |
| 2 | 露露蜗 | 露水星灵 | 露 | 常见 | 48 / 10 / 12 / 8 | 绒绒原野、镜月湖畔（Lv.1–2） | 战胜后捕获；水珠弹、螺旋水泡、硬壳守护 |
| 3 | 铃铃兔 | 铃花星灵 | 叶 | 少见 | 48 / 13 / 9 / 14 | 绒绒原野、星露林（Lv.2–3） | 战胜后捕获；青草踢、跃兔冲击、铃花摇铃、三叶回春 |
| 4 | 星灯鸮 | 星灯星灵 | 星 | 少见 | 54 / 12 / 12 / 10 | 星露林（Lv.2–3） | 战胜后捕获；星灯微光、星辉俯冲、夜羽凝视、月眠恢复 |
| 5 | 星尾狐 | 焰尾星灵 | 焰 | 稀有 | 50 / 16 / 9 / 16 | 星露林（Lv.3–4） | 战胜后捕获；火星尾焰、流星火尾、狐火燃心、狐影轻跃 |
| 6 | 星角鹿 | 星角星灵 | 星 | 传说 | 64 / 15 / 14 / 13 | 星露林（Lv.4–5） | 战胜后捕获；星角微光、流星冲撞、森之祝福、星耀守护 |

- 图鉴扩展校验：`validateOpenCatalog()`（`src/open/catalog.ts`）+ `tests/open-content.test.ts` 检查唯一 id/no、合法属性/稀有度、技能效果字段、每只至少一个可无冷却攻击技、至少一个可无冷却技能、模型与 PNG/动画引用、肖像存在；未知/原型键会在存档读取时被剔除。
- 美术生成器：`tools/art/spirits-extra.js`（风铃雀/露露蜗）、`spirits-m1.js`（铃铃兔/星灯鸮）、`spirits-m2.js`（星尾狐/星角鹿）、`world-open.js`（开放地图 + 碰撞烘焙）、`bake.html`、`scripts/bake-art.mjs`。新星灵需先过无文字辨识度评审（`docs/review-spirits-m2.png`、`docs/review-spirits-m1.png`、`docs/review-sparrow-v2.png`）。

## 操作方式

| 场景 | 操作 |
|---|---|
| 标题 | 「开始冒险 / 继续冒险」、重新开始（二次确认）、家长中心 |
| 开放世界 | **点击/轻触地图任意处，萱萱自动寻路走过去**（点击建筑会走到门前；点击湖/树等障碍会走到最近可达点；无屏幕虚拟方向键）；键盘 WASD/方向键或斜向仍可手动覆盖自动路线。靠近野生星灵、家或建筑后按 **空格 / E / Enter** 或底部大按钮；「图鉴」「伙伴」切换/查看；**「一键回家」立即传送到家门（白天提示到家；夜晚自动弹休息确认）**；右上音乐开关/暂停 |
| 回合制切磋 | 点右侧/下方技能按钮（4 个或 3 个，按类型彩色显示类型徽章、元素、类型/火力、冷却、说明）；需要强化星技/严格模式时先答一道题（来自已启用题库的数学/语言/生活/自定义题，或按家长设置实时随机生成的口算题；4 或 3 个大选项，答错温和重试，答对自动出招；技能题可点「返回选技能」取消）；胜利后答一道邀请默契题再捕获；冷却中的技能置灰并显示剩余回合；HP 条实时变化；暂停可看设置/家长中心/暂时离开（星灵留在原地）/保存并回到标题/保存并退出游戏 |
| 家园 | 夜晚在家门口按大按钮 → 确认睡觉 → 晚安；次日打开自动白天；白天回家只显示温馨提示 |
| 家长中心 | 标题/暂停 → 家长中心 → 回答**随机的 10 以内乘法题**（2–9 × 2–9）→ 「白天时间」/「学习与模式」/「题库管理」/「存档与备份」 |

## 家长中心与存档

- **白天时间**（新默认设置项 `settings.dayMinutes`，1/2/3/5/10/15/20/30 分钟，默认 5）：修改并保存后，若当前仍在白天，会按新时长重新开始今天倒计时；夜晚状态不变。
- **学习与模式**（第二轮恢复，第五轮接通题库）：`settings.mathMax`=5/10/20/50/100（默认 10）；`settings.ops` 加/减/乘/除（默认只开加、减）；`settings.mode`=`energy` 星能模式（默认）/`strict` 严格模式/`relaxed` 轻松模式；「恢复默认学习设置」= 10 以内加减 + 星能模式。学习设置与白天时长相互独立保存。战斗答题由 `src/open/learning.ts` 的 `BattleQuizGate` + `pickBattleQuestion()` 纯逻辑门禁驱动，不改 `BattleEngine` 的 HP/伤害纯数值规则。语义见上表“第二轮试玩修订”第 2 项：**三种模式的出招免答规则不同，但胜利后都有邀请默契题**；答错只是温和鼓励并重试，不扣血、不消耗回合。题库 tab（「题库管理」）的 24 道内置题（20 数学 + 2 语言 + 2 生活）及家长自定义/导入题**已实际参与战斗随机抽题**，停用则不抽；数学题还会按 `ops`/`mathMax` 过滤。
- **存档 schemaVersion = 3**：`progress = {player{x,y,dir}, partnerId, roster{speciesId:{level,xp,captures,capturedAt}}, day{day,phase,startedAt,endsAt}, flags, totals{battlesWon,battlesLost,captures}}`；存储 key 保留历史后缀以发现旧档。
  - **旧 v1/v2 迁移**：`normalizeSave` 把旧 `progress.spirits` 里已结为朋友（`friend:true`）的 `lulu / lingling-rabbit / starlamp-owl` 迁入新捕获名单（Lv.2），若曾结交露露蜗则默认伙伴绑定露露蜗，否则保留芽芽；位置重置到晨风镇；保留设置（含新白天时长默认 5）、家长题库与备份；v1 `progress.lulu` 同样迁移。
  - **清洗**：剔除未知/`__proto__` 等键、等级/经验/捕获数/时间戳范围钳制、partner 必须存在于名单且芽芽始终保留；`capturedAt` 等有安全上限。
  - 主存档损坏自动从备份恢复；家长中心支持导出/导入、显式恢复最近备份（会重新载入）、清除全部数据（二次确认）、重新开始（保留设置与题库，重置 roster/day/位置）。
  - **保存并退出游戏**（第二轮新增）：暂停菜单中点击后，等待 `SaveService` 写入成功后才尝试 `window.close()`；若浏览器阻止关闭（普通标签页常见），出现“进度已保存，可以放心关闭页面啦～”提示，可用「回到标题」或「继续游戏」。探索中退出保存当前坐标/时段/伙伴/roster；切磋中退出不结算该场（不计胜败、不捕获、不改变白天/夜晚或天数），下次进入回到战前位置并继续原时段；若战果页已结算则保存已结算内容。保存失败会如实提示、不冒充成功、不调用关闭。它是独立退出流程，不等于回家睡觉（不会进入次日/rested）。
  - 自动保存：进入探索、切磋开始与战果、捕获/升级、切换伙伴、设置/题库/白天时长改动、休息前、隐藏/离开页面前（`visibilitychange`/`pagehide`）都会保存；探索位置在切磋开始、保存退出和页面隐藏/离开时落盘（纯点击走动途中不逐帧落盘）。
- **回合制数值细节**：`damage = max(1, round(power × 攻/防 × 0.62 × 属性倍率 × 本系1.15 × rand(0.92–1.08)))`；行动顺序由有效速度决定（玩家同速优先）；冷却 `cd+1` 后每回合末减 1；buff/debuff 等级 -2..+2（倍率 0.5/0.67/1/1.5/2），持续回合在回合末递减；治疗不超过最大 HP；击败全部 HP 才算胜/负，无随机闪避。
- **技能功能类型分色**：`src/open/rules.ts` 的 `skillType()` 统一分类：attack（伤害）/defense（自身防御提升）/heal（恢复）/buff（自身攻击或速度提升）/debuff（对敌降低属性）；`main.ts` 的技能按钮、图鉴技能行、伙伴卡及 CSS 使用同一分类色。截图：`docs/screenshots/open-v2-buff-colors.png`、`open-v2-defense-colors.png`、`open-v2-debuff-colors.png`。
- **星灵生成与家长权重（第七轮 10 物种）**：默认区域权重 `meadow 0.52 / lakeside 0.10 / forest 0.38`；物种权重 `lulu 34 / yunmian 22 / rabbit 11 / sparrow 9 / owl 11 / xingpao 7 / fox 5.5 / liliwei 3.5 / deer 1.2`。10000 次确定性抽样：露露蜗 28.9%、绵云咩 19.1%、铃铃兔 16.6%、风铃雀 12.4%、星灯鸮 8.7%、星泡鱼 6.4%、星尾狐 4.1%、栗栗猬 2.8%、星角鹿 0.95%；稀有度合计 常见 48.0% > 少见 44.1% > 稀有 6.9% > 传说 0.95%，严格递减。家长中心新增 **「星灵刷新」** tab，可直接修改 9 个野生星灵与 3 个区域的权重（0 = 不出现），实时显示估算概率并支持「恢复默认权重」；保存后立即影响下一次刷新，写入 `save.parent.spawnWeights`，全 0 时自动回退默认。每天初始 3 只保底至少 1 只星露林物种；夜间一律不刷并清场。

## 第七轮试玩修订（家长权重 + 风铃雀入野 + 10 星灵，2026-12-26）

用户要求：①在家长设置中增加修改星灵出现权重的功能；②把风铃雀设为野外星灵；③星灵数量增加到 10 只。

- **家长「星灵刷新」**：家长中心第 4 个 tab（`data-tab="spawn"`），9 个野生星灵权重（0–100）+ 3 个区域权重（0–1）+ 实时全局概率估算 + 保存/恢复默认；`SpawnWeightConfig` 写入 `save.parent.spawnWeights`（`normalizeSave` 清洗键与范围），`SpawnManager.setSpawnWeights` 与 `OpenWorldScene.setSpawnWeights` 热更新，不改存档结构、不重置进度或题库。
- **风铃雀入野 + 新 3 只**：`windbell-sparrow`（no=10，少见/星，原野+森林，复用已烘焙的 `sparrow-v2-frame-*.png`）、`yunmian` 绵云咩（no=7，常见/露，原野+湖畔）、`xingpao` 星泡鱼（no=8，少见/露，湖畔+森林）、`liliwei` 栗栗猬（no=9，稀有/叶，森林）；新增 `tools/art/spirits-m3.js` 代码像素生成器、9 张烘焙 PNG、manifest 条目，**无 AI 图片**；评审板 `docs/review-spirits-m3.png`，自检辨识度通过、待用户目检。
- **最终验证（lead 独立复跑）**：`tsc --noEmit` 0 错误；`vitest` **15 文件 / 203 项通过**；`pnpm run build` 通过（`index-Aj2T8u4T.js` 1,416,880 B，PWA 预缓存 84 条 / 2348.70 KiB）；4173 生产预览（PID 11136）全套 E2E **189/189 通过**，离线通过，0 错误，**82 张截图**。证据：`docs/qa/qa-open-final-v7-report.json` / `.run.log`、`qa-v7-build.log`、`docs/screenshots/open-v7-spawn-weights.png`、`docs/review-spirits-m3.png`。
- **战败处理**：玩家伙伴 HP 归零即 `phase='lost'`，野生星灵由 `removeWild` 移除并等待下一次随机刷新（不是固定复活在同一点）；`battlesLost+1`；返回原野仍为当前时段（若已入夜则仍须回家休息）。

## 测试与验收

```powershell
cd game
pnpm exec tsc --noEmit
pnpm exec vitest run --reporter=dot              # 最终：15 文件 / 203 项通过
pnpm run build
node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v7-report.json
```

- **第七轮最终验证（lead 独立复核，2026-12-26，10 星灵 + 家长权重）**：`tsc --noEmit` 0 错误；`vitest run` **15 文件 / 203 项全部通过**；`pnpm run build` 通过（`dist/assets/index-Aj2T8u4T.js` 1,416,880 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 84 条 / 2348.70 KiB）；4173 生产预览（PID 11136）全套 E2E **189/189 通过**，离线通过，0 错误，**82 张截图**；`spawn-weights-v7` 实测家长权重覆盖后 30 次抽样全为指定星灵/区域，恢复默认后多样性回归。证据：`docs/qa/qa-open-final-v7-report.json`、`qa-open-final-v7-run.log`、`qa-v7-build.log`、`docs/screenshots/open-v7-spawn-weights.png`、`docs/review-spirits-m3.png`。
- **第六轮最终验证（lead 独立复核，2026-12-26，刷新多样性调整）**：`tsc --noEmit` 0 错误；`vitest run` **15 文件 / 193 项全部通过**；`pnpm run build` 通过（`dist/assets/index-BXBJcMRc.js` 1,400,928 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2308.80 KiB）；4173 生产预览（PID 22708）独立全套 E2E **186/186 通过**，离线通过，runtime/console/HTTP/request 错误 0。证据：`docs/qa/qa-open-final-v6-report.json`、`qa-open-final-v6-run.log`、`qa-v6-build.log`；10000 次抽样概率见「第六轮调整」。
- **第五轮最终验证（lead 独立复核，2026-12-26，题库混合抽题）**：`tsc --noEmit` 0 错误；`vitest run` **15 文件 / 193 项全部通过**（+4 项混合抽题单测）；`pnpm run build` 通过（`dist/assets/index-X6ufwUF2.js` 1,400,646 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2308.53 KiB）；在重启后的 `0.0.0.0:4173` 生产预览（PID 24036）独立运行 `scripts/e2e-open.mjs --offline` **186/186 通过，0 失败、runtime/console/HTTP/request 错误 0，offline passed/controlled=true，81 张截图**。V5 专项 `quiz-mix-v5` 真实战斗 40 题 bank 22 / generated 18、出现 life/math/language 分类；勾选乘除并设 mathMax=20 后 21 题中 5 道 ×/÷；停用内置语言题 `lang.builtin.01` 后不再出现。证据：`docs/qa/qa-open-final-v5-report.json`、`docs/qa/qa-open-final-v5-run.log`、`docs/qa/qa-v5-unit-run.log`、`docs/qa/qa-v5-build.log`；截图 `open-v5-quiz-bank.png`（生活题「看到红灯亮了…」）、`open-v5-quiz-mul.png`（`10 × 2 = ?`），均经目检无角色遮挡/文字裁切。
- **第四轮最终验证（lead 独立重建并复跑，2026-12-26 恢复后，包含 home hint 文案微调后的最终源码）**：`tsc --noEmit` 0 错误；`vitest run` **15 文件 / 189 项全部通过**；`pnpm run build` 通过（`dist/assets/index-k9mAHpKg.js` 1,397,352 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2305.31 KiB）；在 `0.0.0.0:4173` 生产预览（PID 21840）上独立运行 `scripts/e2e-open.mjs --offline` **182/182 项通过**，failed=0、runtimeErrors=0、errors=0，**PWA offline passed/controlled=true**，报告记录 **79 张截图**。证据：`docs/qa/qa-open-final-v4-report.json`（lead 独立 182/182）、`docs/qa/qa-open-final-v4-run.log`、`docs/qa/qa-v4-unit-final-run.log`（189/189）、`docs/qa/qa-v4-build-final.log`、`docs/qa/e2e-v4-prod.json`（coder 生产 150，home 文案微调前）、`docs/qa/e2e-v4-home-polish-prod.json`（7）、`docs/qa/e2e-v4-home-hint-prod.json`（30）。测试命令尾部应显示 `OPEN V3 E2E ALL PASS passed=182 failed=0 runtime=0`（套件内部名沿用旧称，报告内容为 V4 最终验收）。
- **第三轮最终验证（lead 独立复跑，冻结后的最终源码/构建）**：`tsc --noEmit` 0 错误；`vitest run` **15 文件 / 187 项全部通过**；`pnpm run build` 生成 `dist/`（`index-Rv-Kc9B7.js` 1,395,889 B、`index-DBE6j_01.css` 102,211 B；PWA Workbox 预缓存 75 条、约 2303.5 KiB）；在重启后的 `0.0.0.0:4173` 生产预览上独立运行 `scripts/e2e-open.mjs --offline` **145 项全部通过**，runtime/console/HTTP/request 错误 **0**；**PWA 离线通过**：Service Worker 接管 → 断网 → 刷新 → 标题 → 探索 → 点击移动。报告记录 **72 张截图**。独立报告含 10 个视口（原 8 个 + **906×405@DPR2** + **1812×810 CSS**），并新增每视口的 `exploration toolbar/map geometry` 实测：906×405@DPR2 top 50 / bottom 58 / map 297 = **73.33%**；844×390 → 282 = **72.31%**；915×412 → 304 = **73.79%**；932×430 → 322 = **74.88%**；1812×810 CSS → 702 = **86.67%**；1446×791、1440×810、1366×768、390×844、360×740 保持第二轮高度。coder 自测开发全量 143 项、生产全量 145 项（含离线）通过，`unit-v3-report.json` 187/187。
  - 第三轮证据：`docs/qa/qa-open-final-v3-report.json`（lead 独立复核，**145/145**，offline passed，72 张截图）、`docs/qa/qa-open-final-v3-run.log`、`docs/qa/qa-v3-unit-run.log`（lead 187/187）、`docs/qa/qa-v3-build.log`、`docs/qa/e2e-v3-prod.json`/`.log`（coder 生产 145）、`docs/qa/e2e-v3-dev.json`/`.log`（coder 开发 143）、`docs/qa/unit-v3-report.json`（187）。
  - 第二轮历史证据保留：`docs/qa/qa-open-final-v2-report.json`（lead 独立复核 98/98、offline passed、57 张截图）、`docs/qa/e2e-open-v2-prod.json`（93，家长排版修复前）、`e2e-open-v2-dev.json`（92）、`e2e-open-v2-parent-layout.json`（5）、`unit-open-v2-report.json`（187）。
  - 第一轮历史证据保留：`docs/qa/qa-open-final-report.json`（47/47）、`e2e-open-report.json`、`unit-open-report.json`。
- **第二轮 E2E 覆盖范围（8 个视口 × 四阶段几何验收）**：视口 **1446×791、1440×810、1366×768、844×390、932×430、915×412、390×844、360×740**；每个视口验证探索阶段角色不被 HUD/CTA 遮挡、真实鼠标/触摸点击换算正确并到达停止、战斗 command/quiz/cooldown/result 四阶段三个角色实际包围盒与 HUD/面板 DOM 矩形无交叠、触屏完整答题→胜利→邀请题→捕获→图鉴解锁→换伙伴跟随、关键控件≥44px、无横向溢出、零错误。另有专项：随机家长门禁换题与动态答案、学习设置保存/恢复默认不改变白天时间、点击长距离自动走到终点并 idle、新点击立即改道、键盘辅助取消路线、跨湖绕行与点水面到最近陆地、点医馆走到门前不穿建筑、模态取消路径并锁移动、星能模式基础攻击免答、强化攻击答题与答错不改变 HP/回合/冷却/答对只结算一轮、严格模式所有技能答题、轻松模式技能免答但胜利仍要默契题、邀请题在所有模式门禁捕获/经验/胜场/图鉴、真实捕获兔/鸮验证增益/减益/攻击色与图鉴/伙伴同色标签、战败无需邀请且野生移除/败场+1、探索与切磋中“保存并退出游戏”落盘/不误计/重载恢复、夜晚清场且点击仍可走、回家 rested→次日白天完整计时、家长学习表单在 1446×791 与 390×844 无文字裁切/横向溢出、离线 SW 重载探索与点击移动、全程 runtime/console/HTTP/request 错误 0。
- **单元测试覆盖**：第一轮 156 项全部保留；第二轮新增 `tests/open-learning.test.ts`（随机门禁范围/变化、模式判定、星能/严格/轻松、基础/强化、邀请门禁、错误不扣回合）、`tests/open-pathfinding.test.ts`（路径/绕障/最近可达/建筑门/水岸/扫描碰撞）、`tests/open-exit.test.ts`（先保存再尝试关闭、保存失败不关闭、未结算战斗不误计）等共 +31 项；第四轮新增 2 项 `findHomeArrivalPoint` 落点单测（真实 collision：可达/不阻塞/距门≤46/不在建筑内）；第五轮新增 4 项题库+随机口算混合抽题单测；第七轮新增 2 项家长刷新权重覆盖/清洗单测，且 10 物种扩展带来 8 项数据驱动用例；总 **15 文件 / 203 项**。
- **截图**：`docs/screenshots/open-*.png`（第五轮最终生产 E2E 报告记录 81 张，加上历史对照图更多）。**第五轮重点（题库混合）**：`open-v5-quiz-bank.png`（生活题「看到红灯亮了…」）、`open-v5-quiz-mul.png`（`10 × 2 = ?`）。**第四轮重点（一键回家）**：`open-906x405-dpr2-home-v4.png`（1812×810，绿色三按钮底栏+单行提示+到家 toast）、`open-844x390-home-v4.png`、`open-390x844-home-v4.png`、`open-906x405-dpr2-home-night-confirm-v4.png`、`open-906x405-dpr2-home-night-after-cancel-v4.png`。**第三轮重点（横屏轻量）**：`open-906x405-dpr2-explore-v3.png`、`open-844x390-explore-v3.png`、`open-932x430-explore-v3.png`、`open-915x412-explore-v3.png`、`open-1812x810-explore-v3.png` 及对应 `open-*-night-v3.png`。第二轮重点：`open-1446x791-battle/quiz/cooldown/result/explore-v2.png`、`open-v2-parent-learning-1446x791.png` 与 `-390x844.png`、`open-v2-invite-quiz.png`、`open-v2-defense-colors.png`/`open-v2-buff-colors.png`/`open-v2-debuff-colors.png`、`open-v2-save-exit.png`、`open-v2-offline.png`。第一轮旧截图保留作历史对照，**最新以第五轮 v5 为准**。模型评审板仍为 `docs/review-spirits-m2.png`、`docs/review-spirits-m1.png`、`docs/review-sparrow-v2.png`。
- AI 接手/扩展文档：**`docs/AI-HANDOFF.md`**（架构、API、存档、扩展 cookbook、测试/调试/踩坑，接手必读）与 `AGENTS.md`；设计/验收文档：`docs/open-world-redesign.md`、`docs/open-world-acceptance.md`、`docs/model-manifest-guide.md`（历史 M1 手册；当前开放包 model-manifest 路径与扩展步骤以 `docs/AI-HANDOFF.md` 为准）、`docs/decisions-v0.7-open.md`。

## 目录结构（新增主导部分）

```
game/
├─ index.html                 开放世界 HUD / 双战斗卡 / 控制台 / 标题 / 晚安层
├─ src/
│  ├─ main.ts                 新开放世界 GameApp（探索、点击寻路控制、答题回合驱动、捕获、图鉴、伙伴、昼夜、存档、保存退出）
│  ├─ open.css / open-layout.css   开放世界/战斗/图鉴/夜色样式 + 第二轮三区域 + 第三轮宽横屏轻量探索工具条布局
│  ├─ open/
│  │  ├─ types.ts, rules.ts   物种/元素/稀有度/技能/属性公式/升级
│  │  ├─ registry.ts          物种 JSON 自动 glob 注册 + manifest 查找 + 肖像/世界模型
│  │  ├─ catalog.ts           扩展校验（开发/测试门禁）
│  │  ├─ learning.ts          家长随机门禁题、模式判定、pickBattleQuestion（题库+随机口算混合）、BattleQuizGate 纯答题门禁
│  │  ├─ worldData.ts         开放地图、镇/家/店铺/医院、刷新区域与权重
│  │  ├─ collision.ts         圆形碰撞 + BFS 可达 + 点击自动寻路
│  │  ├─ spawnManager.ts      随机刷新引擎（权重/夜禁/重刷/上限）
│  │  ├─ battleEngine.ts      纯回合制数值引擎
│  │  ├─ daytime.ts           白天/夜晚/休息/次日时钟
│  │  └─ scenes/OpenBootScene.ts, OpenWorldScene.ts, OpenBattleScene.ts
│  ├─ app/{save,audio,storage,questions,exit}.ts   共享存档(v3 迁移)/音频/存储/题库/保存并退出安全流程
│  ├─ content/{types,defaults}.ts             新进度/Settings.dayMinutes
│  ├─ ui/parentCenter.ts      家长中心：白天时间 / 学习与模式（范围+运算+三模式）/ 题库管理 / 存档备份
│  └─ content/packs/xingya-open/{pack,model-manifest}.json + spirits/*.json
├─ tools/art/{world-open.js, spirits-m2.js, bake.html} 开放地图、星尾狐、星角鹿与烘焙
├─ public/assets/pixel/open/{xingya-open-world.png, open-world-collision.json}
├─ scripts/{bake-art.mjs, e2e-open.mjs}      烘焙与新 E2E（旧 e2e*.mjs 已停用归档）
├─ tests/                     15 文件 193 项（open-* 含 learning/pathfinding/exit/home 落点/题库混合 + save + 旧 generator/repository 等）
└─ docs/                      开放世界设计/验收/决策、历史 M0/M1 文档、截图、QA 报告
```

## 扩展指南

### 新增星灵（主要扩展方式）
1. 在 `src/content/packs/xingya-open/spirits/<id>.json` 写入完整 `OpenSpiritDef`（no/id 唯一、rarity、element、baseStats、skills、spawn.habitat/weight/levelRange、可选 intro/captureLine/faintLine）。**自动**被 `import.meta.glob` 注册，图鉴/刷新/伙伴/战斗都即时出现。
2. 在 `tools/art/` 绘制世界图与战斗至少 idle 图（战斗 `frameSwap` 需要两帧），烘焙后在 `xingya-open/model-manifest.json` 的 `assets` 加贴图条目、`actors` 加该物种的 `world`（kind:wild）与 `battle`、`ui.portrait`。
3. 运行 `pnpm run validate:content`（校验属性/稀有度/技能/模型引用/PNG 等）与 `pnpm exec vitest run`；无需改 `main.ts`、`OpenBattleScene`、图鉴渲染或 `BattleEngine`。
4. 新星灵先过无文字辨识度评审（见 `docs/art-bible-m0.md` 及各评审板）。

### 城镇建筑/商店医疗接口
- 外观：`tools/art/world-open.js` 的 BUILDINGS/绘制函数（美术）；本轮已有 home/shop/clinic。
- 数据：`src/open/worldData.ts` 的 `BUILDINGS[]`（含 door 交互点与 `service`）与 `TOWN_SERVICES`（`available:false` 占位）。接通商店/医院时设 `available:true`，在 `main.ts` 的 `openTownService(id)` 注册实际面板即可；探索交互、HUD 气泡、占位提示已是统一入口。

### 地图与模型微调
- 现有单模型外观微调（重画 fox/deer/兔/鸮/蜗等）：改生成器 + `node scripts/bake-art.mjs`，运行时 0 行；规格/位置/动作改 `xingya-open/model-manifest.json` 对应条目。详见 `docs/model-manifest-guide.md`（其中旧 `xingya-open` 的 manifest 路径以本 README 为准）。
- 开放地图布局与碰撞同源生成于 `tools/art/world-open.js`；运行时区域/建筑/刷新区常量在 `src/open/worldData.ts`，由 `tests/open-world.test.ts` 对照 baked collision 守卫。

## 已知边界与说明（如实）

- **自动关页**：浏览器安全策略通常不允许脚本关闭普通标签页；夜晚休息后的 `window.close()` 是尽力而为，保持页面打开时会显示温馨晚安层、手动关页提示与「重新睁开眼睛」按钮；**下次打开自动进入次日白天**已实测。安装为 PWA 独立窗口或在允许关闭的上下文中会更可能自动退出。
- **保存并退出游戏** 同样是“先保存再尽力关页”：普通标签页无法被脚本关闭时会显示“进度已保存，可以放心关闭页面啦～”及「回到标题」「继续游戏」；它不会改变天数/夜晚状态，也不结算未完成的切磋。若要结束当天进入次日，应使用夜晚在家「回家休息」流程。
- 物种数量当前 10 只（1 初始 + 9 野生），属于“可玩完整首章/系统完整”的规模；扩展接口已就绪，M3 新增 4 只待用户目检。
- 城镇商店/医院**仅外观与占位对白**，未开放购买/治疗；医院在实际数值中不需要（伙伴战后自动满血恢复，无永久伤害）。
- 战斗是可被 4 岁孩子理解的简化回合制：无随机命中/闪避、无异常状态（只有属性增减益/恢复/攻击），对手 AI 为启发式；没有逃跑按钮（可从暂停“暂时离开切磋”，野生保留原地）。第二轮恢复答题：默认星能模式下基础 0 冷却攻击免答、强化技能先答，严格模式全部先答，轻松模式仅胜利后的邀请默契题；三种模式胜利后都有邀请题。第五轮起题目 = 已启用题库随机题（数学/语言/生活/自定义）＋ 按范围与运算实时生成的口算题，题库数学题同样受 `ops`/`mathMax` 过滤；邀请默契题仍温柔（≤5 加减，可来自题库语言/生活题）。战斗数值与平衡由单测与 E2E 验证，但仍需真实孩子试玩调优；家长可通过 `mathMax`/运算开关调整题目范围与类型。
- 窗口/标签页内的白天计时从进入当前游戏/从标题进入探索开始；标题页停留不计时；父设置变更会重开当天倒计时；切后台不暂停白天时钟（回来时可能已入夜，需回家休息）。休息后次日的白天若再刷新页面仍为该白天重新计时（不丢天数/捕获）。
- 图鉴内捕捉后显示基础种族数值 + 当前等级/经验/捕获次数；角色实际战斗数值按等级公式计算；没有个体值/性格/装备。
- 旧线性 M0/M1 的代码与单测作归档保留（`rongrong-meadow`、旧 scenes/battleSession、旧 E2E 脚本）；新应用不再导入它们，旧 E2E 不再作为验收门槛。旧 M0/M1 文档保留历史记录，以本 README 与 `docs/open-world-acceptance.md` 为准。
- 仅 Chromium 桌面 + 移动仿真验证；未在真实 iPhone/Safari/Android 真机实测。BGM 首次离线未缓存的曲目不可播；语音依赖 `speechSynthesis` 中文语音。局域网手机地址随 DHCP 变化。
- 第二轮点击寻路/自动移动用四邻 BFS 路径与扫掠圆形碰撞，不做“走位躲避动态对象”（场上野生星灵不是通行障碍）；手动键盘仍可覆盖自动路线。家长学习表单在窄屏可滚动查看保存/恢复按钮；无横向溢出。
- 第三轮宽横屏紧凑探索（aspect≥约1.9）：上下合计约108px（原约170px@405高），906×405 CSS@DPR2 地图占73.33%；短时欢迎 toast 出现时仍会临时浮在地图上方（数秒后消失），之后地图完整露出；竖屏/普通桌面保持原高度，不影响战斗布局。实测基于 Chromium 视口与 DPR2 模拟，物理真机仍待验证。
- **一键回家**：白天只是即时回家（不推进时间/不睡觉）；夜晚只传送到门前并自动弹“要回家休息了吗？”确认，**仍需点「晚安，去睡觉啦」**才进入 rested/晚安/次日，不强制入睡。点击只更新位置并保存，不改变天数/时段/胜败/捕获名单；野生星灵不因此刷新或清除，靠近野生时只回家不触发战斗；模态/暂停/战斗/晚安/标题/保存处理中不触发，防连点。
- **战斗出题**：题库与随机生成约 50/50 混合；内置题库只有 10 以内加减数学题，所以乘除体验来自实时生成（勾选乘/除后才会出现 ×/÷）；家长停用/删除的题不会抽到；家长新增/导入的数学题若缺 `constraints` 与规范算式，会被保守跳过（仍可正常管理/导出，不影响其他题）。
- 美术中星尾狐/星角鹿自检评审通过（`review-spirits-m2.png`）但尚未经用户目检；若用户认为辨识不足，按规则重建而非小修。

## 版本与归档
- 当前正式：`v0.3.0-open`（开放世界重构 2026-12-25 + 第二轮 6 项修订 + 第三轮手机横屏探索轻量化 + 第四轮「一键回家」+ 第五轮战斗题库混合抽题 + 第六轮刷新多样性 + 第七轮家长权重/风铃雀入野/10 星灵；第七轮最终独立验收 2026-12-26 完成）。
- 历史归档：M0 `0.1.0-m0`、M1 第一批 `0.2.0-m1`（线性三好友 + 口算问答）；历史文档 `docs/M0-acceptance.md`、`docs/M1-increment-1.md`、`decisions-v0.5-m0.md`、`decisions-v0.6-m1.md`、`review-spirits-m1.png` 等保留。旧线性 E2E 脚本 `scripts/e2e.mjs`/`e2e-m1.mjs` 与旧测试仍存在但不驱动当前运行时。
