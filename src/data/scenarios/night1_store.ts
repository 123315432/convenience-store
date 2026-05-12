import type { ScenarioConfig } from './index'
import { ENDINGS } from '../endings'
import { dawnChoiceEvents } from '../events/dawn-choice'
import { dawnHellEvents } from '../events/dawn-hell'
import { duskEvents } from '../events/dusk'
import { midnightEvents } from '../events/midnight'
import { RULE_ROWS } from '../rules'

const events = Object.fromEntries(
  [
    ...duskEvents,
    ...midnightEvents,
    ...dawnHellEvents,
    ...dawnChoiceEvents,
  ].map((event) => [event.id, event]),
)

export const night1StoreScenario: ScenarioConfig = {
  id: 'night1_store',
  title: '第一夜·夜明珠便利店',
  subtitle: '22:00 — 06:00',
  startEventId: 'handoff',
  rules: {
    company: RULE_ROWS,
    handwritten: RULE_ROWS,
  },
  events,
  endings: ENDINGS,
}
