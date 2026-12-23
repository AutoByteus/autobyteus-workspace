# Implementation Handoff · autobyteus-151 · e2e-test-setup-hygiene

In progress. The Test Impact Plan is written before the code change (TESTING.md).

## Test Impact Plan

Written on `40f98784c6`, before applying `evidence/SD-05-revised.diff`.

**What the change touches:** the shared server test setup (`vitest.config.ts` `setupFiles` and two new setup files), one new helper, the e2e vault helper, one exported check in `test-support/`, the suites that repeat the setup, two failing suites, one new unit test. No `src/` file.

**Picked groups**

| Pick | Why |
| --- | --- |
| Every group with server tests: unit, integration and e2e layers | `setupFiles` runs before every server test file. That is a shared test bootstrap, so a narrower pick cannot bound it (TESTING.md, "Expand only for a stated reason"; catalog rule 7) |
| `others` | Every ticket |

**Unaffected**

| Area | Reason |
| --- | --- |
| Web unit groups and browser probes | No web file or server source changes, and web tests use their own config. The probes import `owner-credential-attachment.mjs`, where `isLoopbackHost` only names the condition that was inline |
| `autobyteus-ts` and stream contract groups | No change there, and their own Vitest config |
| Phone, iOS, Android, desktop shell, build and release | No source or build input changes |

**Search** (all tracked tests, gated files included), for every removed, renamed or added name: `user-install-node-facts` / `withUserInstallNodeFacts`, `initializeTestKeyrings`, `openFixtureKeyrings`, `captureTestVaultSelection`, `LOOPBACK_HOSTS`, `agent-runtime-node-policy`, `system-level`. Every user of the removed names is in the diff. The other users of `openFixtureKeyrings` are inside the e2e layer above. `test-support/test-vault` keeps its own users of `captureTestVaultSelection`.

**Test decisions**

| Tests | Decision |
| --- | --- |
| The suites in the diff | Update: setup only, assertions unchanged |
| `tests/unit/setup/outside-request-guard.test.ts` | Add (`others` group folder) |
| `tests/helpers/user-install-node-facts.ts` | Remove: the shared setup replaces it (a helper, not a test) |
| All other tests | Keep |

**Run plan**

| Check | Plan |
| --- | --- |
| All e2e files, without gates | Reuse the designer's run (SD-03). It ran SD-01, whose setup files are the same as SD-05's, on `85b4d80282`; the base moved to `5167648835` with documents only |
| Server unit suite | Reuse SD-03, same reason |
| Vault helper users, scripted gates, touched suites on SD-05 | Reuse SD-04, AR-02 and the reviewer's Design Walk (ARCH-REV-002) |
| Server integration suite | **Run.** The image-marker setup also runs before integration files, and neither the designer nor the reviewer ran them |
| `others` group on the committed tree (includes `tracked-imports` and the new unit test) | Run |
| AC-001 | Run |
| Both typechecks, test catalog, licensing, artifact hygiene, secrets, web guards, module cycles | Run |

The reuse holds only if the applied tree equals SD-05; that is checked first.

**Will not be run:** live suites; `github-credential-proxy-runtime-shells` (needs the test vault and real GitHub); `grok-build-real-versions` (downloads real CLIs; only a comment changes).
