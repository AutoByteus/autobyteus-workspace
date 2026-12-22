/**
 * A real TLS server in front of a plain HTTP server on loopback, for the certificate tests of this folder. It records
 * every byte it decrypts, so a test can prove that another computer received no request and no token. It can change its
 * certificate and drop its connections, as when another computer takes over an address.
 */
import { execFileSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { certificateFingerprint } from '../../../../src/node-certificate/certificate-fingerprint.js';

export type TestCertificate = Readonly<{ key: Buffer; cert: Buffer; fingerprint: string }>;

/** A new self-signed certificate, made with the `openssl` program; its files are removed again. */
export const testCertificate = (): TestCertificate => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'autobyteus-test-certificate-'));
  try {
    execFileSync('openssl', [
      'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2',
      '-keyout', path.join(folder, 'key.pem'), '-out', path.join(folder, 'cert.pem'), '-subj', '/CN=AutoByteus node',
    ], { stdio: 'ignore' });
    const cert = fs.readFileSync(path.join(folder, 'cert.pem'));
    return {
      key: fs.readFileSync(path.join(folder, 'key.pem')),
      cert,
      fingerprint: certificateFingerprint(new X509Certificate(cert).raw),
    };
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
};

export type TlsFront = Readonly<{
  origin: string;
  /** Everything received inside TLS since the front started, as text. */
  received: () => string;
  /** How many TLS connections completed their handshake. */
  connections: () => number;
  /** Ends every connection and answers the next ones with this certificate. */
  takeOver: (certificate: TestCertificate) => void;
  close: () => Promise<void>;
}>;

export const startTlsFront = async (upstreamPort: number, certificate: TestCertificate): Promise<TlsFront> => {
  const sockets = new Set<net.Socket>();
  const chunks: Buffer[] = [];
  let connections = 0;
  const keep = (socket: net.Socket): net.Socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    return socket;
  };
  const server = tls.createServer({ key: certificate.key, cert: certificate.cert }, (socket) => {
    connections++;
    keep(socket);
    const upstream = keep(net.connect(upstreamPort, '127.0.0.1'));
    socket.on('data', (chunk: Buffer) => chunks.push(chunk));
    socket.on('close', () => upstream.destroy());
    upstream.on('close', () => socket.destroy());
    socket.pipe(upstream);
    upstream.pipe(socket);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const dropAll = () => { for (const socket of sockets) socket.destroy(); };
  return {
    origin: `https://127.0.0.1:${(server.address() as net.AddressInfo).port}`,
    received: () => Buffer.concat(chunks).toString('utf8'),
    connections: () => connections,
    takeOver: (next) => {
      server.setSecureContext({ key: next.key, cert: next.cert });
      dropAll();
    },
    close: () => new Promise<void>((resolve) => {
      dropAll();
      server.close(() => resolve());
    }),
  };
};
