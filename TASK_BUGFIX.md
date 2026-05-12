# convenience-store (规则怪谈) Bug修复任务

## 项目信息
- D:/Code/convenience-store, TypeScript+Vite
- 完成后: `npx tsc --noEmit` 零错误 + `npx vite build` 通过

## CRITICAL

### 1. loadGameState无try/catch
**位置**: src/utils/storage.ts:27-30
**修复**:
```typescript
export function loadGameState(): GameState | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return hydrate(JSON.parse(raw) as PersistedGameState)
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return null
  }
}
```

### 2. truth_fragment是Set flag无法计数
**位置**: 所有事件文件(40处addFlags: ['truth_fragment'])
**问题**: flags是Set<string>，truth_fragment加多少次只算1。真相收集系统无效。
**修复**: 方案A(推荐): 在GameState/GameVariables中加 `truthFragments: number`，每次事件+1，结局检查用数值门槛。
方案B: 把每个truth_fragment改成唯一名称如truth_fragment_red_customer, truth_fragment_mirror等，结局检查计数。
选方案A：
1. types里GameVariables加 `truthFragments: number` 默认0
2. reducer里处理addFlags时遇到'truth_fragment'改为 variables.truthFragments++
3. endings.ts的真相结局检查改为 variables.truthFragments >= N (N=需要的碎片数)
4. 事件文件不改(保留addFlags里的truth_fragment标记)

## HIGH

### 3. 音效触发时机错误
**位置**: src/main.ts:54-58
**问题**: 音效在离开旧事件时播放而非进入新事件时。
**修复**:
```typescript
// 先更新state
state = reducer(state, ...)
// 再读新事件的音效
const newEvent = EVENTS[state.currentEventId]
if (newEvent?.soundEffect) playSfx(newEvent.soundEffect)
if (newEvent?.bgmChange) switchBgmSrc(newEvent.bgmChange)
```

### 4. dawn_hell事件phase声明矛盾
**位置**: src/data/events/dawn-hell.ts (5个事件)
**问题**: 事件phase标'dawn_hell'但timeMinute在dawn_choice范围内。
**修复**: 把这5个事件的phase改为'dawn_choice'。

### 5. loop结局playthrough死代码
**位置**: src/engine/endings.ts:10
**修复**: 删除 `playthrough > 1` 条件，或在重开流程中递增playthrough。推荐删除这行死代码，loop结局已有直达路径。

### 6. 循环路径danger累积意外死亡
**位置**: src/data/events/dawn-choice.ts (company_handover_prep ↔ assemble_truth)
**修复**: 打断循环，让其中一方choice指向不同事件。或加flag防止重复进入。

## MEDIUM

### 7. 规则面板无条件展示手写便签
**位置**: src/ui/renderer.ts:17-42
**修复**: renderRulesPanel接收state，没有handwritten_rules flag时隐藏手写列或显示???。

### 8. 循环路径无限刷属性
**位置**: src/data/events/dawn-choice.ts (insider_note_prep ↔ redemption_pull)
**修复**: 同bug 6，打断循环或加visited flag。

### 9. Drawer遮罩无法点击关闭
**位置**: src/ui/renderer.ts:155-167
**修复**: 给.drawer元素加click事件，点击遮罩时关闭。面板内部stopPropagation。

### 10. renderGame缺少未知eventId防御
**位置**: src/ui/renderer.ts:92
**修复**: event为undefined时显示错误提示+重新开始按钮。

### 11. 时间轴回跳
**位置**: src/data/events/dawn-hell.ts:605-650, dawn-choice.ts:157/273/330
**修复**: 重排timeMinute为严格递增序列。

### 12. hydrate无存档结构验证
**位置**: src/utils/storage.ts:16-20
**修复**: `return { ...createInitialState(), ...state, flags: new Set(state.flags) }`

## LOW

### 13. survive结局绕过阈值
**位置**: src/engine/endings.ts:19
**修复**: 移除dawn_survived选择上的nextEvent:'ending_survive'，让checkEndings的阈值判断生效。

### 14. endingFromEventId不安全断言
**位置**: src/engine/endings.ts:25
**修复**: 加验证 `if (!(id in ENDINGS)) return null`

### 15. 100+死flag
**说明**: 低优先级，不影响运行。可以后期清理。暂不修。

## 约束
- 不破坏叙事流程和分支逻辑
- 循环路径修复注意保留可达性（确保所有结局仍可达）
- npx tsc --noEmit + npx vite build 零错误
