# Questions

- [x] 主入口在哪里？`src/main.ts`。
- [x] 哪些模块掌控状态变更？`src/engine/reducer.ts` with `conditions.ts`, `variables.ts`, `timeline.ts`, and `endings.ts`.
- [x] 哪些关系目前只是推测，还没证实？Event-to-event jump targets were statically audited; runtime media loading still needs browser verification.
- [ ] Should `rules-panel`, `info-panel`, and `flowchart` be split into standalone UI modules now?
- [ ] Should the `loop` ending be implemented for H5 MVP, or deferred to the expanded version?
