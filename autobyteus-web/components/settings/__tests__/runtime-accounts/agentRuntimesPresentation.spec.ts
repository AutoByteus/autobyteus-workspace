import { describe, expect, it } from 'vitest'
import { accountLook, accountName, sharedEmailOrganization } from '../../agent-runtimes/agentRuntimesPresentation'
import type { RuntimeAccount } from '~/types/agentRuntimes'

/** What an account's line means and how a sentence names it, shared by the desktop page and the phone (autobyteus-902). */
const account = (input: Partial<RuntimeAccount> = {}): RuntimeAccount => ({
  id: 'a', own: false, active: true, state: 'SIGNED_IN', email: 'alex@example.test', organization: null, ...input,
})

describe('accountLook', () => {
  it.each([
    ['used', account()],
    ['ended', account({ state: 'SIGNED_OUT' })],
    ['ended', account({ state: 'SIGNED_OUT', email: null })],
    ['unread', account({ state: 'UNKNOWN' })],
    ['unread', account({ state: 'CHECKING' })],
    ['other', account({ state: 'UNKNOWN', email: null })],
    ['other', account({ active: false })],
    ['other', account({ active: false, state: 'SIGNED_OUT' })],
  ] as const)('is %s', (look, of) => expect(accountLook(of)).toBe(look))
})

describe('accountName and sharedEmailOrganization', () => {
  const work = account({ id: 'work', organization: 'Northwind' })
  const home = account({ id: 'home', email: 'Alex@Example.test', organization: 'Home', active: false })
  const other = account({ id: 'other', email: 'sam@example.test', organization: 'Northwind' })
  const unnamed = account({ id: 'unnamed', email: null, organization: 'Northwind' })

  it('names the organization only where two accounts have the same email, whatever its case', () => {
    expect(sharedEmailOrganization([work, home, other], work)).toBe('Northwind')
    expect(sharedEmailOrganization([work, home, other], home)).toBe('Home')
    expect(sharedEmailOrganization([work, home, other], other)).toBeNull()
    expect(sharedEmailOrganization([work, unnamed], unnamed)).toBeNull()
    expect(accountName([work, home, other], work, 'this account')).toBe('alex@example.test (Northwind)')
    expect(accountName([work, home, other], other, 'this account')).toBe('sam@example.test')
  })

  it('takes the given words where the program reports no email, and the email alone where it reports no organization', () => {
    expect(accountName([work, unnamed], unnamed, 'the previous account')).toBe('the previous account')
    expect(accountName([account(), account({ id: 'b' })], account(), 'this account')).toBe('alex@example.test')
  })
})
