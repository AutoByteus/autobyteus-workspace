import { describe, expect, it } from 'vitest'
import type { NodeEndpoints } from '~/types/node'
import { applicationComputerStreamUrl, buildApplicationHostTransport } from '../applicationHostTransport'

const endpoints = {
  graphqlHttp: 'http://127.0.0.1:43123/graphql',
  graphqlWs: 'ws://127.0.0.1:43123/graphql',
  rest: 'http://127.0.0.1:43123/rest',
}

const PAGE_PATH = '/application-pages/app%20one/Xc1dummyPageToken0123456789abcdefghijklmnop'

describe('buildApplicationHostTransport', () => {
  it('puts the exact four-field v4 transport under the application page path', () => {
    expect(buildApplicationHostTransport(endpoints, PAGE_PATH)).toEqual({
      backendBaseUrl: `http://127.0.0.1:43123/rest${PAGE_PATH}/backend`,
      backendNotificationsUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/backend/notifications`,
      backendWebSocketBaseUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/backend/routes`,
      agentCommunicationWebSocketBaseUrl: `ws://127.0.0.1:43123/ws${PAGE_PATH}/agent-communication`,
    })
  })

  it('uses wss for an https node', () => {
    expect(buildApplicationHostTransport({ ...endpoints, rest: 'https://node.example/rest' }, PAGE_PATH).backendNotificationsUrl)
      .toBe(`wss://node.example/ws${PAGE_PATH}/backend/notifications`)
  })


  it('gives the host\'s own viewer a computer\'s stream under the same page path (autobyteus-986)', () => {
    const node = endpoints as NodeEndpoints
    expect(applicationComputerStreamUrl(node, PAGE_PATH, 'computer/1 a'))
      .toBe(`ws://127.0.0.1:43123/ws${PAGE_PATH}/computers/computer%2F1%20a/desktop`)
    expect(applicationComputerStreamUrl({ ...node, rest: 'https://node.example/rest/' }, PAGE_PATH, 'pc'))
      .toBe(`wss://node.example/ws${PAGE_PATH}/computers/pc/desktop`)
  })})
