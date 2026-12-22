// Second form of pinned-fetch.mjs, used by the design: undici's own connector (its timeouts and keep-alive), then the certificate check.
import { createHash } from 'node:crypto';
import { Agent, buildConnector, fetch as undiciFetch } from 'undici';
export const pinnedFetchFor = (url) => {
  const fingerprint = /^#cert-sha256=([\w-]{43})$/.exec(url.hash)?.[1];
  const connect = buildConnector({ rejectUnauthorized: false, maxCachedSessions: 0 });
  const dispatcher = new Agent({ connect: (options, callback) => connect(options, (error, socket) => {
    if (error) return callback(error, null);
    const raw = socket.getPeerCertificate?.()?.raw;
    if (raw && createHash('sha256').update(raw).digest('base64url') === fingerprint) return callback(null, socket);
    socket.destroy(); callback(new Error('WRONG_NODE'), null);
  }) });
  return { fetch: (input, init) => undiciFetch(input, { ...init, dispatcher }), close: () => dispatcher.close() };
};
