// Signing the listing (autobyteus-46): the signature the node verifies, and a key that does not match the repository's public key.
// Run: node --test "tests/*.test.mjs"
import assert from 'node:assert/strict';
import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { signListing } from '../scripts/sign-listing.mjs';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pem = key => key.export({ type: 'pkcs8', format: 'pem' }).toString();
const publicPem = key => key.export({ type: 'spki', format: 'pem' }).toString();
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sign-listing-test-'));
test.after(() => fs.rmSync(work, { recursive: true, force: true }));

test('the signature is base64 Ed25519 over the exact bytes and verifies with the public key', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const bytes = Buffer.from('{\n  "applications": []\n}\n');
  const signature = signListing({ listingBytes: bytes, privateKeyPem: pem(privateKey), publicKeyPem: publicPem(publicKey) });
  assert.equal(verify(null, bytes, publicKey, Buffer.from(signature, 'base64')), true);
  const changed = Buffer.from(bytes);
  changed[3] ^= 1;
  assert.equal(verify(null, changed, publicKey, Buffer.from(signature, 'base64')), false);
});

test('a signing key that does not match the repository public key fails before anything is written', () => {
  const secret = generateKeyPairSync('ed25519');
  const other = generateKeyPairSync('ed25519');
  assert.throws(() => signListing({ listingBytes: Buffer.from('{}'), privateKeyPem: pem(secret.privateKey), publicKeyPem: publicPem(other.publicKey) }), /does not match the public key of this repository/);
});

test('a key that is not Ed25519 is refused', () => {
  const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const ed = generateKeyPairSync('ed25519');
  assert.throws(() => signListing({ listingBytes: Buffer.from('{}'), privateKeyPem: pem(rsa.privateKey), publicKeyPem: publicPem(ed.publicKey) }), /not an Ed25519 key/);
});

test('the command reads the key from the environment, writes the pair of assets and never prints the key', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const listing = path.join(work, 'applications-listing.json');
  const publicFile = path.join(work, 'listing-public-key.pem');
  const out = path.join(work, 'out');
  fs.writeFileSync(listing, '{ "applications": [] }\n');
  fs.writeFileSync(publicFile, publicPem(publicKey));
  const secretPem = pem(privateKey);
  const result = spawnSync(process.execPath, [path.join(repository, 'scripts', 'sign-listing.mjs'), '--listing', listing, '--public-key', publicFile, '--out', out],
    { env: { PATH: process.env.PATH, APPLICATIONS_LISTING_SIGNING_KEY: secretPem }, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const body = secretPem.split('\n').filter(line => line && !line.includes('-----'))[0];
  assert.ok(!result.stdout.includes(body) && !result.stderr.includes(body), 'the key is never printed');
  const signed = fs.readFileSync(path.join(out, 'applications-listing.json'));
  assert.deepEqual(signed, fs.readFileSync(listing), 'the exact bytes are copied');
  const signature = Buffer.from(fs.readFileSync(path.join(out, 'applications-listing.json.sig'), 'utf8'), 'base64');
  assert.equal(verify(null, signed, publicKey, signature), true);
});

test('without the key in the environment the command stops', () => {
  const result = spawnSync(process.execPath, [path.join(repository, 'scripts', 'sign-listing.mjs'), '--out', path.join(work, 'none')], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /APPLICATIONS_LISTING_SIGNING_KEY is not set/);
});

test('listing-public-key.pem, once the founder setup has written it, is an Ed25519 public key', { skip: !fs.existsSync(path.join(repository, 'listing-public-key.pem')) }, () => {
  const key = createPublicKey(fs.readFileSync(path.join(repository, 'listing-public-key.pem')));
  assert.equal(key.asymmetricKeyType, 'ed25519');
});
