# Delivery report — autobyteus-1003

DR-001 · 2026-12-29 · Medium / High · independent architecture, source and test reviews.
**Blocked: GitHub integration missing for DEC-006.** Local evidence and documentation complete.
[Handoff](handoff-summary.md) updated; [revision record](delivery-revision-record.md).
Guide: RELEASE.md on fetched origin/personal 1afe212b18 (blob dd85785c9a5c). No guide changes or deviations.

## Initial delivery integration refresh

Clean reviewed branch e9379f241918959e27ff5e1164382d2f6d2f609c (bootstrap ae0a702392, prior base 4e280e8809).
Fetched personal and merged origin/personal 1afe212b1853626fe14758f8b81e1f20de519677
into the ticket as d0560253c75526abc29ff085eddd2a97fd81f2d3, second parent confirmed.
21 commits incorporated, no checkpoint or manual resolution. No delivery edits before this refresh.

### Rerun by impact on d0560253c7

1. Cheap gates below. Neither side changed GraphQL operations or generated GraphQL files, so no codegen check.
2. Own: `git diff --name-only 4e280e8809 e9379f2419` (24 non-ticket files: iframe, SDKs, probes and docs).
   Incoming: `git diff --name-only e9379f2419 d0560253c7` (20 server sources and 8 tests: unused agent org/package definition exports, options and helpers; autobyteus-152). Intersection empty, no conflicts.
3. Application tests and their host, wire, startup, settings, rendering and fixture inputs are unaffected.
   The server-wide source scans and the API-02 run-history harnesses read server code, including transitive
   definition imports for conversation order (see dead-exports-sweep-4 implementation handoff). Reran those
   checks, rebuilding the server; hygiene includes tracked-import scanning.
4. Incoming tests use server definitions, watchers, processors and readers, not the SDK language or iframe host. None selected.
5. No dependency, shared fixture, schema, build configuration or test setup change in the incoming diff.
6. No shared lists extended on both sides. Retain the guards, clean builds and unaffected R1–14 / API-02–10 results on the revisions in the execution report; no blanket product rerun.

Commands at repository root unless noted (Node 22.23.1 / pnpm 10.28.2, Mac ARM64). Heavy checks serial, low priority, DEC-009; one-minute load at each start below.

- `python3 scripts/check_licensing.py` (10,194), `python3 scripts/check_repository_artifact_hygiene.py` (135,200, longest 200), `pnpm check:test-catalog` (3,780 tests, 80 groups), `pnpm check:contract-dist` (3 match), `git diff --check origin/personal HEAD`: pass.
- `pnpm check:module-cycles` strict integrated, target and base origin/personal 1afe212b18, HEAD d0560253c7: 75/217/248 pairs, zero new, no findings or warnings.
- `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-web typecheck` (30.96): worktree Nuxt SIGABRT at the fixed 4096 MiB heap. **Not a baseline reduction.** See DEL-01 for the generated exclusion difference, 180 extra compiler roots and autobyteus-1018. Same command passed in the prescribed clean clone (31.67): zero production, 84 in 34 test files as baselined. No heap, gate or source edits.
- `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-server-ts typecheck` (39.51): zero production, 712 in 242 test files as baselined.
- With `h` an empty private home (absolute resolved path): `env -i HOME="$h" PATH="$PATH" TMPDIR="$TMPDIR" nice -n 19 pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/{agent-provider-composition-boundaries,agent-tool-result-boundaries,app-data-migration-boundaries,application-computers-dependency-rules,application-database-opens,application-framework-boundaries,node-access-boundaries,person-profile-boundaries,projects-boundaries,runtime-labels-source-check}.test.ts --no-watch --maxWorkers=1` (28.41): 64/64.
- `npm_config_workspace_concurrency=1 nice -n 19 pnpm -C autobyteus-server-ts build` (43.31): pass, including bootstrap smoke.
- `env -i HOME="$h" PATH="$PATH" TMPDIR="$TMPDIR" nice -n 19 pnpm test:native-input-history --maxWorkers=1` (41.21): 2/2.
- `env -i HOME="$h" PATH="$PATH" TMPDIR="$TMPDIR" nice -n 19 pnpm test:conversation-order --maxWorkers=1` (38.34): 85/85.

Integrated checks passed in their required environments, including clean web typecheck. Worktree-specific limit recorded in [DEL-01](evidence/DEL-01-web-typecheck.txt) and FU-002. Base freshness must be checked again on resumption.

## Verification from evidence

Sufficient for AC-001–008. No accepted unverified risks, no user check requested. API-REV-001 mean 97.3% (681/7; every category ≥95%); I checked the following artifacts in evidence/ against the requirements, including the places a fixture alone would not have sufficed. CRR-001 (10.0) and CRR-002 passed after ARCH-REV-001; product code unchanged since source review. R numbers refer to the reused IMP cases.

| AC | Cases and evidence checked | Observation | Decision |
|---|---|---|---|
| 001 | R3–5; API-07-web.txt NL-10/03 and API-09-desktop.txt | First application history has only zh-CN / 你的花圃 or en / Your beds. The SDK's startup screen is separate. | Proven |
| 002 | R5 IMP-05-web.txt and host spec; API-07-web.txt, API-07-NL-03-entered-zh-CN.png, API-09-desktop.txt | Language before bootstrap, no early switch. Kept and returned en → zh-CN → en, same load, input preserved, page requests 2 → 2, list reads 1 → 1. | Proven |
| 003 | API-05-mobile.txt, API-08-phone.txt and API-08-first.png | Production web on paired mobile Chrome, en-US browser, MSP-1003-1 one Chinese draw. Not a hardware result. | Proven |
| 004 | R4 IMP-04-frontend.txt 63–64; API-06-browser.txt | P4 silent host and P5 standalone each received browser zh-CN and set html language; loopback fixture, real Chromium. | Proven |
| 005 | R3 IMP-03-contracts.txt 16–18, R8 IMP-08-preview.txt, R11 IMP-11-wire.txt; API-04-mac.txt, API-09-method.txt, API-09-desktop.txt and API-09-after-earlier.png | Seven old makers unchanged. Separately installed published 0.9.1 on embedded Mac node: My notebook, same load and draft on return, zero extra requests, second edit visible. | Proven |
| 006 | R3–4 IMP-03-contracts.txt and IMP-04-frontend.txt 61–64 | Strict shape, parent/origin/application/launch checks, individual listener stop and complete startup disposal; 120 frontend tests passed. | Proven |
| 007 | R5; API-07-web.txt NL-10, API-08-phone.txt MSP-1001-1, API-09-desktop.txt | Shell 花园规划, start name Garden Planner. | Proven |
| 008 | R10 IMP-10-guide.txt; final guide section read at docs sync | Example compiled unchanged. Tags, reading, subscription, fallback, old versions, untranslated parts and application choice including override (DEC-007) explicit. | Proven |

API-03-sdk.txt: four packages built and tested locally; packed starter paths via npm and pnpm 10/11/12, dry runs only. API-09 uses scripted runtime readiness, not inference. Neither this nor the unsigned Mac build proves publication, signing, other OS builds or hosted CI. DEC-006 requires actual GitHub evidence as a separate pre-merge gate. DEC-009 waived no coverage.

## Docs, decision and repository state

- [Docs sync](docs-sync-report.md): updated application guide and contracts README. No product or test changes by delivery.
- No release: handoff.md and guide default. No version, tag, release notes, publish, signing, deployment or data transition required. Rollout not started. If the branch check fails, keep personal unchanged and diagnose before retrying.
- Bootstrap per handoff.md: codex/autobyteus-1003-application-page-language → origin/personal. Local checkpoint only; ticket remains in tickets/in-progress/autobyteus-1003-application-page-language. No archive or final commit. GitHub preflight after integration: github-integration/scripts/check-access.sh exit 3, AUTOBYTEUS_GITHUB_API_URL not set. No push, no workflow ID, no target merge, no second fetch or update of the main checkout. No alternate credentials used for push or CI.
- Cleanup: temporary clone, home, logs and generated untracked SDK dist folders moved to Trash. No processes left running by this round. Keep the worktree and branch to resume; no remote branch created by delivery.

## Blocker and next action

Non-deployment access blocker → Solution Designer. Connect GitHub in AutoByteus, give the delivery agent the GitHub integration and start a new run. Do not substitute local checks, tokens or CLI login. Relay DEL-01 to the Project Task Manager for autobyteus-1018.

Resume on the same branch. Re-fetch personal, integrate any further changes and revalidate by impact. Archive the ticket before the final commit, check path hygiene and run the Secret Gate over the entire outgoing range. Push **only the ticket branch**, no tag. Record a successful Verify the four packages job in release-application-sdk.yml for the exact final ticket SHA and its run ID. No pass, no merge. Recheck target freshness, follow RELEASE.md for the no-ff merge, merged Secret Gate and target push, then update the user's checkout if safe and clean up. Record results in the next revision.

Verification from evidence complete; repository finalization and associated cleanup incomplete. No terminal package eligible or sent.
