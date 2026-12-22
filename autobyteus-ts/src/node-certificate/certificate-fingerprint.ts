/**
 * The fingerprint of a node's certificate, and the address that names it: `https://…#cert-sha256=<fingerprint>`.
 * HTTP never sends the part after `#`, so it stays in the connecting node. It is not a secret.
 */
import { createHash } from 'node:crypto';

const PART = 'cert-sha256';
const NAMED = new RegExp(`^#${PART}=([A-Za-z0-9_-]{43})$`);

/** SHA-256 of a certificate's DER bytes, base64url (43 characters), as a vault access key carries it. */
export const certificateFingerprint = (der: Uint8Array): string => createHash('sha256').update(der).digest('base64url');

export const withCertificateFingerprint = (url: string, fingerprint: string): string => `${url}#${PART}=${fingerprint}`;

/**
 * The fingerprint an address names, or null when it names none. Throws for a part that is not complete, and for one on
 * an address that is not https: such an address must not be connected to as if it named no certificate.
 */
export const certificateFingerprintOf = (url: string): string | null => {
  const { protocol, hash } = new URL(url);
  if (!hash.startsWith(`#${PART}`)) return null;
  const fingerprint = NAMED.exec(hash)?.[1];
  if (!fingerprint) {
    throw new Error("The certificate fingerprint in this address is not complete. Copy the address again from the node's MCP Gateway page.");
  }
  if (protocol !== 'https:') {
    throw new Error("An address with a certificate fingerprint must use https. Copy the address again from the node's MCP Gateway page.");
  }
  return fingerprint;
};
