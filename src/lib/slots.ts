import type { SlotState } from '../data/types'

export const HOUR = 60 * 60 * 1000
export const MAX_SLOTS = 5

/** Bring the meter up to date: one slot per elapsed hour, never past five. */
export function refillSlots(slots: SlotState, now = Date.now()): SlotState {
  if (slots.count >= MAX_SLOTS) {
    return { count: MAX_SLOTS, nextRefillAt: null }
  }
  let { count, nextRefillAt } = slots
  if (nextRefillAt == null) {
    return { count, nextRefillAt: now + HOUR }
  }
  let anchor = nextRefillAt
  while (now >= anchor && count < MAX_SLOTS) {
    count += 1
    anchor += HOUR
  }
  if (count >= MAX_SLOTS) return { count: MAX_SLOTS, nextRefillAt: null }
  return { count, nextRefillAt: anchor }
}

export function consumeSlot(slots: SlotState, now = Date.now()): SlotState | null {
  const current = refillSlots(slots, now)
  if (current.count <= 0) return null
  const count = current.count - 1
  // A full meter starts its first refill clock the moment a slot is spent.
  const nextRefillAt = current.count === MAX_SLOTS ? now + HOUR : current.nextRefillAt ?? now + HOUR
  return { count, nextRefillAt }
}

/** Demo control: pretend one hour has passed. */
export function advanceHour(slots: SlotState, now = Date.now()): SlotState {
  return refillSlots(slots, now + HOUR)
}

export function slotsRemainingText(slots: SlotState, lang: 'ko' | 'en'): string {
  const remaining = slots.count
  if (remaining >= MAX_SLOTS) return lang === 'ko' ? '가득 참' : 'full'
  return lang === 'ko' ? `${remaining}개 남음` : `${remaining} left`
}
