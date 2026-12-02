# Design Review Report — autobyteus-623: no test, probe or isolated launch reaches the founder's live data

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md`
- Reviewed Design Spec: `…/design-spec.md` (SR-001)
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md` (FU-623-01)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer round-2 message 2026-12-02 (SR-002, the AR-001 fix)
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree at `origin/personal` @ `fb5ee68322`, 0 commits behind on 2026-12-02. Every file below was read in the worktree. Nothing under `~/.autobyteus`, no keychain and no `.env` of the founder was read.

## Routing Classification Review

- Task size `Medium` (about ten files across five owners, each inside its owner). Architectural risk `High` (a production startup refusal in `AppConfig`; Electron e2e startup switches).
- Independent review required: `Yes`. Correction: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Approved requirements: UC-001…004, REQ-001…009, AC-001…009, DEC-001…005.
- Preserved Behavior Boundary: the founder's app, Docker nodes and every existing test and probe with consistent roots start and pass as before (also QR-002).
- Statements about existing code, opened at their lines:
  - **`AppConfig`** (`app-config.ts`):
    - `get()` reads `process.env` first (`:484`); `initSqlitePath` prefers `DATABASE_URL` (`:189-195`).
    - `initialize` order: `.env` → base URL → SQLite path → memory path → `configureLogger` (`:67-115`).
    - The memory default is `<dataDir>/memory`, and an inherited `AUTOBYTEUS_MEMORY_DIR` wins (`:226-232`).
    - `getLogsDir` and `getTempWorkspaceDir` honor `AUTOBYTEUS_LOG_DIR` / `AUTOBYTEUS_TEMP_WORKSPACE_DIR` and create them (`:319-350`).
  - **Startup order:** `app.ts` initializes the config before anything else (`:59-79`). `migrate deploy` uses the config's URL (`startup/migrations.ts:250`), so a guard inside `initialize()` runs before any database is opened.
  - **Docker:** the server runs as `root` (`supervisor-autobyteus-server.conf:9`), with data in `/home/autobyteus/data`. The account home is `/root`, so the guard never applies to Docker.
  - **No other writable root** is read straight from `process.env` in server or autobyteus-ts `src`. The only other path variable is `AUTOBYTEUS_LOG_FILE` (`autobyteus-ts/src/utils/logger.ts:102`), which nothing sets.
  - **vitest:** `globalSetup` (`prisma-global-setup.ts`) migrates a fixed test database (`tests/.tmp/autobyteus-server-test.db`), never an inherited URL. The `setupFiles` order is isolation → prisma-env → launch credential.
  - **Launch builder:** `buildIsolatedLaunchEnvironment` spreads `sourceEnv` (`launchEnvironment.mjs:15-31`). Its callers are `instanceLifecycle.mjs:226` and `electronE2ELaunchPreparation.mjs:132`. The Electron main reads only `AUTOBYTEUS_RESTART_INODE`, `AUTOBYTEUS_LAUNCH_READY_FD`, `VITE_DEV_SERVER_URL`, `APPIMAGE`, `SHELL` and `PATH` from its environment, so a baseline-only main keeps working.
  - **Baselines:** the isolated server baseline has `CODEX_HOME` but not `CLAUDE_CONFIG_DIR` (`serverRuntimeEnv.ts:21-66`). The e2e launcher's protected paths derive from `HOME` (`electronE2ELaunchPreparation.mjs:43-60`).
  - **Contradicted:** F-11 ("E2E files read only these inherited `AUTOBYTEUS_*` inputs …") was audited in `tests/e2e`, web probes and test-support only. The design applies the class strip to "every other folder (e2e and the rest)", and `tests/real-release` reads `AUTOBYTEUS_VOICE_INPUT_REAL_E2E` (AR-001).

| Behavior ID | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | Pass | Fail (F-11 scope) | Fail | Needs Correction | AR-001 |
| BEH-002 | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | Pass | Pass | Pass (with the stated fallback for `use-mock-keychain`) | Confirmed | — |
| BEH-005 | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| follow-ups.md (FU-623-01) | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | design-spec | — |
| Root cause evidence-backed | Pass | Missing Invariant in each existing owner (F-01…F-08) | — |
| Refactor decision explicit | Pass | No refactor | — |
| Reflected in the design | Pass | One rule per owner | — |

## Data Contract Verdict

N/A: no stored or exchanged shape changes; the change reads paths and adds error texts.

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner, Call Order | Off-Spine Off | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-1 server startup | Primary | Pass | Pass | N/A | Pass | Pass (guard after the SQLite and memory paths, before the logger and any root `mkdir`) | Pass | Pass |
| DS-2 test file load | Primary | Pass | Pass | N/A | Pass | Fail: the strip's folder scope reaches `tests/real-release` | Pass | Fail (AR-001) |
| DS-3 built test server | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-4 isolated desktop | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Owner | Entry Clear | Internals Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `AppConfig` + `live-data-folder-guard.ts` | Pass | Pass | Pass | Pass |
| `test-environment-isolation.ts` | Pass | Pass | Pass | Pass |
| `startBuiltTestServer` | Pass | Pass | Pass | Pass |
| `buildIsolatedLaunchEnvironment` / e2e launch profile | Pass | Pass | Pass | Pass |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner | Allowed | Forbidden | Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server guard | Pass | Pass | Pass | Pass | Node `os`/`fs`/`path` only |
| launch script ↔ baseline list | Pass | Pass | Pass | Pass | One owner of the list; no second copy |

Principle 16: `Pass`. The account home is passed in to the guard functions. `os.userInfo()` is read at each package's owner, and tests stub it there. No production override exists (rule 11).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `checkLiveDataFolder({ dataDir, roots, accountHome })` | Pass | Pass | Pass | Low | Pass |
| `assertOutsideAccountDataFolder(paths, { accountHome })` | Pass | Pass | Pass | Low | Pass |
| `applyE2ESecretStoreIsolation(app.commandLine, platform)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| path containment / symlink projection | Pass | Pass | N/A | Pass | Each package's existing `isWithin` and `projectCanonicalPathWithoutMutation` |

## Subsystem / Capability-Area Allocation Verdict

`Pass`: each rule sits in its existing owner.

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared File | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| "account's AutoByteus folder" rule in server, test-support and web | Pass | N/A | Pass | Pass, deviation recorded and the reason holds | A shared package would add a cross-package build dependency (DESIGN.md rule 12) for a short path rule; the same test cases are used in each package |

## Shared Structure Tightness Verdict

N/A. Vocabulary: `Pass` (design-only words; the error text says "the AutoByteus app's own data folder").

## File Responsibility Mapping Verdict / Placement Verdict

`Pass`: the Change Scope table maps each file to its owner. The new `src/config/live-data-folder-guard.ts` sits beside `AppConfig`.

## Removal / Decommission Completeness Verdict

`Pass`: the `...sourceEnv` spread is removed, with no option keeping it.

## Legacy / Backward-Compatibility Verdict

`Pass`: no opt-out of the server check, and no flag that keeps the inherited Electron main environment.

## Persisted-Data Transition Verdict

N/A (`Not Affected`).

## Change / Refactor Safety Verdict

`Pass`: guard → vitest strip → helper → launch → docs, each red on `fb5ee68322` first.

## Example Adequacy Verdict

`Pass`: refused and allowed examples (desktop, Docker, test) and the wrong shape (refusing every path under `~/.autobyteus`).

## Material Premise Validation

### MP-001 — an opt-in test outside `tests/e2e` loses its gate to the class strip

- Basis: User and Operational. `pnpm test:voice-input-real-release` (`autobyteus-server-ts/package.json:31`) runs `tests/real-release/voice-input-extension.real-release.test.ts`. That file is enabled only by `AUTOBYTEUS_VOICE_INPUT_REAL_E2E === "1"` (`:26`, `describe.skipIf(!enabled)` `:44`). Its header (`:9`) points the node at a development catalog with `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`, which `src/extensions/catalog/extension-catalog-source.ts:34` reads.
- Forward path: under DS-2 the strip applies to every folder other than unit, integration and migrations, so `tests/real-release` too. The gate and the catalog overrides are `AUTOBYTEUS_*` outside the kept knobs, so they are deleted before the file imports anything.
- Consequence: the real-release test (autobyteus-516 AC-002) is skipped and reports a passing run, with no error.
- Reachability: `Reachable`.
- Consequence for the review: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

None beyond AR-001.

## Round 2 (ARCH-REV-002, 2026-12-02)

AR-001 is resolved; the fix is in the body itself, with no overlay.

- **design-spec DS-2:**
  - the strip covers `tests/e2e`, `tests/real-release`, `tests/release`, `tests/architecture`, `tests/agent-work-journal` and any later folder;
  - `TEST_KNOBS` is declared next to the allowlist and keeps the classes `AUTOBYTEUS_TEST_`, `AUTOBYTEUS_E2E_` and `AUTOBYTEUS_LIVE_E2E_`;
  - it also keeps `AUTOBYTEUS_LIVE_STRICT` (`live-provider-test.ts:12`, missed by F-11 and found by the SR-002 audit), `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` / `_PUBLIC_KEY`, and the two test URLs;
  - "a new caller-supplied knob uses a kept prefix or joins this list";
  - the implementation repeats the audit at its own head.
- **requirements-doc:** REQ-001 now says "none is silently skipped by the strip". AC-001 covers `tests/e2e` and `tests/real-release` with every kept knob.
- **My own audit** covered test-support and every covered folder. Every remaining live-class name there is set by the test itself, passed to a child server, or changed through the settings API. Examples: `AUTOBYTEUS_STREAM_PARSER` (set and restored), `AUTOBYTEUS_EMBEDDING_MODEL` (settings mutation), `AUTOBYTEUS_LLM_SERVER_HOSTS` (written into a fixture `.env`), `AUTOBYTEUS_GITHUB_API_URL` (a child shell's variable). None is a caller input.
- **Residual notes taken:**
  - DEC-006 / REQ-008: with no account record, `HOME` is used. That is an explicit rule with its own result, never a startup crash.
  - "Inside" is decided by whole path segments, with `.autobyteus-test/vault` as a test case.
  - One per-platform list, `protectedProductionPaths` in `e2eDataRootSafety.ts`, is used by `main.ts` and the launch script; `defaultProtectedPaths` is removed.
  - The Desired Outcome is aligned with REQ-002's boundary (FU-623-01, autobyteus-691).

## Review Decision

`Pass`.

## Findings

None open. AR-001 is resolved (ARCH-REV-002).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

## Residual Risks

- `app.commandLine.appendSwitch('use-mock-keychain')` timing: prove it on this Mac with the unified log. Fallback: both launchers pass the switch, and the profile asserts it is present.
- The `TEST_KNOBS` list depends on the implementation's re-audit and on the comment rule for later knobs. AC-001 catches a stripped gate only for the knobs it lists.
- In the removal plan, `electronApplication.ts` sits under `electron/application/`. This is a citation note only.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Notes: Medium / High confirmed. DEC-001 holds.
