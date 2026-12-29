import { describe, expect, it } from 'vitest'
import type { VpnPhone, VpnPhones } from '~/types/vpnPhones'
import { vpnPhoneStep } from '../vpnPhoneStep'

/** autobyteus-951 UIS-003: what Phone Setup's VPN tab says, by the first row that is true for any phone. */

const phone = (device: string, state: VpnPhone['state'], paired = false): VpnPhone => ({ device, name: device, state, paired })
const answer = (phones: VpnPhone[], over: Partial<VpnPhones> = {}): VpnPhones =>
  ({ server: { name: 'Home Mac', here: true, port: 51820 }, outdated: false, phones, ...over })
const step = (input: VpnPhones) => {
  const { kind, phones } = vpnPhoneStep(input)
  return [kind, phones.map((entry) => entry.device)]
}

describe('vpnPhoneStep', () => {
  it('asks to update an old extension before anything else, and sends a joined computer to the VPN\'s server', () => {
    expect(step(answer([phone('a', 'connected')], { outdated: true }))).toEqual(['outdated', []])
    expect(step(answer([], { server: { name: 'Office PC', here: false, port: 51820 } }))).toEqual(['elsewhere', []])
  })

  it('names the phones of the first state that needs something, one at a time for a new code', () => {
    const mixed = [phone('off', 'away', true), phone('old1', 'old', true), phone('old2', 'old'), phone('wait', 'connected'), phone('ok', 'connected', true)]
    expect(step(answer(mixed))).toEqual(['app', ['wait']])
    expect(step(answer(mixed.filter((entry) => entry.device !== 'wait')))).toEqual(['code', ['old1']])
    expect(step(answer([phone('off', 'away', true), phone('never', 'away'), phone('ok', 'connected', true)]))).toEqual(['off', ['off', 'never']])
    expect(step(answer([phone('ok', 'connected', true), phone('ok2', 'connected', true)]))).toEqual(['connected', ['ok', 'ok2']])
    expect(step(answer([]))).toEqual(['none', []])
  })
})
