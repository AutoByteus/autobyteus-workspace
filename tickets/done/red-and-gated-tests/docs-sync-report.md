# Docs Sync Report · autobyteus-153 `red-and-gated-tests`

## Scope

- Ticket: autobyteus-153, repair the tests that fail on `personal`, including the gated ones
- Trigger: API/E2E Pass, API-REV-001
- Bootstrap base reference: `0b243f0d3e`; the branch moved to `d8efb41f67` and then `9705dc1c2d` before its first commit
- Integrated base reference used for docs sync: `origin/personal` `9705dc1c2d` (the branch is current)
- Post-integration verification reference: [DEL-01-integration.log](evidence/DEL-01-integration.log)

## Why Docs Were Updated

- Summary: the change itself corrects two module documents (design E2f). Delivery made no further edit.
- Why: both said the standalone application host runs no credential proxy. It does, unless its node is relayed. Delivery checked the new wording against `compositions/standalone-credential-proxy.ts`: the host sets the process relay access, and on a relayed node it gives `null` and sets nothing.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` | Stated the standalone host never sets the relay slot | `Updated` (in the change) | Matches the composition |
| `autobyteus-server-ts/docs/modules/deepseek_harness_runtime.md` | Stated the standalone host has no proxy and shows dsh unavailable | `Updated` (in the change) | Matches the composition and the suite's new expectation |
| `TESTING.md` | Names `startBuiltTestServer` and `builtServerLaunchEnvironment()` | `No change` | Both statements stay true. What the starters now add (an ordinary computer's node, no Prisma version check, the suite's own `NODE_OPTIONS` kept) is written in the two helpers' comments |
| `DESIGN.md` | Design rules | `No change` | Rule 12 not triggered; no production owner or convention changes |
| `RELEASE.md` | Release guide | `No change` | Nothing that is built or released changes |
| `TEST-CATALOG.md` | Test groups | `No change` | No test file added, removed or moved; catalog check passed |

A search of every `*.md` outside ticket folders for the changed helpers, fixtures and variables finds only the three `TESTING.md` lines that name the two starters and `initializeLiveServerVault()`. A second search for "the standalone host has no proxy" finds no statement left.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A built test server that acts as an image node on an image host | `builtTestServerProcessEnvironment` in `test-support/live-e2e/test-runtime-bootstrap.mjs`, used by both shared starters | The helpers' comments |
| Two local "is this host local" lists | `isLoopbackHost` in `test-support/node-access/owner-credential-attachment.mjs` | The helper |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`.
