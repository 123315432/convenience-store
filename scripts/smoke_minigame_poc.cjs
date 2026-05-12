const fs = require('fs')
const path = require('path')
const vm = require('vm')

const root = path.resolve(__dirname, '..')
const gameJs = fs.readFileSync(path.join(root, 'minigame', 'wechat', 'game.js'), 'utf8')
const storage = new Map()
const touchStartHandlers = []
const touchEndHandlers = []
const showHandlers = []
const hideHandlers = []
const texts = []

const ctx = {
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  font: '',
  textAlign: 'left',
  scale() {},
  fillRect() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  quadraticCurveTo() {},
  fill() {},
  stroke() {},
  measureText(value) {
    return { width: String(value).length * 8 }
  },
  fillText(value) {
    texts.push(String(value))
  },
}

const canvas = {
  width: 0,
  height: 0,
  style: {},
  getContext(kind) {
    if (kind !== '2d') throw new Error(`unexpected context: ${kind}`)
    return ctx
  },
}

const wx = {
  createCanvas() {
    return canvas
  },
  getSystemInfoSync() {
    return { windowWidth: 390, windowHeight: 844, pixelRatio: 1 }
  },
  getStorageSync(key) {
    return storage.get(key)
  },
  setStorageSync(key, value) {
    storage.set(key, value)
  },
  removeStorageSync(key) {
    storage.delete(key)
  },
  onTouchStart(handler) {
    touchStartHandlers.push(handler)
  },
  onTouchEnd(handler) {
    touchEndHandlers.push(handler)
  },
  onShow(handler) {
    showHandlers.push(handler)
  },
  onHide(handler) {
    hideHandlers.push(handler)
  },
}

function tap(x, y) {
  const start = { touches: [{ clientX: x, clientY: y }] }
  const end = { changedTouches: [{ clientX: x, clientY: y }] }
  touchStartHandlers.forEach((handler) => handler(start))
  touchEndHandlers.forEach((handler) => handler(end))
}

const sandbox = {
  wx,
  console,
  Math,
  JSON,
  Date,
  Error,
  globalThis: null,
}
sandbox.globalThis = sandbox

vm.createContext(sandbox)
vm.runInContext(gameJs, sandbox, { filename: 'minigame/wechat/game.js' })

if (!texts.includes('core-backed mini PoC')) {
  throw new Error('core-backed marker was not rendered')
}
if (!texts.includes('便利店 PoC')) {
  throw new Error('title was not rendered')
}
if (touchStartHandlers.length !== 1 || touchEndHandlers.length !== 1 || showHandlers.length !== 1 || hideHandlers.length !== 1) {
  throw new Error('touch/lifecycle handlers were not registered')
}

tap(80, 620)
const afterChoice = storage.get('convenience-store.night1_store.save.v1')
if (!afterChoice) {
  throw new Error('choice tap did not persist the core save key')
}
const chosenState = JSON.parse(afterChoice)
if (chosenState.currentEventId === 'handoff' || chosenState.history.length !== 1) {
  throw new Error('choice tap did not advance the core state')
}

tap(80, 786)
const afterRestart = storage.get('convenience-store.night1_store.save.v1')
const restartedState = JSON.parse(afterRestart)
if (restartedState.currentEventId !== 'handoff' || restartedState.history.length !== 0) {
  throw new Error('restart tap did not reset the core state')
}

console.log('Mini-game VM smoke OK')
