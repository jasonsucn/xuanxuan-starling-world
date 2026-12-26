# 安全暂停 / 接续状态（PAUSE-STATE）——已恢复并完成

> **恢复记录（2026-12-26 17:34，用户下达“继续”）**：已按本文件接续清单完成最终收尾，无需再暂停/重做。lead 重新执行 tsc（0 错误）、vitest（**189/189**）、build，并重启生产预览 `0.0.0.0:4173`（PID **21840**）；在最终构建（`index-k9mAHpKg.js`，含 home hint 缩短）上独立运行全套 E2E **182/182 通过、0 失败、0 runtime/HTTP/console 错误、offline passed、79 张截图**，目检 5 张 home v4 图（提示单行），更新了 game README、open-world-acceptance（第四轮验收）、open-world-redesign（§14）、decisions（D18）、根 README 与本规格。LAN 当前 WLAN IPv4 已变回 **192.168.3.165**（`http://192.168.3.165:4173/` HTTP 200；以 `ipconfig` 为准）。最终证据：`docs/qa/qa-open-final-v4-report.json`、`qa-open-final-v4-run.log`、`qa-v4-unit-final-run.log`、`qa-v4-build-final.log`。以下为暂停时点原始记录，保留作过程档案。

- 暂停时间：2026-12-25 12:02（Asia/Shanghai）
- 触发：用户要求“安全暂停项目，等我下达‘继续’指令后再进行开发。注意维护项目的可接续性，不能因为本次暂停影响整个项目的完成质量。”
- 状态：**已安全暂停，等待用户说“继续”再开发/测试。** 所有 coder 已停止并结束本轮；未回滚任何已落地改动；无后台测试任务。

## 1. 当前可运行交付

- 生产预览：`0.0.0.0:4173`（PID **25864**，lead 于 11:55 重启；Vite preview 读取 `dist/`，12:02 检查 HTTP 200，4173 HTML 已引用最新构建且包含 `btnGoHome`）。
- 本机：**http://127.0.0.1:4173/**
- 同一 Wi-Fi 手机：**http://192.168.152.4:4173/**（当前 WLAN IPv4，DHCP 可能变化，以 `ipconfig` 为准；LAN HTTP 可玩但不启用 PWA 离线/安装）。
- 重启命令：`cd "D:\DeepSeek Harness WorkSpace\萱萱的妖精世界\game"; pnpm run preview:lan`
- 临时测试端口 4189/5190 已释放（12:02 复核仅 4173 监听）。

## 2. 最新源码 / 构建（暂停时点）

最新改动为「一键回家」功能 + home 状态提示文案缩短。最新构建时间 **12:01:27**：

- `dist/index.html`（9977 B，含 `#btnGoHome`）
- `dist/assets/index-k9mAHpKg.js`（1,397,352 B）
- `dist/assets/index-DvFm0gKL.css`（102,399 B）
- `dist/sw.js` / `dist/manifest.webmanifest` 已由 build 生成；PWA 预缓存 75 条。

关键源码（最新 mtime）：

| 文件 | mtime | 说明 |
|---|---|---|
| `src/main.ts` | 12:00:40 | 仅 home 状态 hint 改为「按空格 / E 或点大按钮」；其余未动 |
| `scripts/e2e-open.mjs` | 12:01:05 | 新增 10 视口 home hint 单行/文本边界断言；已有 150 项保留 |
| `src/open/collision.ts` | 11:47:10 | `findHomeArrivalPoint()` 纯函数，安全落点 (1136,816) |
| `src/open/scenes/OpenWorldScene.ts` | 11:47:11 | `goHome()`：清寻路/标记/动画、传送、伙伴/镜头同步、emitState |
| `index.html` | 11:47:11 | `.dock-buttons` 增 `#btnGoHome`（「⌂ 一键回家」） |
| `src/open-layout.css` | 11:47:22 | 紧凑横屏三按钮适配；50/58 高度与地图占比不变 |
| `tests/open-pathfinding.test.ts` | 11:47:35 | +2 项 home 落点单测（总 189） |

未改动：美术生成器/PNG、数值、存档 schema、战斗布局；README/验收/设计/决策/根 README 尚未写入「一键回家」section（待恢复后由 lead 更新）。

## 3. 功能现状（一键回家）

- 探索底栏第三按钮（DOM 顺序为 图鉴 → 伙伴 → 一键回家），文案「一键回家」，图标 `⌂`，`title="一键回家"`；≈122×44px（横屏）/104–115×44px（竖屏），10 视口不裁切不溢出。
- 点击落点 **(1136,816)**，距 home door (1140,816) 4px，可达、不阻塞、不穿建筑。
- 白天：即时到家、清空旧路线/标记/残余移动、停止行走朝下 idle、伙伴/镜头同步、toast「到家啦～这是我们的家。」；不弹确认。
- 夜晚：到家后自动调用现有 `openRestConfirm()`；取消后留在门前、夜晚 CTA「回家休息」，可再点一键回家；确认走既有 `rested`/晚安/次日流程。
- 保存坐标并落盘；重载仍在门前；不改变 day/dayMinutes/phase/totals/roster；不触发战斗/捕获；模态/战斗/晚安/保存处理中不响应/防连点。
- 成功自动测试：见下节。

## 4. 已验证证据（暂停前）

| 检查 | 结果 | 证据 |
|---|---|---|
| V3 基线（三轮） | 187 单测、145 生产 E2E 全过、offline passed | `qa-open-final-v3-report.json` / `qa-v3-unit-run.log` |
| V4 全量功能（home 文案微调前） | coder 生产 150/150、开发版本正常；offline passed、77 截图 | `docs/qa/e2e-v4-prod.json`/`.log` |
| V4 全量独立复核（home 文案微调前） | **lead 在 4173 上独立跑 150/150，errors=0、runtimeErrors=0、offline passed** | `docs/qa/qa-open-final-v4-report.json` / `qa-open-final-v4-run.log`（12:00:00） |
| V4 单测 | **189/189**（15 文件） | coder 报告 + lead `qa-v4-unit-run.log`（11:55，文案微调前；微调后 coder 再跑 189 通过） |
| 文案微调后构建 | tsc、189 单测、production build 通过 | coder-home3 最后回报；dist 12:01:27 已含最新 |
| 文案微调后专项（coder） | 回家日夜流程 **7/7**；10 视口 home hint 单行及布局 **30/30**；提示单行宽 125.5px，906 仍 50/58、73.33% | `docs/qa/e2e-v4-home-polish-prod.json`、`docs/qa/e2e-v4-home-hint-prod.json`、对应 `.log` |
| 关键截图（已更新为微调后） | 906 DPR2 白天/夜间确认/取消后、844 横屏、390 竖屏 | `docs/screenshots/open-906x405-dpr2-home-v4.png`、`...home-night-confirm-v4.png`、`...home-night-after-cancel-v4.png`、`open-844x390-home-v4.png`、`open-390x844-home-v4.png` |

**注意（未闭环项）**：用户暂停发生在 hint 文案微调与专项测试通过之后。**lead 尚未在文案微调后的最终源码/构建上独立重跑最终全量 E2E**（上次独立全量 150/150 是微调前；微调后仅 coder 专项 + lead 轻量检查 4173 HTTP/HTML）。恢复后应补这一步再宣称最终验收。

## 5. 恢复后的接续清单（用户说“继续”后）

1. （可选快速）检查 4173 PID 25864 仍在、`Invoke-WebRequest http://127.0.0.1:4173/` 200 且 HTML 引用 `index-k9mAHpKg.js`。
2. **Lead 独立最终验证**：在 4173 生产预览上跑 `node scripts/e2e-open.mjs http://127.0.0.1:4173/ --offline --report=qa-open-final-v4-report.json > docs/qa/qa-open-final-v4-run.log 2>&1`（hot dist 已最新；如需保险先 `pnpm run build` 再重启 4173 一次）。这会覆盖新加的 10 视口 home hint 断言；预期 ≥150 项全过、offline passed、0 错误；确认后更新日志/报告时间与实测数量（可能 >150，以实际报告为准）。`pnpm exec vitest run` 可再跑 189 确认；`tsc --noEmit` 已通过。
3. 目检 5 张更新后的 home v4 截图（确认提示单行、三按钮无裁切；`open-906x405-dpr2-home-v4.png` 等）。
4. **Lead 更新文档**（coding 已由 coder 完成，文档是 PM 职责）：
   - `game/docs/feature-one-click-home-spec.md` 状态已为“已实现，待恢复后最终复核/文档”；恢复后改为已完成并补最终独立测试数量。
   - `game/README.md`：新增「第四轮/一键回家」小节（按钮、白天/夜晚行为、落点 (1136,816)、189 单测、最终 E2E 数量、home v4 截图路径、evidence links）；把测试命令/计数/截图记录更新为 V4；目录结构/测试数 189；已知边界补充一键回家不等于直接睡觉等。
   - `game/docs/open-world-acceptance.md`：追加「第四轮试玩修订验收：一键回家」章节（用户需求、实现细节、逐项验证、独立 QA 结果、边界、证据链接）；顶部更新说明同步。
   - `game/docs/open-world-redesign.md`：追加 §14 一键回家设计（探索底栏按钮、goHome 流程、白天/夜晚、安全落点、防连点、与休息流程衔接）。
   - `game/docs/decisions-v0.7-open.md`：追加 D18（一键回家；为什么夜晚自动弹确认而不是直接入睡/强制；轻量布局三按钮适配；coder 通道曾经 TIMEOUT/TRANSPORT，最终由 coder-home3=gpt-6.1-sol 完成编码；没改美术/数值/存档）。
   - 根 `README.md`：当前正式交付补「一键回家」与 V4 最终验证/证据/截图/运行状态（4173 PID 25864；LAN 192.168.152.4）。
5. 用 `present` 展示关键 home v4 截图与更新后的验收报告；最终中文答复用户：一键回家已上线、点击位置、白天/夜晚行为、189 单测 + 最终 E2E/离线结果、服务地址与已知边界；说明 coder 通道曾故障但最终 coder-home3 完成实现（如适合简要透明说明）。
6. 标记 goal `goal-f5231607-04ba-4f3c-875f-36ab73dd740d` 为 completed（需先 get_goal 取 revision）；更新 todo 全部 completed。确认没有测试端口/浏览器残留，4173 保持最新。

## 6. 已知边界（一键回家相关，供文档/答复）

- 一键回家白天只是即时回家，不推进时间/不睡觉；夜晚只传到门前并自动弹“要回家休息了吗？”确认，**仍需用户点“晚安，去睡觉啦”** 才进入 rested/晚安/次日，不直接强制休息。
- 不改变 day/dayMinutes/phase/totals/roster；在野生星灵附近点击只回家，不触发战斗/不影响野生随机刷新。
- 模态/暂停/晚安/标题/战斗中按钮不可用/不触发；保存处理期间防连点。
- 真实物理手机未实测（Chromium 10 视口 + 906×405@DPR2 + 真实触摸模拟）；自动关页/保存退出仍受浏览器安全限制。
- 星尾狐/星角鹿美术仍待用户最终目检；本轮未改美术。

## 7. 相关文档 / 证据索引

- 规格与实现记录：`game/docs/feature-one-click-home-spec.md`
- 历史轮次验收：`game/docs/open-world-acceptance.md`（第一轮 → 第二轮 → 第三轮；第四轮一键回家待追加）
- 当前 QA：`docs/qa/qa-open-final-v4-report.json`（lead 独立 150/150，微调前）、`qa-open-final-v4-run.log`、`qa-v4-unit-run.log`（189）、`qa-v4-build.log`、`e2e-v4-prod.json`（150）、`e2e-v4-home-polish-prod.json`（7）、`e2e-v4-home-hint-prod.json`（30）
- 截图：`docs/screenshots/open-*home-v4.png`（5 张）；第三轮横屏图 `open-*-explore-v3.png` 等仍有效
- 预览日志：`docs/qa/lan-preview-v4.out.log`/`.err.log`

**暂停期间请勿启动开发/测试；等待用户明确“继续”。**
