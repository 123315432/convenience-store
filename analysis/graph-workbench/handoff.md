# Handoff

- current focus: 8 平台适配，当前项目已进入微信/抖音/QQ core-backed 小游戏 PoC 后的真实平台工具验证阶段。
- confirmed facts:
  - Project root is not a git repository.
  - Local project guidance is in `CLAUDE.md`.
  - H5/APK baseline、H5 SDK facade、发布包本机路径清理和 debug/release APK baseline 已完成。
  - `src/minigame/convenience-poc.ts` 通过 `SCENARIOS.night1_store` 调用真实 `createInitialState` / `reduceGame` / storage helpers；`src/minigame/platform-runtime.ts` 为小游戏 bundle 提供无 DOM 存储 alias。
  - `npm run mini:build` 生成微信/抖音/QQ 三端 `game.js`；`npm run mini:check` 和 `npm run mini:smoke` 通过，VM fake `wx` 覆盖选择、重开和核心存档写入。
  - `npm run build` 通过，但仍提示 `../images/store-interior-warm.png` 运行时解析 warning。
- open edges:
  - 三端小游戏还没有开发者工具真机预览与提审验证。
  - 完整 render/audio/input/timer adapter 尚未从 PoC 扩展。
  - 真机安装、冷启动和 logcat 扫描仍需设备在线后继续。
- next action: 先用微信开发者工具导入 `minigame/wechat` 验证真实 canvas/touch/storage 生命周期，再规划完整 adapter。
