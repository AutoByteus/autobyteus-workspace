import { describe, expect, it } from 'vitest'
import { isOwnNodeWindow, showsAgentRuntimeUpdates } from '../../ownNodeWindow'

describe('own node window (DEC-020, AR-005)', () => {
  it('is the embedded window; runtime updates also need the node to report that it checks its agent runtimes', () => {
    expect(isOwnNodeWindow({ isEmbeddedWindow: true })).toBe(true)
    expect(isOwnNodeWindow({ isEmbeddedWindow: false })).toBe(false)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: true }, { checksAgentRuntimes: true }, 'USER')).toBe(true)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: true }, { checksAgentRuntimes: false }, 'USER')).toBe(false)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: true }, null, null)).toBe(false)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: false }, { checksAgentRuntimes: true }, 'USER')).toBe(false)
  })

  it('autobyteus-344: shows them in any window of a node that installs its agent runtimes itself, when it checks them', () => {
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: false }, { checksAgentRuntimes: true }, 'NODE')).toBe(true)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: false }, { checksAgentRuntimes: false }, 'NODE')).toBe(false)
    expect(showsAgentRuntimeUpdates({ isEmbeddedWindow: false }, { checksAgentRuntimes: true }, null)).toBe(false)
  })
})
