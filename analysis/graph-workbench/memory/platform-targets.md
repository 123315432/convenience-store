# Platform Targets

Date: 2026-05-11

This project is part of the 4 text games platform push.

Mainline platforms:
- WeChat Mini Game
- Douyin Mini Game
- QQ Mini Game
- TapTap
- itch.io
- GitHub Pages
- Poki
- GameDistribution

Out of mainline:
- bilibili is removed
- CrazyGames is reserve/re-review only
- Software copyright paperwork is not a current blocker

Local status:
- H5 line: `vite.config.ts` uses `base: './'`; H5 build previously passed in graph handoff.
- APK line: Capacitor config and Android project exist; `android:debug` builds `android/app/build/outputs/apk/debug/app-debug.apk`.
- Mini-game line: storage facade exists, and `src/minigame/convenience-poc.ts` is a `night1_store` core-backed Canvas/touch PoC bundled into `minigame/wechat`, `minigame/douyin`, and `minigame/qq` by `npm run mini:build`; `src/minigame/platform-runtime.ts` aliases out browser storage fallback for the mini bundle. Current DOM/Vite app still needs fuller render/audio/input/timer adapter work before WeChat/Douyin/QQ submission.
- Mini-game storage line: `src/platform/runtime.ts` now routes save/local runtime storage through `wx`/`tt`/`qq` sync storage first, then browser `localStorage`; covered main saves, legacy save key, cross-scenario record, and playthrough counter.
- Poki / GameDistribution H5 line: `src/platform/h5-platform.ts` provides a safe no-op facade for `initH5Platform`, loading finished, gameplay start/stop, and commercial break. It uses existing `window.PokiSDK` or poki host/referrer/query to load Poki SDK, uses existing `window.gdsdk` or `VITE_GAMEDISTRIBUTION_GAME_ID` to load GameDistribution, and leaves GitHub Pages / itch / TapTap / Capacitor unaffected when SDKs or gameId are absent. Poki init has a timeout, loading/gameplay state is replayed after SDK readiness, and GD ad fallback resumes if a pause event was observed.
- Publish asset cleanup: `public/images/generated/manifest.json` was removed so dist/APK assets no longer include local `D:\` paths or `sediment://` pointers.
- Latest validation: `npm run build`, `npm run cap:sync`, low-memory `npm run android:debug`, central readiness script, `npm run mini:build`, `npm run mini:check`, `npm run mini:smoke`, and Playwright 390x844 mobile smoke passed for H5/APK/debug plus core-backed mini PoC.

Next platform work:
- Run Android true-device smoke test from the freshly built debug APK.
- Audio assets are present under `public/audio`; final H5/APK submission still needs a fresh runtime smoke test.
- Continue with platform developer tool validation and DOM/canvas/audio adapter work from `D:\Code\docs\text-games-platform-plan.md`.
