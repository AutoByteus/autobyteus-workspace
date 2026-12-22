/** How a node's address carries its certificate fingerprint (autobyteus-916 AC-005, AC-006). */
import { describe, expect, it } from 'vitest';
import {
  certificateFingerprint,
  certificateFingerprintOf,
  withCertificateFingerprint,
} from '../../../src/node-certificate/certificate-fingerprint.js';

const fingerprint = certificateFingerprint(Buffer.from('a certificate'));
const gateway = 'https://192.168.2.158:29695/mcp/gateway';

describe('certificate fingerprint', () => {
  it('is the SHA-256 of the certificate bytes, 43 base64url characters', () => {
    expect(certificateFingerprint(Buffer.from('abc'))).toBe('ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
    expect(fingerprint).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('travels after # in an https address and is read back', () => {
    const address = withCertificateFingerprint(gateway, fingerprint);
    expect(address).toBe(`${gateway}#cert-sha256=${fingerprint}`);
    expect(certificateFingerprintOf(address)).toBe(fingerprint);
    expect(certificateFingerprintOf(`  ${address}\n`)).toBe(fingerprint);
  });

  it.each([gateway, 'http://127.0.0.1:29695/mcp/gateway', 'https://example.com/mcp#section'])(
    'is absent from an address that names none (%s)', (address) => {
      expect(certificateFingerprintOf(address)).toBeNull();
    });

  it.each([
    `${gateway}#cert-sha256=`,
    `${gateway}#cert-sha256=${fingerprint.slice(1)}`,
    `${gateway}#cert-sha256=${fingerprint}A`,
    `${gateway}#cert-sha256=${fingerprint.slice(1)}%`,
    `${gateway}#cert-sha256:${fingerprint}`,
    `${gateway}#cert-sha256=${fingerprint}&x=1`,
  ])('refuses an incomplete or altered part (%s)', (address) => {
    expect(() => certificateFingerprintOf(address)).toThrow(/fingerprint in this address is not complete/);
  });

  it('refuses the part on an address that is not https', () => {
    expect(() => certificateFingerprintOf(withCertificateFingerprint('http://192.168.2.158:29695/mcp/gateway', fingerprint)))
      .toThrow(/must use https/);
  });
});
