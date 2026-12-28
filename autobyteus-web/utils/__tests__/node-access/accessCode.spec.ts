import { describe, expect, it } from 'vitest'
import { accessCodeAddresses, checkAccessCode, looksLikeAccessCode, readAccessCode } from '~/utils/accessCode'

/** autobyteus-661 pairing-contract §6, REQ-021: the app reads an access code strictly and checks it before connecting. */
const NODE = 'srv_F0mCFWqMNmwB5f9W3917w5cqCt0Hq9FA'
const fields = { nodeId: NODE, address: '100.88.1.2:8001', setupCode: 'made-up-setup-code', expiresAt: '2026-11-30T10:30:00.000Z' }
const encode = (value: unknown): string => `abps_${Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')}`
const NOW = new Date('2026-11-30T10:00:00.000Z')
const read = { ...fields, otherAddresses: [] }

describe('accessCode', () => {
  it('reads the fields of a code the node printed, with whitespace around it', () => {
    expect(readAccessCode(`  ${encode(fields)}\n`)).toEqual({ ok: true, fields: read })
    expect(readAccessCode(encode({ ...fields, address: '[fd7a:115c:a1e0::1]:8000' }))).toMatchObject({ ok: true })
    expect(looksLikeAccessCode(encode(fields))).toBe(true)
    expect(looksLikeAccessCode('a-bare-setup-code')).toBe(false)
  })

  it('malformed: not a code, cut short, not JSON, or a field missing or wrong', () => {
    const code = encode(fields)
    for (const text of ['', 'abps_', 'a-bare-setup-code', code.slice(0, 30), `${code}!`, `abps_${Buffer.from('not json').toString('base64url')}`,
      encode({ ...fields, nodeId: 'node-1' }), encode({ ...fields, address: 'http://100.88.1.2:8001' }), encode({ ...fields, address: '100.88.1.2' }),
      encode({ ...fields, setupCode: '' }), encode({ ...fields, expiresAt: 'soon' }), encode([fields])]) {
      expect(readAccessCode(text), text).toEqual({ ok: false, reason: 'malformed' })
    }
  })

  it('autobyteus-944 REQ-005 names the default address first, then the other ones; anything else in their place is malformed', () => {
    const otherAddresses = ['192.0.2.10:29695', '[fd00::5]:29695']
    const reading = readAccessCode(encode({ ...fields, otherAddresses }))
    expect(reading).toEqual({ ok: true, fields: { ...fields, otherAddresses } })
    expect(reading.ok && accessCodeAddresses(reading.fields)).toEqual(['100.88.1.2:8001', ...otherAddresses])
    const nine = Array.from({ length: 9 }, (_, n) => `192.0.2.${n + 1}:29695`)
    expect(readAccessCode(encode({ ...fields, otherAddresses: nine.slice(0, 8) }))).toMatchObject({ ok: true })
    for (const wrong of [nine, '192.0.2.10:29695', null, [null], ['http://192.0.2.10:29695'], ['192.0.2.10'], [8001]]) {
      expect(readAccessCode(encode({ ...fields, otherAddresses: wrong })), JSON.stringify(wrong)).toEqual({ ok: false, reason: 'malformed' })
    }
  })

  it('expired before connecting; another node', () => {
    const code = encode(fields)
    expect(checkAccessCode(code, { now: NOW })).toEqual({ ok: true, fields: read })
    expect(checkAccessCode(code, { now: new Date('2026-11-30T10:30:00.000Z') })).toEqual({ ok: false, reason: 'expired' })
    expect(checkAccessCode(code, { now: NOW, forNodeId: 'srv_anotherNodeXXXXXXXX' })).toEqual({ ok: false, reason: 'anotherNode' })
    expect(checkAccessCode(code, { now: NOW, forNodeId: NODE })).toMatchObject({ ok: true })
    expect(checkAccessCode(code, { now: NOW, forNodeId: null })).toMatchObject({ ok: true })
  })
})
