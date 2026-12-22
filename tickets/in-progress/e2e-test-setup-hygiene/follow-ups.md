# Follow-ups: e2e-test-setup-hygiene (autobyteus-151)

| ID | Found by | Problem | Evidence | Status |
| --- | --- | --- | --- | --- |
| FU-001 | Solution Designer | `standalone-error-termination-lifecycle` fails on `personal` | investigation-notes.md E10 | **taken into autobyteus-151** (REQ-006) |
| FU-002 | Solution Designer | `model-metadata-provenance-graphql` fails on `personal` | investigation-notes.md E11 | **taken into autobyteus-151** (REQ-007) |
| FU-003 | Solution Designer | On an AutoByteus image host, a built server a test starts still acts as an image node. Only `runtime-account-switch-restart-built-server` preloads `tests/setup/user-install-node.mjs`. `startBuiltTestServer` could preload it for every suite, and could refuse outside requests in the child the same way. Needs a look at the suites that want a real image node or the real network | `test-support/live-e2e/`; design-spec.md | open |
| FU-004 | Solution Designer | **Fails on `personal` when the server package is built.** `tests/architecture/build-release/server-package-contents.test.ts`: `npm pack --dry-run --json` prints 1,078,354 bytes, more than `spawnSync`'s default 1 MiB, so it is killed (`ENOBUFS`) and all 5 cases are skipped. Repair: a `maxBuffer` in `listPackedFiles` | `node -e` run of the same command in the built package; test `:20–28`. Recorded three times before: autobyteus-512 FU-003, autobyteus-910 FU-910-12, runtime-accounts-498 FU-006 | open; a one-line repair |
| FU-005 | Solution Designer | `tests/unit/computers/computer-kept.test.ts` and `computer-agent-kept.test.ts` have one case each that relies on folder permissions, so they fail when the tests run as root (this container). Also recorded in autobyteus-27 | evidence/SD-03 | open |
| FU-006 | Solution Designer | `tests/e2e/helpers/native-runtime-live-harness.ts` keeps its own local-host check; it could use `isLoopbackHost` | that file | open (small) |
| FU-007 | Solution Designer | `agy-native-image-multi-artifact-preview` E-002/E-004 (gate `RUN_AGY_FAILURE_E2E=1`) fails for a Team member on base, like the suites in FU-007 and FU-016 of `turn-failure-error-and-continue` | evidence/SD-03 | open |

## Proposed TESTING.md text (for the user's yes; not applied)

In "Server test isolation", as a new bullet after "Clean environment elsewhere":

> **No outside requests in E2E.** An E2E test process without a live gate reaches only this computer: `tests/setup/outside-requests.ts` refuses a `fetch` to any other host, names it, and fails the test file. Answer the request in the suite's stub, offline answers included. A host a suite reaches on purpose is named with `outsideRequests.allow`. A live gate is named `RUN_<name>`. Every server test process also sees an ordinary computer, not an AutoByteus image (`tests/setup/user-install-node.mjs`); a server process a suite starts gets the same with `--import`.
