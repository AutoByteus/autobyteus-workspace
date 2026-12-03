import { describe, expect, it } from 'vitest'
import { memberDisplayName, memberTitleName } from '../memberDisplayName'

describe('shared member display name (F-03)', () => {
  it('reads the last address segment with spaces, for rows and tab senders in every root', () => {
    expect(memberDisplayName('/product_team/product_prototyper')).toBe('product prototyper')
    expect(memberDisplayName('/code-reviewer')).toBe('code reviewer')
    expect(memberDisplayName('researcher')).toBe('researcher')
    expect(memberDisplayName('/')).toBe('/')
  })

  it('title-cases it for "From <Sender>:"', () => {
    expect(memberTitleName('/product_team/product_prototyper')).toBe('Product Prototyper')
    expect(memberTitleName('research assistant')).toBe('Research Assistant')
  })
})
