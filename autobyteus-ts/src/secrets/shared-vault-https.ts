import { request } from 'node:http';
import { isIP } from 'node:net';
import { checkServerIdentity, connect } from 'node:tls';
import { certificateFingerprint } from '../node-certificate/certificate-fingerprint.js';
import type { VaultAccessKey } from './vault-access-key.js';

export type VaultConnectionFailure =
  | 'INVALID' | 'UNENCRYPTED' | 'KEY_INCOMPLETE' | 'WRONG_NODE' | 'UNREACHABLE' | 'REFUSED' | 'SHARING_OFF';

export class VaultRequestError extends Error {
  constructor(readonly reason: VaultConnectionFailure | 'KEY_REMOVED') {
    super(reason);
  }
}

export const vaultUrl = (address: string): URL => {
  let url: URL;
  try { url = new URL(address); } catch { throw new VaultRequestError('INVALID'); }
  if (url.protocol === 'http:') throw new VaultRequestError('UNENCRYPTED');
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || url.search || url.hash
      || !/^https:\/\//i.test(address)) throw new VaultRequestError('INVALID');
  return url;
};

export type SharedRequest = Readonly<{
  address: string;
  access: VaultAccessKey;
  name: string;
  fingerprintOnly: boolean;
  read?: { keyring: string; organizationId: string };
}>;

/** One socket, one deadline including DNS and handshake. Do not set agent:false: that opens a different socket. */
export const requestSharedVault = (input: SharedRequest): Promise<unknown> => {
  const url = vaultUrl(input.address);
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const port = Number(url.port || 443);
  const path = url.pathname.replace(/\/+$/, '') + '/rest/vault/shared/' + (input.read ? 'read' : 'keyrings');
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port, servername: isIP(host) ? undefined : host, rejectUnauthorized: false });
    const timer = setTimeout(() => fail(), 5_000);
    const close = () => { clearTimeout(timer); socket.destroy(); };
    const fail = (reason: VaultRequestError['reason'] = 'UNREACHABLE') => {
      close();
      reject(new VaultRequestError(reason));
    };
    socket.once('error', () => fail());
    socket.once('secureConnect', () => {
      const cert = socket.getPeerCertificate();
      if (!cert?.raw) return fail('WRONG_NODE');
      const pinned = certificateFingerprint(cert.raw) === input.access.fingerprint;
      if (!pinned && (input.fingerprintOnly || !socket.authorized || checkServerIdentity(host, cert))) {
        return fail('WRONG_NODE');
      }
      const req = request({
        host, port, path, method: input.read ? 'POST' : 'GET',
        createConnection: () => socket,
        headers: {
          authorization: 'Bearer ' + input.access.bearer.revealToTrustedConsumer(),
          'x-autobyteus-node-name': encodeURIComponent(input.name),
          ...(input.read ? { 'content-type': 'application/json' } : {}),
          connection: 'close',
        },
      }, response => {
        if (response.statusCode === 401) return fail('REFUSED');
        let size = 0;
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > 4 * 1024 * 1024) return fail();
          chunks.push(chunk);
        });
        response.once('error', () => fail());
        response.once('end', () => {
          close();
          try {
            const result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            if (response.statusCode === 200) resolve(result);
            else if (response.statusCode === 403 && result.code === 'VAULT_SHARING_OFF') fail('SHARING_OFF');
            else if (response.statusCode === 404 && result.code === 'VAULT_KEY_NOT_FOUND') fail('KEY_REMOVED');
            else fail();
          } catch { fail(); }
        });
      });
      req.once('error', () => fail());
      req.end(input.read ? JSON.stringify(input.read) : undefined);
    });
  });
};
