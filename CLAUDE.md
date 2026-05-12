# Project Graph Workbench

## 目标
- 把当前仓库维护成一个持续更新的项目图谱，而不是一次性阅读
- 先建立结构骨架，再围绕当前任务补关系边
- 把确认事实、未决问题、handoff 状态落到 analysis/graph-workbench/

## 图谱分层
- 代码结构图：入口、模块、调用链、存储、依赖
- 运行关系图：请求流、任务流、状态流、错误扩散路径
- 决策记忆图：需求变化、事故、结论、owner、阻塞
- 快照层：阶段性关系图、报告、导出物

## 工作规则
- 默认只保留一个主实时 watcher：Axon 或 CodeGraphContext
- 不要把大段源码写进记忆层，只存事实、关系、结论、证据
- 更新 inventory.md / questions.md / handoff.md / graph-state.json
- 大改理解结构后，再刷新 snapshots/

## 开始任务前必读
先读 analysis/graph-workbench/inventory.md 和 analysis/graph-workbench/handoff.md，了解项目结构和当前进展，再动手。

## 常用路径
- analysis/graph-workbench/inventory.md
- analysis/graph-workbench/questions.md
- analysis/graph-workbench/handoff.md
- analysis/graph-workbench/graph-state.json

## 本次状态快照
- 当前目标：4 款文字游戏 8 平台适配基线，当前项目覆盖 H5 / Poki / GameDistribution / TapTap APK / 小游戏三端 core-backed PoC。
- 文件结构/接口变更：`public/audio/sfx/*.mp3` 和 `public/audio/bgm/*.mp3` 已替换为外部 CC0 音频素材；新增 `public/favicon.ico` 消除默认 favicon 404；新增 Playwright QA 产物位于 `output/playwright/`；新增 `src/platform/runtime.ts`，主存档、legacy key、cross-scenario record、playthrough 计数通过小游戏兼容存储 facade 访问；新增 `src/platform/h5-platform.ts`，PokiSDK / GameDistribution gdsdk 不存在时保持 no-op；新增 `src/minigame/mini-adapter.ts` 抽出小游戏平台 API、canvas viewport、触摸按钮命中和 mini storage；`src/minigame/convenience-poc.ts` 与 `src/minigame/platform-runtime.ts` 已改为复用 adapter；三端工程位于 `minigame/wechat`、`minigame/douyin`、`minigame/qq`，脚本为 `scripts/build_minigame_poc.py`、`scripts/check_wechat_minigame_poc.py`、`scripts/smoke_minigame_poc.cjs`。
- 已完成阶段：音频来源为 Kenney Interface Sounds/Impact Sounds 与 OpenGameArt CC0 页面，源包/源文件保留在 `output/`；二次替换 `light-flicker.mp3` 为 OpenGameArt Electric Buzz、`text-type.mp3` 为 OpenGameArt Keyboard Soundpack 单键音；`npm run build` 通过；静态事件图扫描覆盖 215 个事件和 567 个 `nextEvent`，无重复事件 ID、无缺失跳转；静态资源扫描无缺失图片/音效；Playwright 已跑夜1完整链路和夜2/夜3/最终章主链冒烟，结局可达且无 console error/warning、无 requestfailed，事件图片加载正常；`npx cap sync android`、显式设置 `ANDROID_HOME` 后的 `assembleDebug`/`assembleRelease` 通过，debug/release APK 已生成；H5 facade 已接入 boot 后 init/renderTitle/loadingFinished、进游戏 start、回标题/首次结局 stop、新游戏/重开前 commercial break。
- 2026-05-10 平台适配：`capacitor.config.ts` 已关闭 `allowMixedContent` 与 `webContentsDebuggingEnabled`；`npm run build`、`npm run cap:sync`、`npm run android:debug` 通过；中央 readiness 脚本显示 H5/APK/release 基线 OK。
- 2026-05-10 小游戏存储适配：`wx`/`tt`/`qq` 同步存储优先，浏览器环境回退 `localStorage`。
- 2026-05-11 H5 SDK facade 收口：Poki init 增加超时，loading/gameplay intent 会在 SDK ready 后补发；GameDistribution 预注入 `gdsdk` 时重新绑定 pause/start 回调，广告超时后若观察到 pause 会恢复回调状态；新游戏/重开广告调用会停止 BGM。
- 2026-05-11 发布包清理：删除 `public/images/generated/manifest.json`，重新 build/cap sync 后 `dist` 与 Android assets 不再包含本机绝对路径或 `sediment://` 指针。
- 2026-05-11 平台验证：`npm run build`、`npm run cap:sync`、低内存 `npm run android:debug`、中央 readiness 与 Playwright 390x844 移动视口冒烟通过。
- 2026-05-11 小游戏 PoC：新增微信/抖音/QQ 三端 `minigame/<platform>` 工程，并接入 `night1_store` core-backed bundle；`npm run mini:build`、`npm run mini:check`、`npm run mini:smoke` 通过，PoC 验证 `platformApi.createCanvas`、同步存储、触摸输入、生命周期、无 DOM/BOM 全局和核心存档写入。
- 2026-05-11 小游戏 adapter 第一刀：`src/minigame/mini-adapter.ts` 已抽出 `resolveMiniGameApi`、`createCanvasViewport`、`readViewportSize`、`hitButton`、`bindTouchButtons`、`resolveMiniGameStorage`；`npm run build`、`npm run mini:build`、`npm run mini:check`、`npm run mini:smoke` 通过，中央 readiness 与小游戏平台工具 gate 仍 OK。
- 阻塞：微信/抖音/QQ 平台开发者工具验证和完整提审工程未完成；真机安装、冷启动和 logcat 扫描仍需设备在线后继续。
- 删除的旧文件：无
