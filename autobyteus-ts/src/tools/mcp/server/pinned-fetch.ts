/**
 * `fetch` for an address that names a node's certificate (`#cert-sha256=`). A node signs its own certificate, so the
 * public certificate rules are replaced by this one comparison: every new connection is checked after the TLS
 * handshake and before a byte of a request is written to it. A reused connection was checked when it opened.
 */
import type { TLSSocket } from 'node:tls';
import { Agent, buildConnector, fetch as undiciFetch, type RequestInit as UndiciRequestInit } from 'undici';
import { certificateFingerprint, certificateFingerprintOf } from '../../../node-certificate/certificate-fingerprint.js';

export class OtherNodeAnsweredError extends Error {
  constructor() {
    super("Another computer answered at this address. Copy the address again from the node's MCP Gateway page.");
    this.name = 'OtherNodeAnsweredError';
  }
}

export type PinnedFetch = Readonly<{
  fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
  /**
   * Ends the connections at once, a connect that is still pending included. The MCP transport is closed first and has
   * ended its requests by then.
   */
  close: () => Promise<void>;
}>;

/** The checked `fetch` for this address, or null when it names no certificate. Throws for a malformed part. */
export const pinnedFetchFor = (url: string): PinnedFetch | null => {
  const fingerprint = certificateFingerprintOf(url);
  if (fingerprint === null) return null;
  // `maxCachedSessions: 0`: every connection does a full handshake, so there is always a certificate to compare.
  const connect = buildConnector({ rejectUnauthorized: false, maxCachedSessions: 0 });
  const dispatcher = new Agent({
    connect: (options, callback) => connect(options, (error, socket) => {
      if (error) return callback(error, null);
      const certificate = (socket as TLSSocket).getPeerCertificate?.()?.raw;
      if (certificate && certificateFingerprint(certificate) === fingerprint) return callback(null, socket);
      socket!.destroy();
      callback(new OtherNodeAnsweredError(), null);
    }),
  });
  return {
    fetch: async (input, init) => {
      try {
        return await undiciFetch(input, { ...(init as UndiciRequestInit), dispatcher }) as unknown as Response;
      } catch (error) {
        // undici reports "fetch failed" around the reason; the reason is what the user needs to read.
        const cause = (error as Error).cause;
        throw cause instanceof OtherNodeAnsweredError ? cause : error;
      }
    },
    // `destroy`, not `close`: `close` waits for a pending connect, about 10 s when the other computer does not answer.
    close: () => dispatcher.destroy(),
  };
};
