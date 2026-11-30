import { afterEach, describe, expect, it } from 'vitest'
import { NODE_ROW_LAYOUT_STORAGE_KEY, readNodeRowLayout } from '../nodeRowLayout'

// autobyteus-654 P (DEC-002): both node row layouts run; the stored choice picks one until the founder decides.
describe('readNodeRowLayout', () => {
  afterEach(() => window.localStorage.removeItem(NODE_ROW_LAYOUT_STORAGE_KEY))

  it('shows (a) three columns unless (b) the compact grid is chosen', () => {
    expect(readNodeRowLayout()).toBe('columns')
    window.localStorage.setItem(NODE_ROW_LAYOUT_STORAGE_KEY, 'compact')
    expect(readNodeRowLayout()).toBe('compact')
    window.localStorage.setItem(NODE_ROW_LAYOUT_STORAGE_KEY, 'something-else')
    expect(readNodeRowLayout()).toBe('columns')
  })
})
