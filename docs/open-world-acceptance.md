# 开放世界重构验收报告（v0.3.0-open）

- 验收日期：2026-12-25
- 验收角色：lead（PM / QA / 美术）独立复核；实现由 coder（gpt-6.1-sol / max）完成并自测。
- 结论：**8 项用户新要求的主流程全部落地，独立 QA 复跑全部通过；可交付试玩与用户验收。** 需用户特别目检的新星灵为星尾狐 / 星角鹿（`docs/review-spirits-m2.png`）；已知边界见第 5 节。

> **更新（2026-12-25 第二轮/第三轮；2026-12-26 第四轮「一键回家」与第五轮「战斗题库+随机口算混合」最终验收）**：第二轮 6 项修改（随机门禁、学习模式与战斗答题、点击寻路、技能分色、保存退出、角色不被 UI 遮挡）已全部完成；第三轮完成手机横屏探索轻量化（顶栏 50px/底栏 58px、906×405@2x 地图占比由约 58% 提升至 73.33%）；第四轮新增 **「一键回家」**（探索底栏第三按钮，安全传送至家门前 (1136,816)；白天提示到家，夜晚自动弹休息确认，取消可再点，确认走既有晚安流程；不改天数/时段/胜败/捕获；不改美术/数值/存档 schema）；第五轮按用户质疑将战斗题改为 **已启用题库随机题 + 按设置实时生成的口算题混合**，语言/生活/自定义题进入战斗，乘除与范围设置真正生效。**最终状态见文末「第五轮试玩修订验收」；第 1–6 节保留为第一轮记录**，其后的第二/三/四轮章节保留历史。
> **再更新（2026-12-26 第七轮最终验收）**：已按用户要求新增家长「星灵刷新」权重设置、将风铃雀设为野生星灵、星灵总数扩充至 10 只；**最终状态见文末「第七轮试玩修订验收」**。

## 1. 独立 QA 最终证据（lead 亲自复跑）

| 检查 | 命令 / 来源 | 结果 |
|---|---|---|
| TypeScript | `pnpm exec tsc --noEmit` | 0 错误 |
| 单元测试 | `pnpm exec vitest run --reporter=dot` | **12 文件 / 156 项通过，0 失败**（耗时约 1.7s） |
| 生产构建 | `pnpm run build` | 通过；`dist/assets/index-*.js` 约 1.38 MB（gzip 388 KB）、CSS 87 KB；PWA Workbox 预缓存 **75 条 / 约 2272 KiB** |
| 生产预览 | `pnpm run preview:lan`（0.0.0.0:4173） | 本机 `http://127.0.0.1:4173/` 与 LAN `http://192.168.152.4:4173/` 均 HTTP 200 |
| 真实浏览器 E2E | `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-report.json` | **47 / 47 通过，0 失败；pageerrors / console errors / HTTP≥400 / requestfailed 均 0** |
| 离线 PWA | 同上 `--offline` | `status: passed`，SW `controlled: true`，runtime cache `workbox-precache-v2-http://127.0.0.1:4173/` 实测 71 条；**断网 → reload → 标题 → 进入探索成功** |
| 临时服务 | `Get-NetTCPConnection` | 现已仅保留交付用生产预览 `0.0.0.0:4173`（PID 见第 6 节）；coder 自测端口 4178 / 5188 已释放 |

机器可读证据：
- [lead 独立生产复核报告](qa/qa-open-final-report.json)（47 项全通过、offline passed）
- [lead 独立复跑完整日志](qa/qa-open-final-run.log)
- [coder 生产报告](qa/e2e-open-report.json)（47 项）、[coder 开发报告](qa/e2e-open-dev-report.json)（46 项）
- [coder 单元测试报告](qa/unit-open-report.json)（156 项）
- 单元测试 coder 自测 12 文件 156 项全通过，含新增 6 个开放世界测试文件 + save v3（29 项）+ 播放器边界；旧归档单元仍全通过。

## 2. 用户 8 项要求逐条验收

| # | 要求 | 验收证据（自动化 + 目视） | 判定 |
|---|---|---|---|
| 1 | 开放世界、取消线性任务；自由探索捕获；视野更开阔 | E2E：`new v3 save starts at title with starter only`、`town start, wider camera and random reachable wild spawns`、`keyboard supports free horizontal and vertical exploration`、`building collision stops walking; door remains interactable`；无任何任务线/路线引导。地图 1600×960、zoom0.72（等比约 +93% 视野）；桌面截图 `open-desktop-town.png`：一眼可看到三栋镇内建筑+广场+道路+外围；竖屏加高视口 `open-390x844-explore.png`。 | 通过 |
| 2 | 属性/技能/数值/稀有度完善；高稀有难刷新 | `tests/open-content.test.ts`（17 项）验证 6 物种、4 属性克制表、4 稀有度、技能与数值合法；`tests/open-battle.test.ts`（23 项）验证伤害/克制 ×1.5/×2/3、STAB ×1.15、速度顺序、冷却、buff/debuff、治疗上限、胜负与升级；`tests/open-spawn.test.ts`（8 项）10000 次确定性抽样常见≈44%/少见≈48%/稀有≈7%/传说≈1%。图鉴与战斗 HUD 显示属性/稀有度/数值；截图 `open-desktop-battle-command.png`、`open-desktop-codex-unlocked.png`。 | 通过 |
| 3 | 星灵随机生成，非固定位置，出现后交互 | `SpawnManager` 随机区域+随机物种+随机可达格；`open-spawn.test.ts` 验证仅栖息地内、可达、不重叠、远离玩家；E2E `town start...random reachable wild spawns`；战斗/气泡交互（`real skill button...`、`victory captures...`）。无固定位置表。 | 通过 |
| 4 | 回合制、双方血量、完整攻击特效与数值；战败野生星灵原地消失等待重刷 | 引擎 + 战斗场景 + 面板；截图 `open-desktop-battle-command.png`、`open-desktop-fox-battle.png`、`open-desktop-battle-cooldown.png`；E2E `real skill button resolves speed, elemental damage, both HP bars and cooldown`、`chosen follower battles; defeat removes wild opponent without capture and returns to exploration`（实际以 Lv.20 星尾狐对战露露蜗战败，战后果移除野生、battlesLost+1、无捕获）；单测覆盖战败后 `removeWild` 等待重刷计时；截图 `open-desktop-defeat.png`（温和无羞辱文案）。 | 通过 |
| 5 | 完整图鉴：介绍/属性/数值/技能/稀有度；未捕获剪影+问号，捕获后解锁；可扩展 | 截图 `open-desktop-codex-locked.png`（露露蜗为羊皮纸上的黑剪影，名称/属性/稀有度/四项数值/技能全部？？？）、`open-desktop-codex-unlocked.png`（捕获后完整立绘、介绍、数值、4 个技能、等级/经验/捕获数、设伙伴按钮）；E2E `uncaptured codex is silhouette/question marks and modal locks movement`、`captured codex reveals introduction, element, stats, skills and rarity`；`open-content.test.ts` 验证 JSON glob 自动注册、manifest/PNG 引用、扩展校验（新增只加 JSON + manifest）。 | 通过 |
| 6 | 从已捕获中选一只跟随，同时作为战斗出战伙伴 | E2E `victory captures and unlocks roster; selected partner changes live follow sprite`、`chosen follower battles...`；截图 `open-desktop-lulu-follows.png`（换伙伴后露露蜗跟随）；`open-desktop-fox-battle.png` 可见伙伴露露蜗作为我方出战、芽芽不再在场；伙伴/图鉴/战果三处切换入口；伙伴弹窗截图见 QA 流程与手机图鉴；单测验证立即可用。 | 通过 |
| 7 | 城镇+家；家长设白天时长；到夜晚必须回家，夜晚停刷；回家休息后尝试退出，下次变回白天 | 家长中心 `open-desktop-parent-time.png`，实测选项 1/2/3/5/10/15/20/30、默认 5；E2E `parent gate rejects wrong answer, accepts 42 and changes real daytime duration`、`nightfall during modal clears all wilds, blocks refresh for >13s, keeps movement/codex usable`、`reloading an unrested night never grants a fresh day`、`home confirmation persists rested and attempts auto-exit with browser-safe fallback`、`next launch wakes on day +1 with the full parent-set timer and fresh spawns`；截图 `open-desktop-night.png`（夜色/月亮/回家提示/野生清空）、`open-desktop-goodnight.png`（晚安层）、`open-desktop-next-morning.png`（次日完整白天与新随机星灵）。 | 通过（自动关闭为尽力而为，见第 5 节） |
| 8 | 城镇提供商店/医院扩展接口，本轮仅外观不做功能 | 三栋建筑外观在 `open-desktop-town.png`；E2E `shop and clinic exteriors have working coming-soon interactions`；代码 `TOWN_SERVICES` + `BUILDINGS.service` + `openTownService` 占位；无购买/治疗逻辑（符合本轮）。

## 3. 自动化 E2E 47 项清单（lead 独立生产 + 离线）

1. new v3 save starts at title with starter only
2. town start, wider camera and random reachable wild spawns
3. keyboard supports free horizontal and vertical exploration
4. building collision stops walking; door remains interactable
5. desktop exploration targets ≥44px, no overflow
6. uncaptured codex is silhouette/question marks and modal locks movement
7. real skill button resolves speed, elemental damage, both HP bars and cooldown
8. victory captures and unlocks roster; selected partner changes live follow sprite
9. captured codex reveals introduction, element, stats, skills and rarity
10. chosen follower battles; defeat removes wild opponent without capture and returns to exploration
11. shop and clinic exteriors have working coming-soon interactions
12. pause, local music switching, voice/audio toggles and reduced motion save correctly
13. parent gate rejects wrong answer, accepts 42 and changes real daytime duration
14. save/title/reload restores open-map coordinates, captured roster and partner
15. nightfall during modal clears all wilds, blocks refresh for >13s, keeps movement/codex usable
16. reloading an unrested night never grants a fresh day
17. home confirmation persists rested and attempts auto-exit with browser-safe fallback
18. next launch wakes on day +1 with the full parent-set timer and fresh spawns
19. production service worker offline reload → title → playable exploration
20. desktop: zero runtime/network/console errors
21–29. 390×844：标题触控目标、探索相机等比（逻辑480×580 / CSS 390×470.6）、探索关键目标≥44px且无溢出/裁切、真实触屏按住移动与松手停止、战斗技能目标≥44px、冷却布局、战果按钮、触屏完整胜利→捕获→换伙伴、零错误
30–38. 360×740：同上（逻辑480×549）
39–47. 844×390：同上（横屏紧凑，逻辑480×270）

## 4. 视觉 / 人机工效 QA 目检（lead 阅读截图）

- **桌面 1440×810**：开放世界信息层次清晰——左上世界卡（区域/开放世界/副标/白天与倒计时/进度条）+ 伙伴小卡，右上声音/暂停，左下 D-pad，底部中央大按钮+提示，右下「图鉴」「伙伴」。镇景三栋建筑立即可辨（红顶家/蓝绿杂货铺带 SHOP/蓝顶医馆带绿十字），玩家与芽芽位置清楚；全屏 1600×960 地图在 zoom0.72 下可同时看见镇内建筑、通向森林的路与草原，视野明显比旧版开阔。
- **回合制战斗**：顶栏两张卡（野生/我们的伙伴、稀有度、属性徽章、Lv、HP 条与数值、状态 chips），中间舞台对手在左、伙伴在右（面向对手）、萱萱背影在右后；底部面板：回合/提示/属性三角提示、日志、4 个技能大按钮（名称、元素、类型/威力或恢复%、冷却、描述）。`open-desktop-battle-command.png` 清晰无重叠；冷却截图（`open-desktop-battle-cooldown.png` 等）显示冷却中的技能置灰及剩余回合。
- **图鉴**：未捕卡为真实黑色剪影+问号体系（非半透明原图），已捕卡信息完整；桌面 2 列，未捕获卡片滚动可见；模态锁住角色移动（E2E 验证）。
- **夜晚与晚安**：夜色滤镜、月亮星星、回家引导不遮 HUD；晚安层视觉温馨，文字适合家长读给孩子。
- **手机竖屏**：390×844 探索地图显示约 470px 高（不再有旧的约 44% 空白），D-pad 约 45px 按键、CTA 62px 高、图鉴/伙伴≥44px；无横向滚动。360×740 同样完整。战斗竖屏：地图压缩为 16:9 顶部舞台，卡牌紧凑但可读，技能 2×2 大按钮约 100–117px 高；下方有适度留白属于内容不满屏，可接受。
- **手机横屏 844×390**：紧凑布局下两支队伍的卡片、回合/暂停、舞台与技能面板同屏容纳；技能按钮约 68px 高，无溢出、无裁切。
- **发现但可接受的细节（不阻断）**：桌面左上伙伴小卡有意紧贴/略叠世界卡下缘，像一张附属名牌；弹窗打开瞬间 toast 可能覆盖标题部分文字数秒（临时层，不挡操作）；竖屏战斗下半部留白较多但所有关键操作更大更易点。无错字/乱码/资源破图（截图与运行时日志均 0 错误）。
- **新星灵美术**：星尾狐的世界/战斗两帧辨识为狐狸（尖吻、三角耳、四足、火焰蓬尾），星角鹿辨识为鹿（长腿长颈、叶耳、分叉星角、星鞍斑）；两者在真实战斗截图中比例、阴影、站姿与既有伙伴/舞台风格一致，详见评审板 `docs/review-spirits-m2.png`。**仍需用户本人目检拍板。**

## 5. 已知限制 / 用户验收须知（如实）

1. **自动关闭标签页是浏览器安全限制**：普通标签页 `window.close()` 不生效（E2E 实测 `autoClosed:false`）。游戏已做到：晚安状态先落盘 → 尝试关闭 → 晚安覆盖层持续显示 → 1.5 秒后给出明确“请手动关闭标签页”提示和“重新睁开眼睛”按钮；手动关闭/刷新/下次打开都会进入第 N+1 天白天且计时满格。PWA 独立窗口/脚本打开上下文允许时才会自动退出。
2. **商店与医院仅外观占位**：本轮按用户要求不实现店内功能；医院在实际数值中也不需要治疗（伙伴战后自动恢复）。扩展接口已备。
3. **物种数目前 6 只**（初始芽芽 + 露露蜗/铃铃兔/星灯鸮/星尾狐/星角鹿）；扩展校验与自动注册机制已通过测试，但更多星灵内容需后续制作与评审。
4. **局域网手机访问**：`http://192.168.152.4:4173/`（当前 WLAN IPv4，DHCP 可能变；`ipconfig` 确认）。LAN HTTP 下核心玩法可用，但 PWA 离线/安装需 `127.0.0.1` 或 HTTPS；已验证离线为本机生产预览。真机 iOS/Safari/Android 未实测，仅 Chromium 桌面+移动仿真。
5. **音频/语音**：BGM 按需运行时缓存，首次离线未播放的曲目不能离线；中文朗读依赖浏览器 `speechSynthesis` 语音包；语音/音效/音乐开关、静音、减少动效均已 E2E 验证不报错。
6. **白天计时语义**：标题页停留不计时；切后台不暂停计时，回来可能已入夜（需回家休息）；从标题进入探索会重置为完整当日时长；次日由休息后下次启动触发。
7. **非目标功能（第一轮当时状态；答题已于第二轮恢复）**：无任务线、无商店购买、无医院治疗、无个体值/进化/装备、无在线/云存档；旧线性 M0/M1 代码作为归档保留但不再驱动主流程；旧 E2E 脚本归档停用。第一轮当时未接入答题/虚拟方向键/覆盖式面板，均已按第二轮修订更新。
8. **美术待用户确认**：星尾狐/星角鹿为本轮新作，自检通过但最终是否符合孩子“一眼认出生肖”的审美由用户验收；若不合格按规则重建。

## 6. 交付运行状态与复现

- 当前交付生产预览：`0.0.0.0:4173`（`pnpm run preview:lan`，Vite preview 服务 `dist/`）。本机：`http://127.0.0.1:4173/`；LAN：`http://192.168.152.4:4173/`（同一 Wi-Fi；以 `ipconfig` 为准）。
- 复现 QA：
  ```powershell
  cd "D:\DeepSeek Harness WorkSpace\萱萱的妖精世界\game"
  pnpm exec tsc --noEmit
  pnpm exec vitest run --reporter=dot
  pnpm run build
  # 先运行 pnpm run preview:lan（另开进程/后台），再：
  node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-report.json
  ```
  E2E 脚本会创建本机 Chromium/Chrome 无头页面并写入新报告与 `docs/screenshots/open-*.png`；`--offline` 仅在 localhost 生产环境有意义。
- 报告/截图：`docs/qa/qa-open-final-report.json`、`docs/qa/qa-open-final-run.log`、`docs/qa/e2e-open-report.json`、`docs/qa/e2e-open-dev-report.json`、`docs/qa/unit-open-report.json`；`docs/screenshots/open-*.png` 共 33 张（desktop 14 + 3 个移动视口×6 + offline 1 等）。
- 服务器日志：`docs/qa/lan-preview.out.log`、`docs/qa/lan-preview.err.log`。

---

# 第二轮试玩修订验收（2026-12-25 同日，最终交付状态）

用户第二轮反馈 6 项：随机家长门禁乘法、恢复学习模式与战斗答题、取消虚拟方向键改为点击移动、技能类型分色、保存并退出游戏、手机模式角色不被 UI 遮挡。全部由 coder（gpt-6.1-sol / max）实现；lead 负责需求澄清、目检、独立回归与文档。

## 1. 六项逐条验收

| # | 用户反馈 | 实现与独立验收证据 | 判定 |
|---|---|---|---|
| 1 | 家长模式题永远是 6×7，改成随机 10 以内乘法 | 每次打开随机两个 2–9 乘数、动态计算答案、避免连续同题；`BattleQuizGate`/门禁纯函数单测；E2E `random parent gate changes, computes dynamic answers and gently retries` 从可见题面解析并计算答案，无硬编码 42。 | 通过 |
| 2 | 为什么战斗不答题了；之前有“星能模式”等设置 | 家长中心恢复「学习与模式」tab（口算范围 5/10/20/50/100、加减乘除多选、三模式、恢复默认）；独立 `src/open/learning.ts` 的 `BattleQuizGate` 接入新回合制战斗。E2E 已验证：星能模式基础攻击（嫩芽拍拍）免答直接扣血；强化攻击（飞叶小旋）先答；答错 HP/回合/冷却均不变（可重试）；答对只结算一轮；严格模式连基础攻击也先答；轻松模式技能免答但胜利邀请仍需默契题；所有模式邀请题答对后才结算经验/胜场/捕获/图鉴并移除野生。截图 `open-1446x791-quiz.png`、`open-390x844-quiz.png`、`open-v2-invite-quiz.png`。 | 通过 |
| 3 | 取消虚拟方向键，改为鼠标点击后人物自动朝向该点移动 | 活动 DOM/输入/样式无 `.dpad`/`.dp-btn`；真实鼠标点击与触摸地图：四邻 BFS 寻路 + 圆形扫掠碰撞自动行走；长距离到点并停下；新点击立即改道；跨湖安全绕行/点水面落到最近可达陆地；点建筑到门前；模态/暂停/切磋/晚安中点击无效；键盘仍可辅助并取消自动路线。E2E 专项 4–10 及 8 视口触摸映射断言通过；单测 `tests/open-pathfinding.test.ts`。截图 `open-1446x791-explore-v2.png`、`open-844x390-explore-v2.png`、`open-390x844-explore-v2.png`、`open-360x740-explore-v2.png`。 | 通过 |
| 4 | 不同类型技能（攻击、防御、增益、减益等）用不同颜色 | `skillType()` 分为 attack/defense/heal/buff/debuff，战斗按钮、类型徽章、图鉴、伙伴卡一致：攻击=珊瑚红、防御=湖蓝、恢复=翠绿、增益=金黄、减益=紫。真实捕获铃铃兔/星灯鸮及露露蜗后截图验证：`open-v2-buff-colors.png`（攻击红+增益金+恢复绿）、`open-v2-defense-colors.png`（攻击红+防御蓝）、`open-v2-debuff-colors.png`（攻击红+减益紫+恢复绿）；E2E `real captured rabbit/owl skills prove buff and debuff differ from attack; codex and partner share type labels` + 单测分类。 | 通过 |
| 5 | 菜单增加“保存并退出游戏” | 探索与切磋暂停菜单均有精确文案按钮；`src/app/exit.ts` 纯流程保证先 `await save` 成功再尝试关闭，保存失败不关闭/不伪装；fallback 提示“进度已保存，可以放心关闭页面啦～”+ 回到标题/继续游戏；不改变天数/夜晚/rested。E2E `exploration save-and-exit reliably saves first and provides safe resume fallback`、`in-battle exit persists position/partner/settings without false wins, losses or captures; reload restores`；截图 `open-v2-save-exit.png`；单测 `tests/open-exit.test.ts`。 | 通过（自动关页限制同晚安流程） |
| 6 | 手机模式下角色不要被游戏界面遮挡（用户 1446×791 截图） | 战斗改为 **HUD / 等比舞台 / 指令面板三独立区域**：横屏侧栏、竖屏下栏；不再绝对定位叠在舞台底部。8 个视口（1446×791、1440×810、1366×768、844×390、932×430、915×412、390×844、360×740）在探索 + 战斗 command/quiz/cooldown/result 五状态做真实角色 bbox 对 HUD/面板 DOM 矩形无交叠断言，均通过；1446×791 目检露露蜗、芽芽、萱萱靴子完整可见且不再被技能栏遮住。截图 `open-1446x791-battle/quiz/cooldown/result.png`、`open-844x390-*.png`、`open-390x844-*.png`、`open-360x740-*.png` 等。另修复竖屏旧 `56vh` 规则留白，地图 canvas 底与底栏顶相接（390×844 canvas 高 596px）。 | 通过 |

## 2. 最终独立 QA 结果（lead，对冻结源码重新构建并复跑）

| 检查 | 结果 |
|---|---|
| `pnpm exec tsc --noEmit` | 0 错误 |
| `pnpm exec vitest run --reporter=dot` | **15 文件 / 187 项通过 / 36 suites**（第一轮 156 项全部保留 + 第二轮 31 项） |
| `pnpm run build` | 通过；`dist/assets/index-DFmNl2UD.js` 1,395,844 B（gzip 394 KB）、`index-CBPT3xny.css` 98,597 B（gzip 18 KB）；PWA 预缓存 75 条 / 2299.95 KiB |
| 生产预览 `0.0.0.0:4173`（PID 19500，由 lead 重启） | 本机与 LAN 均 HTTP 200；服务文件 hash 与最新构建一致 |
| 独立生产 E2E `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v2-report.json` | **98 / 98 通过，0 失败；errors=0，runtimeErrors=0**（最终 log 尾部 `OPEN V2 E2E ALL PASS passed=98 failed=0 runtime=0`） |
| 离线 PWA | `offline.status=passed`、`controlled=true`；SW 接管→断网→reload→标题→探索→点击移动通过 |
| 截图记录 | 独立报告 `screenshots` 57 张 |

机器可读证据：
- lead 独立最终复核：[`qa-open-final-v2-report.json`](qa/qa-open-final-v2-report.json)、[`qa-open-final-v2-run.log`](qa/qa-open-final-v2-run.log)、单测日志 [`qa-v2-unit-run.log`](qa/qa-v2-unit-run.log)、构建日志 [`qa-v2-build.log`](qa/qa-v2-build.log)
- coder 自测：[`e2e-open-v2-dev.json`](qa/e2e-open-v2-dev.json)（92）、[`e2e-open-v2-prod.json`](qa/e2e-open-v2-prod.json)（93，家长学习表单排版修复前）、[`e2e-open-v2-parent-layout.json`](qa/e2e-open-v2-parent-layout.json)（排版专项 5）、[`unit-open-v2-report.json`](qa/unit-open-v2-report.json)（187）
- 第一轮原始报告仍保留在 `docs/qa/qa-open-final-report.json` 等（47/47）。

## 3. Lead 目检与追加修复

- 目检 `open-1446x791-battle/quiz.png`：三个角色从头到脚完整可见；舞台在左、指令/答题在右侧栏，无相互覆盖；技能功能色明显、可读，星能模式免答/答题提示位于每张技能卡底部。
- 目检 `open-390x844-explore-v2.png`、`open-360x740-explore-v2.png`、`open-844x390-explore-v2.png`：虚拟方向键完全移除，无空列；地图与底部控制栏相接、无 56vh 空白；大按钮、图鉴、伙伴清晰且≥44px。
- 目检 390×844 竖屏战斗/答题：顶部两卡+暂停、舞台、下方 2×2 技能/答题面板与 4 个大选项，角色与 UI 分区；整个答题流程不遮挡角色。
- 目检 `open-v2-save-exit.png`：居中提示面板覆盖于压暗背景之上，文案“进度已保存，可以放心关闭页面啦～”及「回到标题」「继续游戏」清晰；属退出提示，不改晚安安状态。
- **Lead 追加发现并要求修复**：家长中心「学习与模式」最初因 `fieldset.field-row` 沿用 flex，三项模式单选在桌面 1446×791 挤在同一行并贴右边框、在 390×844 换行不整齐。coder 改为块级纵向、每项独立一行、圆点固定宽度、文字换行对齐并增加内边距；lead 复测 DOM 无横向溢出/无裁切，截图更新为 `docs/screenshots/open-v2-parent-learning-1446x791.png` 与 `-390x844.png`，并新增 E2E 5 项父表单专项（包含在最终 98 项内）。
- 残留说明：390×844 下家长学习表单保存/恢复按钮在首屏以下，需要纵向滚动；modal 可滚动且 E2E 验证可达/可用；不算阻断。

## 4. 第二轮后仍有效的边界

- 自动关页/保存退出受浏览器安全限制：普通标签页 `window.close()` 常被拒绝；晚安流程已有「重新睁开眼睛」+下次打开次日；保存退出有「回到标题/继续游戏」提示。两者落盘、恢复均已实测。
- 商店/医院仍为外观+接口占位；物种仍 6 只；新增星灵/建筑扩展接口未变；美术未在第二轮改动，星尾狐/星角鹿目检仍待用户最终确认。
- 题目：默认学习设置=10 以内加减、星能模式；3 种模式在出招免答规则上不同，但**所有模式胜利后都有邀请默契题**（沿用旧 M1 语义并避免“轻松模式无答题”）；答错只温和鼓励与重试。家长可在「学习与模式」调整范围、运算方式与模式。
- 点击寻路不做动态避让（野生星灵不是障碍）；键盘辅助可随时接管并取消自动路线；纯走动途中坐标不逐帧落盘，切磋开始/保存退出/页面隐藏或离开时保存。
- 验证环境为 Chromium 桌面 + 真实触摸模拟（8 视口）；未在物理 iOS/Safari/Android 真机实测；BGM 仍按需缓存，语音依赖系统中文语音。
- 交付用生产预览保持运行：`0.0.0.0:4173`（PID 19500）；LAN `http://192.168.152.4:4173/`（当前 WLAN IPv4；DHCP 可能变化）。coder 测试端口 4189/5190 已清理；4173 未由 coder 触碰。

## 5. 复现最终 QA

```powershell
cd "D:\DeepSeek Harness WorkSpace\萱萱的妖精世界\game"
pnpm exec tsc --noEmit
pnpm exec vitest run --reporter=dot
pnpm run build
# 生产预览（若尚未运行）：pnpm run preview:lan
node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v2-report.json
```

重点截图：`docs/screenshots/open-1446x791-{battle,quiz,cooldown,result,explore-v2}.png`、`open-v2-parent-learning-{1446x791,390x844}.png`、`open-v2-{defense,buff,debuff}-colors.png`、`open-v2-invite-quiz.png`、`open-v2-save-exit.png`、`open-390x844-{explore-v2,battle,quiz}.png`、`open-844x390-{explore-v2,battle,quiz}.png`、`open-v2-offline.png`。

---

# 第三轮试玩修订验收：手机横屏探索界面轻量化（2026-12-25 最终交付状态）

用户第三轮反馈原文：“手机横屏上下黑底太厚，造成视野太窄，重新优化一下，不要给玩家造成压抑的感觉。”附截图 1812×810。由 coder（gpt-6.1-sol / max）仅修改探索布局/首次引导与 E2E；lead 做 PM/QA/目检与文档，未改美术。

## 1. 问题复现与根因

- 用户截图像素 1812×810 与 **906×405 CSS viewport @ DPR2** 的 Playwright 截图完全对应（1812=906×2，810=405×2）。
- 修前 `src/open-layout.css` 探索网格在 `max-width:1050 & landscape` 为 `76px / 1fr / 94px`，在 906×405 上顶底共 170px（42%），地图仅约 235px（58%）；顶栏含大区域卡+世界副标+大号倒计时+三行伙伴卡，底栏含 56px CTA+独立提示行+大 Dock，形成上下两块厚重深色区。

## 2. 修订内容

- 宽横屏（横屏宽高比 ≥ 约 1.9）探索采用专属紧凑布局：**顶栏 50px、底栏 58px**（CSS px），地图 canvas 真正填满中间弹性区，无额外黑边。
- 顶栏轻量深青渐变工具条：区域名 + ☀/🌙 白天/夜晚、第几天、倒计时 + 伙伴头像/名称/属性·稀有度·Lv + 声音/暂停（≥44px）；隐藏/压缩次要信息与嵌套厚框；细金线点缀保留像素风格。
- 底栏深青渐变：主 CTA 46px 高（文字大而清晰）、内联移动提示“点击地图 / 轻触地面，自动走过去”（不再另占一行）、图鉴/伙伴按钮 ≥44px；首次引导 toast 文案更新为“点击地图或轻触地面，萱萱就会自动走过去…”，确保可发现性。
- **不影响**战斗三区域布局、竖屏布局、桌面 1446×791/1440×810/1366×768 布局与数值/存档/美术；点击寻路、答题、邀请题、技能分色、保存退出、夜晚/晚安功能全部回归通过。

## 3. 实测视野占比（lead 独立生产复核 `qa-open-final-v3-report.json`）

| 视口（CSS） | 顶栏 | 底栏 | 地图高度 | 地图占比 | 说明 |
|---|---:|---:|---:|---:|---|
| **906×405 @DPR2**（物理 1812×810，用户截图） | 50 | 58 | 297 | **73.33%** | 修前约 58%；报告中 3 处（探索/诊所交互/夜间回家）读数一致 |
| 844×390 | 50 | 58 | 282 | **72.31%** | |
| 915×412 | 50 | 58 | 304 | **73.79%** | |
| 932×430 | 50 | 58 | 322 | **74.88%** | |
| 1812×810 CSS | 50 | 58 | 702 | **86.67%** | 宽横屏紧凑规则同样生效 |
| 1446×791 | 84 | 112 | 595 | 75.22% | 普通桌面保持第二轮 |
| 1440×810 | 84 | 112 | 614 | 75.80% | 保持 |
| 1366×768 | 84 | 112 | 572 | 74.48% | 保持 |
| 390×844 | 74 | 174 | 596 | 70.62% | 竖屏保持第二轮 |
| 360×740 | 74 | 174 | 492 | 66.49% | 竖屏保持第二轮 |

## 4. 最终验证结果

| 检查 | 结果 |
|---|---|
| `pnpm exec tsc --noEmit` | 0 错误 |
| `pnpm exec vitest run --reporter=dot` | **15 文件 / 187 项通过**（lead 独立日志 `qa-v3-unit-run.log`） |
| `pnpm run build` | 通过；`dist/assets/index-Rv-Kc9B7.js` 1,395,889 B、`index-DBE6j_01.css` 102,211 B；PWA 预缓存 75 条 / 2303.52 KiB |
| 生产预览 `0.0.0.0:4173`（PID 28088，lead 重建重启） | 本机与 LAN `http://192.168.152.4:4173/` HTTP 200；服务 JS hash 与最新构建一致 |
| lead 独立生产 E2E `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v3-report.json` | **145 / 145 通过，0 失败；errors=0，runtimeErrors=0；offline.status=passed、controlled=true；72 张截图** |
| coder 自测 | 开发 143 项、生产 145 项全过；187 单测、build 通过；runtime/console/HTTP/request=0；测试端口 4189/5190 已清理 |
| 新增覆盖 | 906×405@DPR2 物理截图尺寸恰为 1812×810；10 个视口探索工具栏/地图几何、探索角色无遮挡、真实触摸点击移动到点、夜间回家与交互；原 8 视口战斗四阶段无遮挡全部保留 |

证据：
- lead 独立最终：[`qa-open-final-v3-report.json`](qa/qa-open-final-v3-report.json)、[`qa-open-final-v3-run.log`](qa/qa-open-final-v3-run.log)、[`qa-v3-unit-run.log`](qa/qa-v3-unit-run.log)、[`qa-v3-build.log`](qa/qa-v3-build.log)
- coder 自测：[`e2e-v3-prod.json`](qa/e2e-v3-prod.json) / [`.log`](qa/e2e-v3-prod.log)（145，含离线）、[`e2e-v3-dev.json`](qa/e2e-v3-dev.json) / [`.log`](qa/e2e-v3-dev.log)（143）、[`unit-v3-report.json`](qa/unit-v3-report.json)（187）
- 第二轮/第一轮报告仍保留为历史（`qa-open-final-v2-report.json` 98/98、`qa-open-final-report.json` 47/47）。

## 5. 目检与边界

- lead 目检 `open-906x405-dpr2-explore-v3.png`（1812×810）：顶栏 50px、底栏 58px 的轻薄深青工具条代替原来的厚重深色块；区域/昼夜/第几天/倒计时/伙伴等级完整，声音/暂停 44px；主 CTA 黄金像素按钮更矮但文字大，提示内联；地图成为主体、无异常黑边或角色遮挡。844×390、932×430、1812×810 CSS 小样同样清爽，无横向溢出。
- 首次进入的欢迎 toast 仍会在地图上方临时显示数秒（文案带点击移动说明）；消失后地图完整露出。这是短暂引导层，不是常驻黑底遮挡。
- 360×740 竖屏地图占比 66.49% 低于 70%，为第二轮竖屏原布局且用户本轮只反馈横屏；若用户也希望竖屏进一步压缩，可后续排期。物理真机 iOS/Android 未实测（Chromium 视口 + DPR2 仿真与真实触摸模拟）；BGM 离线按需缓存限制同前；美术未变，星尾狐/星角鹿目检仍待用户确认。
- 交付预览保持运行：`0.0.0.0:4173`（PID 28088）；LAN `http://192.168.152.4:4173/`（当前 WLAN IPv4，DHCP 可能变）。临时测试端口 4189/5190 已释放。

---

# 第四轮试玩修订验收：一键回家（2026-12-26 最终交付状态）

用户需求：“加一个‘一键回家’的功能”。完整规格与实现过程记录见 [`feature-one-click-home-spec.md`](feature-one-click-home-spec.md)。2026-12-25 用户要求安全暂停（[`PAUSE-STATE.md`](PAUSE-STATE.md)），2026-12-26 17:34 用户下达“继续”，lead 恢复后完成最终独立验证与文档。

## 1. 实现摘要

- **按钮**：探索底栏 `.dock-buttons` 第三个按钮（顺序 图鉴 → 伙伴 → **⌂ 一键回家**），`#btnGoHome`，`title="一键回家"`；像素 UI 风格；竖屏与横屏均排列整齐。
  - 实测触控尺寸：906×405@DPR2 / 844×390 约 **121.92×44px**；390×844 约 **114.67×44px**；360×740 约 **104.67×44px**；10 视口无裁切/无横向溢出、角色无遮挡。
  - 第三轮布局不回退：906×405@DPR2 仍为 **顶 50px / 底 58px / 地图 297px = 73.33%**；844×390 = 72.31%；932×430 = 74.88%；915×412 = 73.79%；1812×810 CSS = 86.67%；桌面/竖屏保持原值；战斗四阶段布局与零遮挡全部保留。
- **安全落点**：`src/open/collision.ts` 纯函数 `findHomeArrivalPoint(collision)` 在真实 baked collision 上寻找家门前最近安全点——实测到达 **`(1136, 816)`**，距 home door `(1140, 816)` 仅 **4px**；`isReachablePoint=true`、半径 7 圆形不阻塞、不在建筑 footprint 内。
- **传送与清理**：`OpenWorldScene.goHome()` 取消自动寻路/路径/目的地/落点标记、清方向与步进残留、停止行走动画切朝下待机、同步 hero/伙伴/相机，调用 `computeNear()` + `emitState(true)`。E2E 等待 550ms 后角色仍在门前未漂移；重载后坐标一致。
- **白天**：只提示「到家啦～这是我们的家。」；不弹休息确认、不改时段；重复点击幂等。
- **夜晚**：到家后自动调用既有 `openRestConfirm()` 显示“要回家休息了吗？”；取消“再待一会儿”关闭后仍在门前、夜晚 CTA 为「回家休息」，再次点「一键回家」可再次弹确认；确认「晚安，去睡觉啦」走既有 `rested` → 晚安层 → 次日白天完整计时流程。未直接强制入睡。
- **保存与不变式**：只更新 `progress.player.x/y` 并静默保存；不改 day/dayMinutes/phase/rested/totals/roster/partner；不触发战斗/捕获/不刷新或清除野生星灵；模态、暂停、战斗、晚安层、标题、保存处理中不触发，防连点。未改美术、数值、存档 schema；home 状态提示文案已缩短为「按空格 / E 或点大按钮」，10 视口单行不裁切（125.5px）。

## 2. 最终独立 QA 结果（lead，2026-12-26 重新构建并复跑最终源码）

| 检查 | 结果 |
|---|---|
| `pnpm exec tsc --noEmit` | 0 错误 |
| `pnpm exec vitest run --reporter=dot` | **15 文件 / 189 项通过**（原 187 + 2 项 `findHomeArrivalPoint` 真实碰撞/可达/不阻塞/距门≤46/不在建筑内单测）；日志 `qa-v4-unit-final-run.log` |
| `pnpm run build` | 通过；`dist/assets/index-k9mAHpKg.js` 1,397,352 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2305.31 KiB；日志 `qa-v4-build-final.log` |
| 生产预览 `0.0.0.0:4173`（PID **21840**，lead 重启） | 本机 HTTP 200；HTML 引用 `index-k9mAHpKg.js` 且含 `btnGoHome`；LAN 当前 WLAN IP `192.168.3.165` HTTP 200（此前曾为 192.168.152.4，DHCP 会变，以 `ipconfig` 为准） |
| lead 独立生产 E2E `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v4-report.json` | **182 / 182 通过，0 失败；errors=0、runtimeErrors=0；offline.status=passed、controlled=true；79 张截图**（本次输出 `OPEN V3 E2E ALL PASS passed=182 failed=0 runtime=0`，套件内部名沿用旧称） |
| 最终覆盖（相对上轮） | 保留 V3 原 145 项；新增 home v4 白天/夜晚/取消/再次确认/重载/存档与 0 错误专项；新增 10 视口 home hint 单行/布局检查；最终 182 项包含 home 文案微调后的全部断言 |
| coder 自测证据 | `e2e-v4-prod.json` 150/150（home 文案微调前，含 offline）；微调后 `e2e-v4-home-polish-prod.json` 7/7、`e2e-v4-home-hint-prod.json` 30/30；`tsc`、189 单测、build 通过；临时端口已清理 |

证据：
- Lead 最终独立：[`qa-open-final-v4-report.json`](qa/qa-open-final-v4-report.json)、[`qa-open-final-v4-run.log`](qa/qa-open-final-v4-run.log)、[`qa-v4-unit-final-run.log`](qa/qa-v4-unit-final-run.log)、[`qa-v4-build-final.log`](qa/qa-v4-build-final.log)
- Coder：[`e2e-v4-prod.json`](qa/e2e-v4-prod.json)（150）、[`e2e-v4-home-polish-prod.json`](qa/e2e-v4-home-polish-prod.json)（7）、[`e2e-v4-home-hint-prod.json`](qa/e2e-v4-home-hint-prod.json)（30）
- 规格/暂停记录：[`feature-one-click-home-spec.md`](feature-one-click-home-spec.md)、[`PAUSE-STATE.md`](PAUSE-STATE.md)

## 3. 目检（lead）

- `open-906x405-dpr2-home-v4.png`（1812×810）：萱萱与芽芽站在家门前、提示“到家啦～这是我们的家。”；底栏三按钮「图鉴 / 伙伴 / ⌂ 一键回家」完整清晰，home 提示「按空格 / E 或点大按钮」单行无孤字；主 CTA 为「看看我们的家」；地图仍占 73.33%。画面左侧仍能看到一只野生露露蜗，证明点击回家未触发战斗/未清除野生。
- `open-844x390-home-v4.png`：同布局在 844 宽下三按钮与单行提示不溢出、不裁切。
- `open-390x844-home-v4.png`：竖屏底部三按钮等宽排列，「一键回家」≥44px；家门前与 toast 正常。
- `open-906x405-dpr2-home-night-confirm-v4.png`：夜晚到家自动出现“要回家休息了吗？”确认，含「晚安，去睡觉啦」「再待一会儿」；未直接入睡。
- `open-906x405-dpr2-home-night-after-cancel-v4.png`：取消后仍在门前，夜晚主 CTA 为「回家休息」，三按钮仍完整，夜间 overlay 正常。
- 完整截图见最终报告 `screenshots`（79 项）；前四轮截图保留。

## 4. 已知边界（与交付说明）

- 一键回家 ≠ 直接睡觉：白天只是即时回家、不推进时段；夜晚仅到门前并自动弹休息确认，仍需点「晚安，去睡觉啦」才进入 rested/晚安/次日；想取消可点「再待一会儿」。
- 回家只保存位置并取消当前寻路/移动；不改变天数/时段/胜败/捕获/伙伴/阵容；不触发战斗、不影响野生星灵。模态/战斗/晚安/标题/保存处理中不响应；防连点。
- 自动关页与保存退出仍受浏览器安全限制（前几轮机制不变）；已验证环境为 Chromium 桌面 + 10 视口 + 906×405@DPR2 + 真实触摸模拟，未在物理 iPhone/Android 真机实测。
- 4173 预览会持续运行；若机器重启/休眠后进程消失，重新执行 `cd game && pnpm run preview:lan` 即可。LAN 当前 IPv4 192.168.3.165，DHCP 可能变化；LAN HTTP 不启用 PWA 离线/安装（本机 127.0.0.1 已验证离线）。
- 美术仍为全本地代码像素生成，未改；星尾狐/星角鹿目检仍待用户最终确认；商店/医院仍仅外观占位；物种仍 6 只；扩展接口保留。
- 最终 QA 套件内部名 `xingya-open-v3` 为历史沿用，报告内容与文件名为 V4 最终验收。

## 5. 复现最终 QA / 运行状态

```powershell
cd "D:\DeepSeek Harness WorkSpace\萱萱的妖精世界\game"
pnpm exec tsc --noEmit
pnpm exec vitest run --reporter=dot
pnpm run build
# 若 4173 未运行：
pnpm run preview:lan
# 另一终端执行（lead 最终独立报告）：
node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v4-report.json
```

- 当前交付预览：`0.0.0.0:4173`（PID 21840）；电脑 `http://127.0.0.1:4173/`；同一 Wi-Fi 手机 **`http://192.168.3.165:4173/`**（当前 WLAN IPv4，DHCP 可能变化）。临时测试端口 4189/5190 已释放。
- 最终文件：`dist/index.html`、`dist/assets/index-k9mAHpKg.js`、`dist/assets/index-DvFm0gKL.css`、`dist/sw.js`（build 于 2026-12-26 17:34）。

---

# 第五轮试玩修订验收：战斗题库 + 随机口算混合（2026-12-26 最终交付状态）

用户质疑：“为什么算术题是基于题库而不是随机生成，题库里没有乘除法题目，那设置里的乘除法选项岂不是毫无意义。另外，战斗过程中基本没有出现算术题之外的题型，你确定题目是随机出现的吗”。用户明确选择方案：**战斗接入题库 + 随机口算混合**。原 coder（gpt-6.1-sol）通道连续 `PI_AI_ERROR` 无法写入，经用户授权由 lead 临时接手编码并独立 QA 复跑。

## 1. 事实核对与修复内容

- **改造前事实**：战斗题确实由 `BattleQuizGate` 调 `generateArithmeticQuestion(settings, ...)` 实时随机生成（种子含 `Date.now()+Math.random()`），并未读题库；`operatorPool()` 按 `settings.ops` 过滤，勾选乘除后本就会出 ×/÷，但默认只开加减。
- **真实缺陷**：① 战斗只有算术题，内置题库 [builtin.json](<../src/content/packs/rongrong-meadow/questions/builtin.json>) 的 20 道数学、2 道语言、2 道生活与家长自定义/导入题完全没进战斗；② 邀请默契题固定 5 以内加减；③ 家长中心「题库（预留）」标签误导。
- **修复**：
  - `src/open/learning.ts` 新增纯函数 `pickBattleQuestion(settings, parent, repo, seed, opts)`，约 50/50 从**已启用题库**与**实时随机生成**抽题；题库数学按 `constraints`（operation/operators/maxNumber/result/operands）或题面解析，仅允许开启的运算且数字 ≤ `settings.mathMax` 入池；语言/生活/家长自定义非算术题启用即参与；避免最近 8 题重复；结果带 `meta.quizSource/category/operator`。
  - `BattleQuizGate` 可选构造 `(repo, getParent, rng)`，默认无参兼容旧测试；`main.ts` 传入 `(this.repo, () => this.save.parent)`，暴露 QA 钩子 `debug.setQuizRngSeed` / `debug.quizHistory` 与 `getState().battle.quiz`（含答案索引，仅测试用，无作弊 UI）。
  - 邀请默契题仍温柔（≤5、加减），可来自题库语言/生活题与温柔数学题；答错不扣血/不消耗回合/可重试、答对后执行原动作、邀请门禁与 `BattleEngine` 均不变。
  - 家长中心 tab 改为「题库管理」，「学习与模式」与题库页明确写出战斗题目来源及乘除/范围设置的作用。

## 2. 最终独立 QA 结果（lead，2026-12-26）

| 检查 | 结果 |
|---|---|
| `pnpm exec tsc --noEmit` | 0 错误 |
| `pnpm exec vitest run --reporter=dot` | **15 文件 / 193 项全部通过**（+4 项混合抽题单测：`qa-v5-unit-run.log`） |
| `pnpm run build` | 通过；`dist/assets/index-X6ufwUF2.js` 1,400,646 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2308.53 KiB（`qa-v5-build.log`） |
| 生产预览 `0.0.0.0:4173`（PID 24036） | 本机与 LAN `http://192.168.3.165:4173/` HTTP 200；服务最新构建 |
| lead 独立全套 E2E `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v5-report.json` | **186 / 186 通过，0 失败；errors=0、runtimeErrors=0；offline.status=passed、controlled=true；81 张截图** |
| V5 专项 `quiz-mix-v5` | 40 题 bank 22 / generated 18，涵盖 life/math/language；开启乘除且 mathMax=20 后 21 题中 5 道 ×/÷；停用 `lang.builtin.01` 后不再出现；答题期间取消不消耗回合 |

证据：[`qa-open-final-v5-report.json`](qa/qa-open-final-v5-report.json)、[`qa-open-final-v5-run.log`](qa/qa-open-final-v5-run.log)、[`qa-v5-unit-run.log`](qa/qa-v5-unit-run.log)、[`qa-v5-build.log`](qa/qa-v5-build.log)。目检截图：[`open-v5-quiz-bank.png`](../screenshots/open-v5-quiz-bank.png)（生活题「看到红灯亮了，我们应该怎么做？」3 选项）、[`open-v5-quiz-mul.png`](../screenshots/open-v5-quiz-mul.png)（`10 × 2 = ?` 4 选项），三个战斗角色完整无遮挡、按钮清晰无裁切。

## 3. 边界与说明

- 内置题库数学题只有 10 以内加减；乘除来自实时生成（勾选后才出现），家长自定义/导入的数学题也可按设置参与。
- 家长新增/导入的数学题若缺少 `constraints` 且题面不是规范 `a op b = ?`，会被保守跳过，以免越过 `ops`/`mathMax` 限制；非数学题不受此限。
- 邀请题按旧温柔约定保持 ≤5 加减（可来自题库语言/生活题），不随乘除开关变成乘除；技能题严格按设置混合。
- 本轮未改美术、数值、存档 schema、战斗布局、一键回家与第三轮横屏布局；186 项 E2E 包含全部前四轮回归与离线验证。新一轮最终报告覆盖 V4 报告作为交付基线，V4 证据保留归档。

---

# 第六轮调整验收：刷新多样性（2026-12-26 最终交付状态）

用户反馈：“原来的题库怎么不见了？打了几轮几乎只看到蜗牛和兔子，为什么？”

## 1. 核对结论
- **题库没有丢**：家长中心第 3 个 tab 现名「题库管理」，24 道题全在（20 数学 + 2 语言 + 2 生活，家长自定义/导入保留）；第五轮起约 50% 的战斗题直接来自该题库。本次在 4173 实际打开 DOM 核对：`.q-item` 24 条、tabs `["白天时间","学习与模式","题库管理","存档与备份"]`、`parent` 状态无丢失。
- **蜗牛兔子过多的原因**：旧权重（区域 meadow .60 / lakeside .12 / forest .28；物种 lulu 44 / rabbit 24 / owl 17 / fox 5.2 / deer 1.1）下全局概率 `lulu 50.8% + rabbit 35.4% = 86.2%`；同时镇子南/西为绒绒原野（只有这两种），星露林在北边，短时游玩不易进入。4 只同时在场时约 55% 概率全是蜗牛/兔子，12 只累计约 63% 概率见不到狐或鹿。

## 2. 调整内容（用户选择“适度提高多样性”）
- `src/open/worldData.ts`：区域权重 `meadow 0.52 / lakeside 0.10 / forest 0.38`。
- 5 个物种 JSON 权重：`lulu 36`、`lingling-rabbit 14`、`starlamp-owl 16`、`starfox 8`、`stardeer 1.3`。
- `src/open/spawnManager.ts` `startDay()`：每天初始 3 只保底至少 1 只来自星露林物种（仍按物种权重抽，不直接指定稀有物种），避免短时游玩只见到蜗牛/兔子。
- 10000 次确定性抽样结果：露露蜗 **48.2%**、铃铃兔 **27.9%**、星灯鸮 **15.2%**、星尾狐 **7.6%**、星角鹿 **1.2%**；按稀有度 **常见 48.2% > 少见 43.0% > 稀有 7.6% > 传说 1.2%**，仍严格满足高稀有低刷新与物种顺序。蜗牛+兔子由 86.2% 降至 **76.0%**（4 只全为这两种的概率从 55% 降至 33%）；森林中鸮/狐/鹿合计约 64%。

## 3. 最终独立验收（lead）
- `tsc --noEmit` 0 错误；`vitest` **15 文件 / 193 项全部通过**；`pnpm run build` 通过（`dist/assets/index-BXBJcMRc.js` 1,400,928 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2308.80 KiB）。
- 4173 生产预览（PID 22708）独立全套 E2E：**186/186 通过**，0 失败、runtime/console/HTTP/request 错误 0、**offline passed/controlled=true**；证据 [`qa-open-final-v6-report.json`](qa/qa-open-final-v6-report.json)、[`qa-open-final-v6-run.log`](qa/qa-open-final-v6-run.log)、[`qa-v6-build.log`](qa/qa-v6-build.log)。
- 未改美术、数值、存档 schema、战斗/答题/题库、布局与一键回家；V5 及更早报告保留为历史。

---

# 第七轮试玩修订验收：家长刷新权重 + 风铃雀入野 + 10 星灵（2026-12-26 最终交付状态）

用户要求：1）在家长设置中增加一个修改星灵出现权重的功能；2）把风铃雀设置成野外星灵；3）星灵的数量增加到 10 个。

## 1. 实现内容

1. **家长「星灵刷新」**（家长中心第 4 个 tab `data-tab="spawn"`）：
   - 9 个野生星灵权重输入框 `#pcSw-<speciesId>`（0–100，step 0.5）＋3 个区域权重输入框 `#pcSwZone-<zoneId>`（0–1，step 0.01），每行实时显示按当前权重估算的全局出现概率 `[data-prob]`。
   - `#pcSaveSpawn` 保存至 `save.parent.spawnWeights = { species, zones }`（仅存与默认不同的覆盖项；`normalizeSave` 清洗键/范围，旧档与结构不变），`#pcResetSpawn` 恢复默认；保存经 `saveNow({spawnWeightsChanged:true})` 热更新 `OpenWorldScene.setSpawnWeights` → `SpawnManager.setSpawnWeights`，立即影响下一次刷新，不改变已出现星灵、时钟、题库与进度。
   - 安全边界：某区域或物种权重全为 0 时 `pickZone/pickSpecies` 自动回退默认权重，永不出现“无星灵/抛错”。
   - QA 钩子：`window.__XX__.getState().spawnWeights`、`debug.pickZone()`、`debug.pickSpecies(zoneId)`。
2. **风铃雀入野**：`src/content/packs/xingya-open/spirits/windbell-sparrow.json`（no=10，少见/星，原野+森林，权重 9，Lv.1–2，4 技能），复用已烘焙的代码像素 `sparrow-v2-frame-0/1/2.png`；旧 M1 归档包不变。
3. **新增 3 只星灵 + 代码美术**（`tools/art/spirits-m3.js` → `bake.html` → `bake-art.mjs` → `public/assets/pixel/extra/*.png`，**无 AI 图片**）：
   | no | id | 名称 | 稀有度/属性 | 栖息地 | 默认权重 | 等级 |
   |---|---|---|---|---|---:|---|
   | 7 | yunmian | 绵云咩 | 常见/露 | 原野、湖畔 | 22 | 1–2 |
   | 8 | xingpao | 星泡鱼 | 少见/露 | 湖畔、森林 | 7 | 2–3 |
   | 9 | liliwei | 栗栗猬 | 稀有/叶 | 森林 | 3.5 | 3–4 |
   | 10 | windbell-sparrow | 风铃雀 | 少见/星 | 原野、森林 | 9 | 1–2 |
   - 每种新物种均含世界图 54×44、战斗 idle/bob 两帧 86×70（共 9 张新 PNG），manifest 补齐 assets/actors；评审板 [`review-spirits-m3.png`](../review-spirits-m3.png) 自检辨识度通过（绵羊云朵毛团+卷角、圆润鱼身+发光触角+扇尾、放射状尖刺+尖鼻），**待用户最终目检**。
4. **默认权重重平衡（10 物种）**：lulu 34 / yunmian 22 / rabbit 11 / sparrow 9 / owl 11 / xingpao 7 / fox 5.5 / liliwei 3.5 / stardeer 1.2；区域 `.52/.10/.38`。10000 次确定性抽样：lulu 28.9%、yunmian 19.1%、rabbit 16.6%、sparrow 12.4%、owl 8.7%、xingpao 6.4%、fox 4.1%、liliwei 2.8%、stardeer 0.95%；稀有度合计 **常见 48.0% > 少见 44.1% > 稀有 6.9% > 传说 0.95%**，物种顺序严格递减，仍满足高稀有低刷新。

## 2. 最终独立验收（lead）

| 检查 | 结果 |
|---|---|
| `pnpm exec tsc --noEmit` | 0 错误 |
| `pnpm exec vitest run --reporter=dot` | **15 文件 / 203 项全部通过**（+10：4 新物种数据驱动用例、权重覆盖单测、存档清洗单测等） |
| `pnpm run build` | 通过；`dist/assets/index-Aj2T8u4T.js` 1,416,880 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 **84 条 / 2348.70 KiB** |
| 生产预览 `0.0.0.0:4173`（PID 11136） | 本机与 LAN HTTP 200；服务最新构建 |
| 全套 E2E `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v7-report.json` | **189 / 189 通过**，0 失败，errors=0、runtimeErrors=0，**offline passed/controlled=true**，**82 张截图** |
| `spawn-weights-v7` 专项 | 家长中心 5 个 tab、9 个物种权重 + 3 个区域权重 + 9 个概率显示；设全物种 0/仅 stardeer 100 且仅 forest 1 后 30 次 `debug.pickZone/pickSpecies` 全为 forest/stardeer；恢复默认后多样性回归；`getCatalog()` 长度 10 且含 windbell-sparrow |

证据：[`qa-open-final-v7-report.json`](qa/qa-open-final-v7-report.json)、[`qa-open-final-v7-run.log`](qa/qa-open-final-v7-run.log)、[`qa-v7-build.log`](qa/qa-v7-build.log)、[`e2e-v7-spawn-smoke.json`](qa/e2e-v7-spawn-smoke.json)；截图 [`open-v7-spawn-weights.png`](../screenshots/open-v7-spawn-weights.png)（家长「星灵刷新」页，无横向溢出；列表与弹窗均可滚动）。

## 3. 边界与分工

- 家长权重仅影响下一次刷新；全 0 自动回退默认；不修改存档 schema（`spawnWeights` 为可选覆盖层），不影响题库、战斗、昼夜、一键回家与 10 视口布局；旧档与旧报告保留。
- 分工：子代理 `art-species` 完成 4 物种 JSON、代码像素 `spirits-m3.js`、烘焙 PNG 与 manifest；lead 完成权重系统/UI/接线/测试/E2E/目检与文档。M3 新物种待用户最终目检，若辨识不足按规则重建。
