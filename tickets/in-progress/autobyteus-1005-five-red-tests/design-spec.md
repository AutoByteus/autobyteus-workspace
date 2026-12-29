# Design Spec: autobyteus-1005

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (D5 revised after IMP-F01)
- Approved requirements baseline: SR-001, approved by the Solution Designer within the direction (user informed, 2026-12-29)
- Behavior-defining supplements: None
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-29): `references/design-principles.md`; the project's `DESIGN.md` and `TESTING.md`
- Conflicts between project and general principles: None

## Current-State Read

Five checks, each with its own small cause; the evidence is in the investigation notes, per item. In every case the product behaves as intended, except for two missing translations. Three tests and the live harness fell behind product changes (965, `deafd36340`, 688, 623).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: six files, about 30 changed lines: three test files, one test harness, two text catalogs; plus one line in the design-case record.
- Architectural risk: `Low`
- Risk rationale: no production logic, contract, stored data, security, concurrency or deployment change. D4 and D5 were prototyped and passed (INV-06, INV-11, INV-12), and the server type gate passes with D5 (INV-13).
- Escalation trigger: a fix that needs a change in production code, or a weaker assertion.

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Harness run without a vault | INV-04, INV-11 | The harness's database is never bound; binding it through the existing helper repairs `serper.search` | D5 | None |
| Harness run with a sharing node | INV-10, INV-12 | Unaffected by the binding | D5 | None |
| Server type gate | IMP-05, INV-13 | A bare `repository_prisma` import does not resolve from `test-support/` (12 to 13 errors); with the helper the gate passes | D5 | None |
| LIVE-CF-003 | INV-05, INV-06 | The member's own stream carries the reply | D4 | None |
| Web and unit runs | INV-01, INV-02 | Exact differences | D1 to D3 | None |

## Intended Change

- **D1 (UC-001):** `expectTeamOrder` expects `'Tools'` after `Members (n)`. The exact-order comparison stays.
- **D2 (UC-002):** add both settings to the en and zh-CN catalogs, at the server's place in the list. Texts below.
- **D3 (UC-003):** the fake 503 answer is a real `Response` with a body. The test keeps its message check and adds that the body text is not in the error.
- **D4 (UC-004):** LIVE-CF-003 opens the member's own stream next to the Team's stream, still sends on the Team's stream, and waits on the member's. All assertions stay.
- **D5 (UC-005):** the harness binds the run's database with the existing test helper `useMigratedTestDatabase` before it opens its vault, and calls the release function the helper returns on close.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005; the six files under Target File Mapping, and the record of this design mistake in `docs/design-cases.md`, Case 44 (written with this revision).
- Derived consumers: N/A.
- Deliberately left alone: `context-file-storage-runtime.e2e.test.ts` (already green), the settings catalog test, all production logic, `run-live-e2e.mjs`, `DESIGN.md`, `TESTING.md` and `RELEASE.md` (no project rule changes).
- Follow-ups: FU-001, FU-002.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Spec -> team page -> section list differs (INV-01) | Same, list agrees | DS-001 |
| UC-002 | Changed | Settings page -> catalog has no entry -> server's English | Settings page -> catalog entry in the user's language | DS-002 |
| UC-003 | Changed | Probe -> 503 -> reading the body throws in the fake (INV-02) | Probe -> 503 -> body read -> status-only error | DS-003 |
| UC-004 | Changed | Test -> Team stream -> member runs -> test listens on the Team stream (INV-05) | Test -> Team stream -> member runs -> member stream -> test | DS-004 |
| UC-005 | Changed | Harness -> own vault -> database not bound -> error (INV-04) | Harness -> bind database -> own vault -> status | DS-005 |
| UC-006 | Passing through | Harness -> sharing node -> status (INV-10) | Same as current | DS-005 |
| UC-007 | Passing through | Test -> member stream -> pass (INV-03) | Same as current | DS-004 |

## Relevant Supplemental Task Artifacts

`evidence/INV-prototype.patch`: D4 as prototyped (its D5 part is superseded). `evidence/INV-prototype-d5-helper.patch`: D5. Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (tests and harness)
- Current design issue found: `No`
- Structural triggers: none fire. Plausible ones ruled out: duplicated coordination (the helper is the one owner of rebinding `repository_prisma` in an in-process test; the harness uses it, as `tests/e2e/helpers/test-keyrings.ts:20` does); a wrong boundary (the harness already owns opening and closing its config and vault).
- Deliberate deviations: None
- Root cause classification: `Local Implementation Defect`
- Refactor needed now: `No`
- Evidence: investigation notes, per item
- Intentional deferrals and residual risk: None. `live-e2e-harness.ts` is a 1,376-line test-support file; this change adds about three lines and does not split it.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

`Not Affected`: no stored or exchanged shape changes.

## Persisted Data / State Transition Decision

`Not Affected`: the harness opens the run's own disposable database, already migrated by the run's server.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | - | Spec | Section list | `AgentTeamDetail.vue` | Order is the check |
| DS-002 | Primary | UC-002 | - | Settings page | Text shown | Localization catalogs | User-visible |
| DS-003 | Primary | UC-003 | - | Probe | Error | Endpoint discovery | Error text is private-safe |
| DS-004 | Primary | UC-004, UC-007 | - | Test's message | Member's reply | Member's agent stream | The reply's one home since 688 |
| DS-005 | Primary | UC-005, UC-006 | - | `run-live-e2e.mjs` | Preflight rows | `LiveE2eHarness` | Vault source |

DS-004: `Test -> Team stream (command) -> member run -> agy -> member stream -> Test`
DS-005: `run-live-e2e.mjs -> test server -> LiveE2eHarness.open -> bind database -> open vault -> preflight -> close vault -> unbind database`

## Ownership Map

```text
LiveE2eHarness (test-support/live-e2e/live-e2e-harness.ts; existing, modified)
- Decides: which config and vault source the harness's worker uses
- Holds or writes: Now: owner credential, config, vault. After: also the function that releases the worker's database binding
- Creates / Starts / Publishes to: none
- Used by: DS-005, every step in the worker
- Does not own: the server's own database binding (server-runtime.ts:149); how a test worker binds and
  restores its database (tests/helpers/migrated-test-database.ts)
```

Overlap check: pass 1 (SR-002) wrongly found nothing shared: a binding of its own in the harness would have repeated `useMigratedTestDatabase`. Pass 2: one owner, the helper; the harness calls it. The server binds its own process.

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `live-e2e-harness.ts` | `useMigratedTestDatabase` in `autobyteus-server-ts/tests/helpers/migrated-test-database.ts` | DS-005 | Allowed; the harness already imports test helpers and server source by path |
| `test-support/` files | `repository_prisma` directly | - | Forbidden: only the server package depends on it, so it does not type-check from there |
| `agy-context-files-live.e2e.test.ts` | `memberStreamPath` in `tests/e2e/helpers/agent-stream-frames.ts` | DS-004 | Allowed |
| The harness | `process.env.DATABASE_URL` as the way to bind | - | Forbidden: the harness removes ambient URLs on purpose |

New interfaces: None. The Interface, subsystem, folder and shared-structure sections of the template are N/A: nothing new is created.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `autobyteus-web/pages/__tests__/team-org-definitions/org-definition-navigation.spec.ts` | Modify | D1 |
| `autobyteus-web/localization/messages/en/serverSettingDescriptions.ts` | Modify | D2 |
| `autobyteus-web/localization/messages/zh-CN/serverSettingDescriptions.ts` | Modify | D2 |
| `autobyteus-ts/tests/unit/llm/openai-compatible-endpoint-discovery.test.ts` | Modify | D3 |
| `autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-context-files-live.e2e.test.ts` | Modify | D4 |
| `test-support/live-e2e/live-e2e-harness.ts` | Modify | D5 |
| `autobyteus-web/tests/integration/settings/server-setting-descriptions-catalog.integration.test.ts` | Keep | Judges D2 |
| `autobyteus-server-ts/tests/e2e/runtime/context-files/context-file-storage-runtime.e2e.test.ts` | Keep | UC-007 |
| `autobyteus-server-ts/tests/e2e/helpers/agent-stream-frames.ts` | Keep | Member stream address |
| `autobyteus-server-ts/tests/helpers/migrated-test-database.ts` | Keep | Binds and restores a test worker's database (D5) |
| `docs/design-cases.md` | Modify (done, SR-003) | Case 44 names this ticket |

## Legacy Removal, Decommission And Compatibility

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| `turn`'s `agentRunId` parameter and its filter in `agy-context-files-live.e2e.test.ts` | Dead after D4: every caller passes `null`, since each stream carries one agent | Nothing; drop the argument in the three calls |

Compatibility paths kept: None. Considered and rejected: accepting either the Team's or the member's stream in LIVE-CF-003; a section list that ignores unknown headings.

## Concrete Examples

D2, English (equal to the server's text) and Chinese:

| Setting, and its place | en | zh-CN |
| --- | --- | --- |
| `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`, next to `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` | Time the Model Router may take per request, in whole minutes (1–30). Default: 10. Set on Settings → Model Routing. | 模型路由器每个请求最多可用的时间，以整分钟计（1–30）。默认：10。在“设置 → 模型路由”中设置。 |
| `OWNER_RUN_NETWORK_VISIBLE`, after `PRIVATE_NETWORK_VISIBLE` | Visible on my private network, for a network you run yourself (AutoByteus VPN): only devices you added are on it. Defaults to on. | 在我的私有网络中可见，适用于你自己运行的网络（AutoByteus VPN）：其中只有你添加的设备。默认开启。 |

The comment above the visibility entries in both files says "the two visibility switches"; add that `OWNER_RUN_NETWORK_VISIBLE` is the private-network switch for a network the user runs (autobyteus-945).

D5, in `open()` after the database-target check and before `initializeLiveServerVault`:

```ts
const releaseDatabase = await useMigratedTestDatabase(databaseLocation);
```

`open()` keeps `releaseDatabase` on the harness. `close()` calls it after `resetSecretVaultRuntimeForTests()`, where `shutdownPrisma()` stood. The whole edit, on `31d9ebd977`, is `evidence/INV-prototype-d5-helper.patch`.

The helper copies the shared test database only when no file exists at the location. Here the run's server has already made and migrated it, so the helper only binds. On release it binds the worker back to its shared test database, whose address `withoutAmbientTestDatabaseUrls` has restored by then.

## Change Sequence

D1 to D5 are independent; any order.

## Key Tradeoffs

The harness could ask the server for the `serper` key's status over GraphQL, as the other scenarios do. Rejected: its live calls resolve real keys through its own vault, which would still not open without a test vault.

A second helper that only binds, or `repository_prisma` as a root dependency, was rejected: the existing helper does this job and is typed.

## Risks

LIVE-CF-003 depends on a real model's reading of a picture. That is so today and is not changed.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002 | Pass | English compared with the server's text |
| UC-003 | Pass | 503 is not a refused key, so the error stays the status message |
| UC-004 | Pass | `turn`'s filter became dead; removed in this change |
| UC-005 | Fixed | IMP-F01: the direct import did not type-check, and the helper already existed. Close order: vault first, then the database |
| UC-006 | Pass | Binding is unused there and harmless (INV-12) |
| UC-007 | Pass | - |
| Overlap, dependencies, inventory | Fixed | D5's dependency moved to the helper (SR-003) |

## Guidance For Implementation

- D1 to D4 are done in `31d9ebd977` and unchanged. For D5 apply `evidence/INV-prototype-d5-helper.patch` on top; the D5 part of `INV-prototype.patch` is superseded.
- FU-003 is not part of this ticket: leave the two other mocks as they are.
- Reproductions that must turn green: the commands of AC-001 to AC-005.
- Checks to add to those: the three `live-e2e-*` unit tests in `autobyteus-server-ts/tests/unit/secret-management/others/`, and the web, server and `autobyteus-ts` typechecks.
- Keys: never read or print one. AC-005 and AC-006 need none.
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build output: do not commit them.
