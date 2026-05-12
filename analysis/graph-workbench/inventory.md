# Inventory

- repo: `D:\Code\convenience-store`, Vite + TypeScript + Howler + Capacitor H5 narrative game.
- entrypoints: `src/main.ts` initializes title/game screens, reads `EVENTS`, dispatches `reduceGame`, and persists state.
- core modules: `src/engine/types.ts`, `state.ts`, `conditions.ts`, `variables.ts`, `timeline.ts`, `endings.ts`, `reducer.ts`.
- data stores: `src/utils/storage.ts` uses localStorage key `convenience-store.save.v1`; `flags` serialize between `Set<string>` and `string[]`.
- content data: `src/data/events/*.ts` holds stage events; `src/data/index.ts` merges them into `ALL_EVENTS` and `EVENTS`.
- UI modules: `src/ui/renderer.ts`, `hud.ts`, `effects.ts`, `title-screen.ts`, `strings.ts`.
- assets: one current scene image at `public/images/store-interior-warm.png`; event images currently reuse it.
- workers/queues: none.
- external systems: DOM, localStorage, Howler.js, Vite, Capacitor.
- owners: not specified.
