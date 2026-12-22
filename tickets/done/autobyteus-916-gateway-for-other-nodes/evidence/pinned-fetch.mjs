// Prototype: fetch that accepts only the certificate named in the address (#cert-sha256=…), checked before any byte of the request is sent.
import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { connect } from 'node:tls';
import { Agent, fetch as undiciFetch } from 'undici';

export const pinnedFetchFor = (url) => {
  const fingerprint = /^#cert-sha256=([\w-]{43})$/.exec(url.hash)?.[1];
  if (!fingerprint) return undefined;
  const dispatcher = new Agent({
    connect: ({ hostname, port }, callback) => {
      const host = hostname.replace(/^\[|\]$/g, '');
      const socket = connect({ host, port: Number(port || 443), servername: isIP(host) ? undefined : host, rejectUnauthorized: false, ALPNProtocols: ['http/1.1'] });
      let done = false;
      const finish = (error) => { if (done) return; done = true; if (error) { socket.destroy(); callback(error, null); } else callback(null, socket); };
      socket.once('error', finish);
      socket.once('secureConnect', () => {
        const raw = socket.getPeerCertificate()?.raw;
        finish(raw && createHash('sha256').update(raw).digest('base64url') === fingerprint ? null : new Error('WRONG_NODE'));
      });
    },
  });
  return { fetch: (input, init) => undiciFetch(input, { ...init, dispatcher }), close: () => dispatcher.close() };
};
