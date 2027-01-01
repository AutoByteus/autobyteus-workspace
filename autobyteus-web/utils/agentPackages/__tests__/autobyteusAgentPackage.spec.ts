import { describe, expect, it } from 'vitest'
import { isAutobyteusAgentPackageSource } from '../autobyteusAgentPackage'

describe('the AutoByteus agent package source', () => {
  it.each([
    ['https://github.com/AutoByteus/autobyteus-agents', true],
    ['https://github.com/a-fork/AutoByteus-Agents.git', true],
    ['/work/autobyteus-agents/', true],
    ['C:\\work\\autobyteus-agents', true],
    ['/node/data', false],
    ['https://github.com/AutoByteus/other-agents', false],
    ['/work/autobyteus-agents/other-agents', false],
    ['/work/my-autobyteus-agents', false],
  ] as const)('recognizes the exact repository or folder name in %s: %s', (source, expected) => {
    expect(isAutobyteusAgentPackageSource(source)).toBe(expected)
  })
})
