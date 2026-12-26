# 需求规格 · 一键回家（已实现并完成最终独立验收）

- 提出：2026-12-25 用户（在第三轮手机横屏探索轻量化上线之后）
- 状态（2026-12-26 17:34 恢复后最终完成）：**已由 coder-home3（gpt-6.1-sol）实现、合入并上线，已完成全部独立验收与文档。** lead 重新构建最终源码（含 home 提示缩短为「按空格 / E 或点大按钮」）并独立复跑：`tsc` 0 错误；`vitest` **15 文件 / 189 项全部通过**；`pnpm run build` 通过（`index-k9mAHpKg.js`、`index-DvFm0gKL.css`，PWA 预缓存 75 条）；在 4173 生产预览上独立运行 `scripts/e2e-open.mjs --offline` **182/182 通过，0 失败，errors=0、runtimeErrors=0，offline passed，79 张截图**；目检 v4 更新截图；4173（PID 21840）与 LAN 当前 `http://192.168.3.165:4173/` HTTP 200。2026-12-25 12:02 的安全暂停与 12-26 17:34 恢复记录见 `PAUSE-STATE.md`。
- 责任：coder（gpt-6.1-sol / max）负责实现与测试；lead 负责本规格、QA 验收、目检与文档。

## 用户原话
“加一个‘一键回家’的功能”。

## 体验目标
探索时孩子/家长随时可以一键回到晨风镇「我们的家」，不用在开放地图上走很远；夜里一键回家后立刻衔接“回家休息/晚安”，减少操作负担。

## 功能规格

1. **入口**
   - 探索界面新增清晰可点的按钮，文案「一键回家」（至少包含醒目的“回家”和明确含义；可配简洁小房子符号/现有像素图标，不新增外部图片/美术资产）。
   - 只在探索界面显示（标题、战斗、晚安层不显示）；触控目标 ≥44×44px，有 `button` 语义与 aria-label/title。
   - 推荐放在底部 `.dock-buttons` 的「图鉴」「伙伴」之后；允许响应式微调 CTA 宽度/间距/提示文字宽度，但：
     - 不改变第三轮宽横屏工具条 **顶 50px / 底 58px**，906×405@DPR2 地图占比保持约 73.33%（地图仍 ≥70%/尽量 ≥72%）；844×390 等同样成立；
     - 10 视口（906×405@DPR2、844×390、932×430、915×412、1812×810、1440×810、1366×768、1446×791、390×844、360×740）按钮可见、不裁切、不横向溢出；竖屏 390×844 底栏内排下三按钮；
     - 探索角色/伙伴仍不被 HUD/按钮遮挡；战斗四阶段零遮挡不受影响。
2. **即时传送**
   - 在有效探索状态（非模态/暂停/晚安/标题/战斗/保存退出中）点击：立即把萱萱传送到 home door `(1140,816)` 附近**可达、不阻塞（半径7圆形）、距 door ≤46** 的最近位置（优先家门口正前方）；不走路、不穿墙。
   - 同一操作取消正在进行的点击寻路/目标标记/行走动画/旧方向残余，hero 与跟随伙伴、相机同步；到达后 idle，不再朝旧目标移动。
   - 传送后 near/气泡/CTA 立即与自然走到家门口一致：白天可“看看我们的家”，夜晚“回家休息”。
   - 存档坐标同步并落盘（silent save）；重载后仍在门前；不改变 day/dayMinutes/day.day/phase/rested、totals、roster、partner。若在野生星灵附近点击：只回家，不触发战斗/捕获/不刷新或清除野生。
3. **白天 vs 夜晚**
   - 白天：温和提示如「到家啦～这是我们的家。」，不弹休息确认，不改时段；重复点击幂等。
   - 夜晚：传送完成后**自动打开现有“要回家休息了吗？”确认弹窗**；确认“晚安，去睡觉啦”继续走既有 rested→晚安层→次日流程；取消“再待一会儿”后仍在门前，夜晚 bubble/CTA 可继续用；再次点一键回家可再次弹确认。不直接强制休息；不叠加弹窗；连点只处理一次。
   - 模态遮罩开启时按钮不可点（不处理）；保存失败/极端情况需温和提示且不丢状态（沿用现有保存错误处理）。
4. **建议实现落点（供 coder 参考，按实际代码为准）**
   - `src/open/collision.ts` 或 `worldData.ts`：纯函数 `findHomeArrivalPoint(collision)`（真实 baked collision 上找 home 附近安全点）。
   - `src/open/scenes/OpenWorldScene.ts`：public `goHome()`：取消自动寻路/目标/方向残留、停止动画、同步 hero/伙伴/相机、`computeNear()`+`emitState(true)`，返回落点。
   - `index.html`：`.dock-buttons` 增 `#btnGoHome`；`src/open-layout.css`/`open.css` 少量按钮与紧凑底栏适配。
   - `src/main.ts`：`bindUi` 绑定按钮：探索有效状态→`worldScene.goHome()`→更新 `save.progress.player` 并 `saveNow({silent:true})`→白天 toast；夜晚 `openRestConfirm()`；加防连点标记。
5. **测试门禁**
   - 单测：`findHomeArrivalPoint`（真实 collision 上可达、不阻塞、距 home door≤46、不在建筑里）；当前 187 项需全保留通过。
   - E2E（更新 `scripts/e2e-open.mjs`，保留 145 项语义）：远点/寻路中点击一键回家 → 短时间到 home 范围、`near.kind==='home'`、旧目标取消且不继续走、存档坐标持久化、day/phase/totals/roster 不变、重载仍在门前；白天不弹确认；夜晚点击→到门前+休息确认出现→取消后仍在门前且 CTA“回家休息”→再点一键回家→确认晚安→rested/晚安流程通过；10 视口按钮可见≥44px/无溢出/顶50底58与地图占比不变；截图 `open-906x405-dpr2-home-v4.png`、`open-844x390-home-v4.png`、`open-390x844-home-v4.png`、`open-906x405-dpr2-home-night-confirm-v4.png`、`open-906x405-dpr2-home-night-after-cancel-v4.png` 等。
   - `tsc --noEmit`、`vitest run`、`pnpm run build`、全套 E2E（dev/prod，含 `--offline`）通过，runtime/console/HTTP/request=0；报告 `docs/qa/e2e-v4-*.json/.log`；不改美术/README/验收文档（lead 更新）。
6. **已知边界/需如实告知用户**
   - 一键回家不等于直接睡觉：夜晚仍需在确认弹窗点“晚安，去睡觉啦”；白天只是回家不推进时间。
   - 自动关页仍受浏览器安全限制，沿用晚安层/重新睁开眼睛与保存退出回退机制。
   - 本轮为 Chromium 视口/DPR2/触摸模拟验收；物理真机未实测。

## 实现与验收记录（2026-12-25）
- **历史阻塞（已解除）**：11:12–11:45 左右原 coder 与两个 coder 会话多次 TIMEOUT/TRANSPORT 未写入文件；11:47 由 coder-home3（gpt-6.1-sol，medium effort）接手并在当轮完成代码、单测、构建与 150 项生产 E2E，随后完成 home 提示文案微调专项。
- **实现文件**：`src/open/collision.ts`（`findHomeArrivalPoint`）、`src/open/scenes/OpenWorldScene.ts`（`goHome()`）、`src/main.ts`（`#btnGoHome` 绑定与防连点/保存/夜晚确认）、`index.html`（底栏第三个 `.dock-btn`，文案「一键回家」）、`src/open-layout.css`（紧凑底栏三按钮适配）、`tests/open-pathfinding.test.ts`（+2 项）、`scripts/e2e-open.mjs`（+5 项回家专项与 10 视口 home hint 断言）。
- **落点**：安全到达点 **(1136, 816)**，距家门 door (1140,816) 4px；真实 collision 可达、不阻塞、不在建筑内。
- **按钮**：底栏「图鉴」「伙伴」之后的「⌂ 一键回家」；实测 906×405@DPR2/844×390 ≈121.92×44px，390×844 ≈114.67×44px，360×740 ≈104.67×44px；906 横屏仍顶 50px/底 58px/地图 297px（73.33%）。
- **行为**：白天→即时到家+toast「到家啦～这是我们的家。」不弹休息确认；夜晚→到家+自动弹现有“要回家休息了吗？”确认，取消后仍在门前且 CTA 回家休息，可再次点击重新弹，确认后沿用晚安/次日流程。清空旧寻路/路线/标记/动画并朝下待机，伙伴与镜头同步；保存坐标到存档；不改天数/阶段/胜负/捕获。
- **最终验证（2026-12-26 17:34 恢复后 lead 独立完成）**：
  - lead 重新构建最终源码（含 home 提示缩短）：`tsc --noEmit` 0 错误；`vitest` **15 文件 / 189 项全部通过**；build 通过（`index-k9mAHpKg.js` 1,397,352 B、`index-DvFm0gKL.css` 102,399 B；PWA 预缓存 75 条 / 2305.31 KiB）。
  - lead 在 4173 生产预览独立运行全套 E2E：`qa-open-final-v4-report.json` **182/182 通过、0 失败、errors=0、runtimeErrors=0、offline passed、79 张截图**；日志 `qa-open-final-v4-run.log`。182 项 = 原 V3 145 项 + 5 项回家专项 + 10 视口 home hint 单行/布局及 0 错误断言等；包含 home 文案微调后的全部断言。另保留 coder 自测：`e2e-v4-prod.json` 150/150（文案微调前）、`e2e-v4-home-polish-prod.json` 7/7、`e2e-v4-home-hint-prod.json` 30/30。
  - 5 张 home v4 截图已更新并目检；4173（PID 21840）与 LAN 当前 `http://192.168.3.165:4173/` HTTP 200，服务最新构建 `index-k9mAHpKg.js`（2026-12-26 build）。CPU 机器重启后若 4173 消失，重新 `pnpm run preview:lan` 即可。
