/** IPv4 addresses and ranges. Imports nothing, so anything may use it. */

/** The four octets of a dotted IPv4 address, or `null` for anything else. */
export const parseIpv4 = (host: string): number[] | null => {
  const parts = host.split('.')
  if (parts.length !== 4 || !parts.every((part) => /^\d{1,3}$/.test(part))) return null
  const octets = parts.map(Number)
  return octets.every((octet) => octet <= 255) ? octets : null
}

const numberOf = (address: string): number | null => {
  const octets = parseIpv4(address)
  return octets ? (((octets[0]! << 24) >>> 0) + (octets[1]! << 16) + (octets[2]! << 8) + octets[3]!) >>> 0 : null
}

/** Whether the IPv4 address `host` lies in the CIDR range ("10.94.0.0/24"); `false` without a range. */
export const isInIpv4Range = (host: string, range: string | null | undefined): boolean => {
  const [base, bits] = String(range ?? '').split('/')
  const prefix = Number(bits)
  const address = numberOf(host)
  const network = numberOf(base ?? '')
  if (address === null || network === null || !bits || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0
  return ((address & mask) >>> 0) === ((network & mask) >>> 0)
}
