// Test-only preload (not product code): makes the devkit act like a desktop's own client for the test node, by attaching the
// test node's launch owner credential to loopback requests (the devkit has no credential option; the node access model needs one).
// The credential is read from the file named by AB45_CREDENTIAL_FILE and is never printed.
import fs from 'node:fs';
const { attachOwnerCredentialToLoopback } = await import('/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/test-support/node-access/owner-credential-attachment.mjs');
attachOwnerCredentialToLoopback(fs.readFileSync(process.env.AB45_CREDENTIAL_FILE, 'utf8').trim());
