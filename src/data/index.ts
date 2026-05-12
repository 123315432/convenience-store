import type { EventMap } from '../engine/types'
import { ENDINGS } from './endings'
import { dawnChoiceEvents } from './events/dawn-choice'
import { dawnHellEvents } from './events/dawn-hell'
import { duskEvents } from './events/dusk'
import { midnightEvents } from './events/midnight'
import { RULE_ROWS } from './rules'

export const ALL_EVENTS = [
  ...duskEvents,
  ...midnightEvents,
  ...dawnHellEvents,
  ...dawnChoiceEvents,
]

export const EVENTS: EventMap = Object.fromEntries(ALL_EVENTS.map((event) => [event.id, event]))

export { dawnChoiceEvents, dawnHellEvents, duskEvents, midnightEvents }
export { ENDINGS, RULE_ROWS }
