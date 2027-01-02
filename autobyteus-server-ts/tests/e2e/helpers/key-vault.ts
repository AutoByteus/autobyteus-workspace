import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { KeyringSummary } from 'autobyteus-ts/secrets/shared-vault-messages.js';
import { testVaultAccessKeyPath } from 'autobyteus-ts/secrets/test-shared-vault.js';
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from '../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';

// The built test server attaches this process's launch credential for this origin.
export async function vaultRequest<T>(url: string, route: string, method = 'GET', body?: object, status = 200): Promise<T> {
  const response = await fetch(url + '/rest/vault' + route, {
    method,
    ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  const result = await response.json() as T;
  if (response.status !== status) {
    // No bodies in failures: one kind of answer contains a one-time credential.
    throw new Error(method + ' ' + route + ': expected ' + status + ', got ' + response.status +
      ' (' + ((result as { code?: string })?.code ?? 'no code') + ')');
  }
  return result;
}

export const addKey = (url: string, ring: string, value: string, label = 'Test', facts: object = {}) =>
  vaultRequest<KeyringSummary>(url, '/keyrings/' + ring + '/organizations', 'POST', { label, value, ...facts }, 201);

/** A built sharing node and a private test client HOME. Never write into the caller's home. */
export async function startSharingFixture(keys: Record<string, string>) {
  const runtimeRoot = path.join(testRuntimeRoot, 'sharing-' + randomUUID());
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-keys-'));
  let node: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  const close = async () => {
    try {
      await node?.stop();
    } finally {
      fs.rmSync(home, { recursive: true, force: true });
      await removeOwnedTestRuntime(runtimeRoot);
    }
  };
  try {
    node = await startBuiltTestServer({ runtimeRoot });
    const url = node.serverUrl;
    for (const [ring, value] of Object.entries(keys)) await addKey(url, ring, value);
    const before = await vaultRequest<{ sharing: boolean }>(url, '/sharing');
    if (before.sharing !== false) throw new Error('New node did not start with sharing off');
    await vaultRequest(url, '/sharing', 'PUT', { sharing: true });
    const grant = await vaultRequest<{ accessKey: string; record: { id: string } }>(
      url, '/sharing/access-keys', 'POST', { name: 'Access key 1' }, 201);
    const file = testVaultAccessKeyPath(home);
    fs.mkdirSync(path.dirname(file), { mode: 0o700 });
    fs.writeFileSync(file, grant.accessKey, { mode: 0o600, flag: 'wx' });
    const port = node.port;
    const pause = async () => {
      await node?.stop();
      node = undefined;
    };
    const resume = async () => {
      if (node) throw new Error('Already running');
      node = await startBuiltTestServer({ runtimeRoot, port });
    };
    return { pause, resume, url, address: url.replace('http:', 'https:'), home, file, grantId: grant.record.id, close };
  } catch (error) {
    await close();
    throw error;
  }
}
