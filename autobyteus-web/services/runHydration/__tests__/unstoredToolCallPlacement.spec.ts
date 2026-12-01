import { describe, expect, it } from 'vitest'
import { placeUnstoredToolCall } from '../unstoredToolCallPlacement'

// autobyteus-681 DEC-002: a live call the stored window does not hold is older (Activity only) or newer (the latest block).
describe('placeUnstoredToolCall', () => {
  const windowStart = new Date(10_000)
  it('is older only when the window has earlier events and the call is before its first entry', () => {
    expect(placeUnstoredToolCall({ windowHasEarlier: true, windowStart, activityTime: new Date(9_999) })).toBe('older')
  })
  it.each([
    ['the window starts at the run\'s beginning', { windowHasEarlier: false, windowStart, activityTime: new Date(1) }],
    ['the call is at or after the window\'s first entry (not yet stored)', { windowHasEarlier: true, windowStart, activityTime: new Date(10_000) }],
    ['the call has no Activity time', { windowHasEarlier: true, windowStart, activityTime: null }],
    ['the window holds nothing timed', { windowHasEarlier: true, windowStart: null, activityTime: new Date(1) }],
  ])('is newer when %s', (_label, input) => {
    expect(placeUnstoredToolCall(input)).toBe('newer')
  })
})
