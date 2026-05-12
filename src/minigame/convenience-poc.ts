import { reduceGame } from '../engine/reducer'
import { createInitialState } from '../engine/state'
import { SCENARIOS } from '../data/scenarios/index'
import { clearGameState, loadGameState, saveGameState } from '../utils/storage'
import { bindTouchButtons, createCanvasViewport, readViewportSize, resolveMiniGameApi, type Button } from './mini-adapter'

type ButtonAction = 'restart' | `choice:${number}`

type PocButton = Button<ButtonAction> & {
  action: ButtonAction
  x: number
  y: number
  w: number
  h: number
  label: string
  primary: boolean
}

const scenario = SCENARIOS.night1_store
const platformApi = resolveMiniGameApi()
const viewport = createCanvasViewport(platformApi)
const ctx = viewport.ctx
let width = viewport.width
let height = viewport.height

let state = loadGameState(scenario.id) ?? createInitialState(1, scenario.id, scenario.startEventId)
let activeAction: ButtonAction | null = null
let buttons: PocButton[] = []

if (!loadGameState(scenario.id)) {
  saveGameState(state)
}

function drawText(value: string, x: number, y: number, size: number, fill: string, weight = 400) {
  ctx.fillStyle = fill
  ctx.font = `${weight} ${size}px sans-serif`
  ctx.fillText(value, x, y)
}

function clear() {
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, width, height)
}

function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
}

function wrapText(value: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number, fill = '#cbd5e1') {
  let line = ''
  let lineCount = 0
  for (const char of value) {
    const testLine = line + char
    if (ctx.measureText(testLine).width > maxWidth && line) {
      drawText(line, x, y + lineCount * lineHeight, 15, fill)
      line = char
      lineCount += 1
      if (lineCount >= maxLines) return
    } else {
      line = testLine
    }
  }
  if (line && lineCount < maxLines) drawText(line, x, y + lineCount * lineHeight, 15, fill)
}

function pushButton(action: ButtonAction, x: number, y: number, w: number, h: number, label: string, primary = false) {
  buttons.push({ action, x, y, w, h, label, primary })
}

function drawButton(button: PocButton) {
  ctx.fillStyle = activeAction === button.action ? '#7dd3fc' : button.primary ? '#22c55e' : '#1e293b'
  ctx.strokeStyle = button.primary ? '#86efac' : '#475569'
  ctx.lineWidth = 1
  ctx.beginPath()
  roundedRect(button.x, button.y, button.w, button.h, 10)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign = 'center'
  drawText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 6, 15, button.primary ? '#052e16' : '#e2e8f0', 700)
  ctx.textAlign = 'left'
}

function drawCurrentEvent() {
  const currentEvent = scenario.events[state.currentEventId]
  const ending = state.ending ? scenario.endings[state.ending] : null

  drawText('便利店 PoC', 24, 52, 28, '#f8fafc', 800)
  drawText('core-backed mini PoC', 24, 80, 14, '#7dd3fc')
  drawText(scenario.title, 24, 118, 18, '#cbd5e1', 700)
  drawText(`第 ${state.playthrough} 周目`, width - 112, 118, 15, '#94a3b8', 700)

  if (ending) {
    drawText(`结局：${ending.title}`, 24, 172, 18, '#facc15', 700)
    wrapText(ending.body.join(' '), 24, 204, width - 48, 20, 4)
    return
  }

  if (!currentEvent) return

  drawText(currentEvent.title, 24, 172, 20, '#f8fafc', 700)
  wrapText(currentEvent.description.join(' '), 24, 206, width - 48, 20, 5)

  currentEvent.choices.slice(0, 3).forEach((choice, index) => {
    pushButton(`choice:${index}`, 24, height - 248 + index * 52, width - 48, 44, choice.text, index === 0)
  })
}

function drawFooter() {
  pushButton('restart', 24, height - 88, width - 48, 48, '重开', false)
}

function draw() {
  const size = readViewportSize(platformApi, viewport)
  width = size.width
  height = size.height
  buttons = []
  clear()
  drawCurrentEvent()
  drawFooter()
  buttons.forEach(drawButton)
}

function perform(action: ButtonAction) {
  if (action === 'restart') {
    clearGameState(scenario.id)
    state = createInitialState(1, scenario.id, scenario.startEventId)
    saveGameState(state)
  } else if (action.startsWith('choice:')) {
    state = reduceGame(state, { type: 'choose', eventId: state.currentEventId, choiceIndex: Number(action.split(':')[1]) }, scenario)
    saveGameState(state)
  }
  draw()
}

bindTouchButtons(platformApi, {
  currentButtons: () => buttons,
  setActiveAction: (action) => {
    activeAction = action
  },
  getActiveAction: () => activeAction,
  redraw: draw,
  perform,
})
platformApi.onShow(() => draw())
platformApi.onHide(() => saveGameState(state))

draw()
