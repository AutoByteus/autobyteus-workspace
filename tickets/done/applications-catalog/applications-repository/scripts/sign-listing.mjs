#!/usr/bin/env node
// Signs applications-listing.json with the applications listing signing key and proves the signature with the public key
// (autobyteus-46, design-spec C-1). Node 22; no other dependency.
//
//   APPLICATIONS_LISTING_SIGNING_KEY="$(cat key.pem)" \
//     node scripts/sign-listing.mjs [--listing applications-listing.json] [--public-key listing-public-key.pem] --out <folder>
//
// Writes <folder>/applications-listing.json (the exact bytes that were signed) and <folder>/applications-listing.json.sig
// (base64 Ed25519 over those bytes), after proving that the signature verifies with the public key in this repository:
// a key that does not match it fails here, before anything is published. The private key is read from the environment,
// never from an argument, and never printed.
import { createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/** Signs the exact bytes; throws when the key is not Ed25519 or its signature does not verify with `publicKeyPem`. */
export const signListing = ({ listingBytes, privateKeyPem, publicKeyPem }) => {
  const privateKey = createPrivateKey(privateKeyPem);
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('the signing key is not an Ed25519 key');
  const signature = sign(null, listingBytes, privateKey);
  const publicKey = createPublicKey(publicKeyPem);
  if (publicKey.asymmetricKeyType !== 'ed25519') throw new Error('the public key is not an Ed25519 key');
  if (!verify(null, listingBytes, publicKey, signature)) throw new Error('the signing key does not match the public key of this repository');
  return signature.toString('base64');
};

const argument = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const listingFile = argument('listing', 'applications-listing.json');
  const publicKeyFile = argument('public-key', 'listing-public-key.pem');
  const out = argument('out');
  const privateKeyPem = process.env.APPLICATIONS_LISTING_SIGNING_KEY;
  try {
    if (!out) throw new Error('give --out <folder>');
    if (!privateKeyPem) throw new Error('APPLICATIONS_LISTING_SIGNING_KEY is not set');
    const listingBytes = fs.readFileSync(listingFile);
    const signature = signListing({ listingBytes, privateKeyPem, publicKeyPem: fs.readFileSync(publicKeyFile) });
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'applications-listing.json'), listingBytes);
    fs.writeFileSync(path.join(out, 'applications-listing.json.sig'), signature);
    console.log(`OK: ${listingFile} signed; the signature verifies with ${publicKeyFile}; written to ${out}`);
  } catch (error) {
    console.error(`STOPPED: ${error.message}`);
    process.exit(1);
  }
}
