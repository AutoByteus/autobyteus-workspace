// Preload for the devkit process in API/E2E (autobyteus-39 AC-006): the devkit's Studio mode has no credential option, and the
// node requires one on every request (node access model NA-1). Like the server test setup and the web probes do for their own
// processes, this attaches the owner credential to this process's requests to loopback nodes (`fetch` and `http.request`),
// below the devkit's own code. The credential comes from the environment of the test-owned instance and is never printed.
import { attachOwnerCredentialToLoopback } from '/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups/test-support/node-access/owner-credential-attachment.mjs';

const credential = String(process.env.A39_OWNER_CREDENTIAL ?? '').replace(/^Bearer /, '');
if (credential) attachOwnerCredentialToLoopback(credential);
