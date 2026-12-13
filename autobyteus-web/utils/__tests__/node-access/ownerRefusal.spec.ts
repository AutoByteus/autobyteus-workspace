import { describe, expect, it } from 'vitest'
import { isOwnerRefusal } from '../../ownerRefusal'

describe('isOwnerRefusal', () => {
  it('knows a GraphQL answer with NODE_ROUTE_NOT_PERMITTED and a 401 or 403 of a GraphQL network error', () => {
    expect(isOwnerRefusal({ graphQLErrors: [{ extensions: { code: 'NODE_ROUTE_NOT_PERMITTED' } }] })).toBe(true)
    expect(isOwnerRefusal({ networkError: { statusCode: 401 } })).toBe(true)
    expect(isOwnerRefusal({ networkError: { statusCode: 403 } })).toBe(true)
  })

  it('knows the status an error from a REST client keeps', () => {
    expect(isOwnerRefusal({ code: 'NODE_ROUTE_NOT_PERMITTED', status: 403 })).toBe(true)
    expect(isOwnerRefusal({ code: 'NODE_CREDENTIAL_REQUIRED', status: 401 })).toBe(true)
  })

  it('does not take any other refusal, an unreachable node or a non-error for an owner refusal', () => {
    expect(isOwnerRefusal({ graphQLErrors: [{ extensions: { code: 'APPLICATION_BUSY' } }] })).toBe(false)
    expect(isOwnerRefusal({ networkError: { statusCode: 500 } })).toBe(false)
    expect(isOwnerRefusal({ code: 'APPLICATION_PACKAGE_REFUSED', status: 400 })).toBe(false)
    expect(isOwnerRefusal({ code: 'NODE_UNREACHABLE', status: null })).toBe(false)
    expect(isOwnerRefusal(new Error('boom'))).toBe(false)
    expect(isOwnerRefusal(null)).toBe(false)
  })
})
