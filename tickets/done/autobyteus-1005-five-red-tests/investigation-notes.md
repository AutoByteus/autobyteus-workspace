# Investigation Notes: autobyteus-1005

## Investigation Meta

- Package identifier: `autobyteus-1005-five-red-tests`
- Request / ticket: autobyteus-1005 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests`, branch `codex/autobyteus-1005-five-red-tests`; mode `Git`
- Resolved base: `origin/personal` at `a76b79f826` (fetched again on 2026-12-29 before writing: unchanged); finalization target `origin/personal`
- Bootstrap result: done (dependencies installed, server built, `nuxt prepare` run); blocker: None
- Current solution revision ID: `SR-003`
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`, `handoff.md`; the project's `DESIGN.md` and `TESTING.md`
- Investigation status: Complete

## Initial Request And Clarifications

- Original request: the Task's five items, "exactly these five; nothing is added. Check each on current personal first."
- Constraints: real keys only through the test vault, never printed; do not weaken a check; no release without the user's word.
- Clarifications received: none. The merged Task autobyteus-829 also asks why the preflight's GraphQL request failed and since when; answered under item 5.

## Findings Per Item

Every item was run on the unchanged base first.

### 1. Team page navigation spec (UC-001)

- `autobyteus-web/pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts:110-114`: `expectTeamOrder` expects Description, Members, Instructions, Handoffs. The page shows Tools between Members and Instructions (`autobyteus-web/components/agentTeams/AgentTeamDetail.vue:60-66`, since `7a59f1ac58`, 965, 2026-12-26). Reproduced (INV-01).
- What the Tools section shows is already tested in `AgentTeamDetail.spec.ts:107-112`.
- 992: its branch `task/autobyteus-992` has draft requirements only, no code. They keep inspecting a team, with its Tools.

### 2. Settings descriptions (UC-002)

- The server registers `OWNER_RUN_NETWORK_VISIBLE` (`autobyteus-server-ts/src/services/server-settings-service.ts:174-177`, since `f4f354a970`, 945) and `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES` (`:247-252`). Neither has an entry in `autobyteus-web/localization/messages/{en,zh-CN}/serverSettingDescriptions.ts`. Reproduced (INV-01).
- Commit `bbd277e2f3` holds both texts for the time limit. Its English equals the server's current text (compared).
- `OWNER_RUN_NETWORK_VISIBLE` is the private-network switch while the network on is one the user runs himself (`autobyteus-server-ts/src/private-network/node-visibility.ts:3-7`).

### 3. Model discovery test (UC-003)

- `autobyteus-ts/src/llm/openai-compatible-endpoint-discovery.ts:235` reads `await response.text()` to tell a refused key. The test's fake, `({ ok: false, status: 503 }) as Response`, has no `text`, so the read throws and the catch reports another message. Reproduced (INV-02). The product is right; the fake is incomplete.

### 4. Team context files (UC-004, UC-007)

- `context-file-storage-runtime.e2e.test.ts`: already fixed by 204 (`2d7d8a4293`, 2026-12-27), which reads the member's own stream. All 4 cases pass (INV-03), the fourth one the Task gives to autobyteus-708 included.
- `agy-context-files-live.e2e.test.ts` LIVE-CF-003 still waits on `/ws/agent-team/<id>` (`:233-236`), where members' replies no longer arrive. Reproduced: timed out after 150 s (INV-05). Reading the member's own stream passes in 14 s with the same assertions (INV-06), which proves the cause.

### 5. Live preflight (UC-005, UC-006)

- **The named failure is fixed.** `TEST_GRAPHQL_REQUEST_FAILED` for all 16 lasted from 2026-11-08 (`9765d0dad8`, 437: each node request needs a credential, the harness's worker had none) to 2026-12-20 (`cf2bda28d2`, 779: `run-live-e2e.mjs` passes the owner credential and the harness attaches it). Established by reading the commits, not by running old revisions.
- **What is left:** without a test vault, 15 pass and `serper.search` fails with `SECRET_VAULT_UNAVAILABLE` (INV-04). The cause under it, seen with a temporary log line: "No Prisma datasource URL is configured".
- Why: since `1b7be45124` (623, 2026-12-02) `config.initialize()` no longer sets `DATABASE_URL`. The server binds its database itself (`autobyteus-server-ts/src/server-runtime.ts:149`); the harness, which removes the ambient URLs (`withoutAmbientTestDatabaseUrls`), was never given that step. So since 2026-12-02 the harness's own in-process vault can't open. Only `serper.search` reads that vault; the other scenarios ask the server over GraphQL, so they did not show it.
- With a test vault selected the vault is the sharing node, no database is used, and the base passes 16 of 16 (INV-10).
- The binding makes all 16 pass without a test vault (INV-07) and keeps 16 with one (INV-09), which proves the cause.

## Relevant Codebase And Technical Facts

| Path | Current Responsibility | Design Implication |
| --- | --- | --- |
| `test-support/live-e2e/live-e2e-harness.ts:1228-1257`, `:1371-1376` | Opens and closes the harness's config and vault in the test worker | Binding belongs between the database-target check and the vault; unbinding after the vault reset |
| `autobyteus-server-ts/tests/helpers/migrated-test-database.ts` | Binds `repository_prisma` to a config's own database, copying the shared test database only when no file exists there, and returns the function that binds back | Reuse in the harness. Corrected in SR-003: SR-002 said it always copies, which is wrong (`:17-20`) |
| `repository_prisma` | A dependency of `autobyteus-server-ts` only | Resolves in Vitest but not for TypeScript from `test-support/` (IMP-05) |
| `autobyteus-server-ts/tests/e2e/helpers/agent-stream-frames.ts:18` | `memberStreamPath`, the member stream's address | Reuse in LIVE-CF-003 |

Users of `LiveE2eHarness.open()`: `real-e2e-provider-capabilities.e2e.test.ts` and `real-e2e-compaction-quality.e2e.test.ts`. Unit tests of the harness: `tests/unit/secret-management/others/live-e2e-{harness,compaction-boundary,compaction-observation}.test.ts`.

## Structural And Payload Surface Inventory

- Payload surfaces: two entries in each of two localization catalogs.
- Structural surfaces: None. No API, persistence, security, concurrency, deployment or ownership change (confirmed absent).

## Runtime, Probe, Or Reproduction Findings

All in the ticket worktree on `a76b79f826`, 2026-12-29, unless the row names another commit.

| Evidence | Check | Result |
| --- | --- | --- |
| `evidence/INV-01-web-base.log` | Navigation spec and settings catalog test, base | Fail: 3 navigation tests, 1 catalog test |
| `evidence/INV-02-discovery-base.log` | Discovery unit test, base | Fail: 1 of 6 |
| `evidence/INV-03-context-files-base.log` | Context files e2e with its gate, base | Pass: 4 of 4 |
| `evidence/INV-04-preflight-run-database-base.log` | Preflight, no test vault, base | Fail: `serper.search`; 15 pass |
| `evidence/INV-05-agy-cf003-base.log` | LIVE-CF-003, base | Fail: timed out |
| `evidence/INV-06-agy-cf003-prototype.log` | LIVE-CF-003, prototype | Pass (001 and 002 were not selected, so not run) |
| `evidence/INV-07-preflight-prototype.log` | Preflight, no test vault, prototype | Pass: 16 of 16 |
| `evidence/INV-08-preflight-sharing-node-down.log` | Preflight, selected sharing node not answering, prototype | Pass: 16 of 16, every key "missing" (FU-001) |
| `evidence/INV-09-preflight-own-sharing-node-prototype.log` | Preflight, test-owned sharing node with invented keys, prototype | Pass: 16 of 16, both keys `configured` |
| `evidence/INV-10-preflight-own-sharing-node-base.log` | The same, base harness | Pass: 16 of 16 |
| `evidence/INV-11-preflight-helper.log` | Preflight, no test vault, D5 with the helper, on `31d9ebd977` | Pass: 16 of 16 |
| `evidence/INV-12-sharing-node-and-units-helper.log` | The sharing-node probe, and the unit tests in `tests/unit/secret-management/others`, same code | Pass: 16 of 16; 33 test cases in all |
| `evidence/INV-13-server-typecheck-helper.log` | The full server type gate, same code | Pass: 0 production errors, test files at the baseline of 712 |

- Commands: preflight `env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" node test-support/live-e2e/run-live-e2e.mjs --preflight` from the repository root, after `pnpm --filter autobyteus-server-ts build`. AC-006: copy `probes/preflight-own-sharing-node.probe.ts.txt` to `autobyteus-server-ts/tests/e2e/secret-management/secrets/zz-1005-probe.e2e.test.ts`, run it with vitest, remove it.
- Temporary diagnostics: one log line in `secret-vault-bootstrap.ts` to see the hidden cause of item 5; removed. The prototypes were reverted; `evidence/INV-prototype.patch` and `evidence/INV-prototype-d5-helper.patch` hold them.
- Not run: the web typecheck, LIVE-CF-001/002, real provider calls.

## Persisted Data And State Facts

Not affected.

## Product Design Request Context

Not stated; not applicable.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Related IDs | Status | Approval Applicability |
| --- | --- | --- | --- | --- | --- |
| `evidence/INV-*.log` | Solution Designer | Reproductions and prototype runs | AC-001 to AC-007 | Final | Evidence only |
| `evidence/INV-prototype.patch` | Solution Designer | Prototype of items 4b and 5; its item 5 part is superseded | AC-004 | Final | Evidence only |
| `evidence/INV-prototype-d5-helper.patch` | Solution Designer | D5 with the helper, on `31d9ebd977` | AC-005, AC-006 | Final | Evidence only |
| `probes/preflight-own-sharing-node.probe.ts.txt` | Solution Designer | AC-006 check | AC-006 | Final | Evidence only |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| R-1 | Risk | The real test sharing node does not run on this computer (FU-002) | AC-006 can't use real keys | DEC-003 | Accepted |

## Architecture Investigation Findings

Covered per item above: the causes, the owners and the exact lines.

## Notes For Architecture Design

The changes are in tests, the live test harness and two text catalogs. The shapes proven by the prototype are the starting point.
