# Implementation handoff · autobyteus-142 · node-access-e2e-container-host

## Test Impact Plan

Before edits at `9dbe659e27`. [IMP-00](evidence/IMP-00-impact.log) lists the catalog selection and search hits. The server tree, shared test support and lock match Round 31 API-02 at `441ad036eb`: the container admitted the outside address (200, not 403) and produced no refusal log. Reuse that failing baseline rather than repeat it.

- **Update setup only** in `node-access`'s existing model suite. Keep all 23 cases and assertions. Its in-process node needs a computer's fact to exercise NA-3. Verify the added block, source comment and unchanged emitted JS; run both typecheck gates, committed-tree cycles, architecture and `others` gates. No new test, changed rule, catalog edit or production injection point.
- **Keep and run** `node-access`'s network-admission unit (actual NA-4 logic with injected facts) and `remote-collaboration`'s private-network-resolver unit (same mock precedent). API/E2E owns the clean and inherited model runs, the temporary refusal mutation and restoration proof, and `server-lifecycle`'s studio HTTP contract integration with its unmocked container branch. Record the computer-host limitation per AC-005.
- **Keep, no other behavior reached.** Other hits in those groups and in `remote-access`, `extensions`, `migrations` and `computers` read the unchanged real fact, provide their own facts, or refer to related scenarios. The suite-local mock cannot affect those files or the Docker probe. No removed names, changed owners, shared setup, production edges or runtime changes; other groups and broad live or Docker runs are not selected.

## Upstream artifact package and implementation

- Initial [IR-001](implementation-revision-record.md), `codex/node-access-e2e-container-host` from `origin/personal` at `1b4121f8d3`. [Approved requirements](requirements-doc.md) SR-001 and [design](design-spec.md) SR-002 at `a6a7df5c3f`. [Investigation](investigation-notes.md), [history](solution-revision-record.md), [solution handoff](solution-handoff.md), [originating follow-ups](evidence/r31-follow-ups-FU-001-002.md) and [trial](evidence/SD-01-trial.log).
- [Architecture review](design-review-report.md) ARCH-REV-001 ([record](architecture-review-revision-record.md)) at `9dbe659e27`: Pass 10/10, no findings. No rework trigger; CRR, API-REV and DR N/A.
- Test plan `b0bd9257f4`, source and setup `da42e9e3a6` as one commit. S = `autobyteus-server-ts`.
- **Small / Low, confirmed** against the design's classification. Only setup in one existing suite and a source comment, two files +9/−1. No new build input, public behavior, data or admission-policy change. **Code Review** required under DEC-003; direct-route self-review not applicable. No escalation or scope change.

## Reviewed behavior implementation trace

| Use case | Implementation | Result |
| --- | --- | --- |
| UC-001 · REQ-001/002 | `S/tests/e2e/node-access/node-access-model.e2e.test.ts` hoists the existing resolver-style mock of `server-addressing/runs-in-container.js` in this file only. The in-process studio server receives false at the fact's owner. Its real network service and admission rule still handle the unlisted client. | AC-001: exact SD-01 patch. All 23 cases and 94 expect calls retained, including the 403 and log checks. AC-001 runs and AC-002 mutation belong to API/E2E below. |
| UC-002 · REQ-001 | The same mock applies on a computer. | AC-005, E8: only a container host was available (`/.dockerenv` present). A computer lacks this file, so the real helper would already return false, exactly the pinned fact. This is the approved reasoning, not a second-host run. |
| UC-003 · REQ-003 | NA-4 and `S/src/node-access/services/network-admission.ts` unchanged. The unit test supplies true; the HTTP contract outside this file reads the real host marker. | AC-003: actual container rule exercised in IMP-04. The HTTP integration remains for API/E2E. |
| UC-004 · REQ-004 | `S/src/server-addressing/runs-in-container.ts` now names NA-4, network facts, loopback hint, access-code address, private-network role and extension availability. The peer hint reaches the helper via remote-collaboration-services → PeerDirectory. | AC-004: production JavaScript identical. Only documentation changed. |

### Design health, removal and scope

The real host leaked into a test that requires NA-3. Fixing setup now matches the reviewed cause and DESIGN.md rule 11. No production refactor, test-only production seam, compatibility path, new dependency or branching expectations. One existing owner supplies the fact to all readers. The stale comment was replaced; no dead declaration, overlap or size pressure in scope. No design deviations. [FU-001](follow-ups.md) adds evidence to an existing out-of-scope architecture test timeout. Scope guardrail met.

Persisted data: **Not Affected** (investigation, persisted data and state facts); no migration, read/write path or frozen change. Rule 12 not triggered (E10). Frontend rendered-result check: **Not Applicable**, no UI or interaction changes.

## Checks run

Implementation scope only; no base merge. Linux arm64, Node 22.23.5, pnpm 10.28.2, TypeScript 5.9.3. `iso` = empty inherited environment, scratch HOME and TMPDIR, offline Corepack, private loopback. `vit` = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`. One heavy job at a time. Full local excerpt sources: `/tmp/imp-142-wR7jTr`.

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · 9dbe659e27 | Catalog, test search, owner and prior reproduction, UC-001–004 | [Verified](evidence/IMP-00-impact.log): compare to 441ad036eb, API-02 21/23 and the two expected reds before this change. |
| IMP-01 · 9dbe659e27 | Frozen install without scripts; S Prisma generate, prepare:shared | [Pass on corrected setup](evidence/IMP-01-setup.excerpt.log): initial store mismatch aborted before removal; reused this worktree's existing pnpm store, already up to date. No devkit build needed here. |
| IMP-02 · da42e9e3a6 | `pnpm check:module-cycles --ticket` | [Pass](evidence/IMP-02-cycles.log): target/base 1b4121f8d3, 76/220/254 unchanged, 0 new pairs, no review finding. |
| IMP-03 · da42e9e3a6 | Scope vs 1b4121f8d3 and SD-01; ESNext emit without comments, AC-001/004 | [Pass](evidence/IMP-03-preservation.log): 151 identical production JS bytes. Removing the six inserted lines restores the base suite byte for byte. Compiled suite differs only by one mock. |
| IMP-04 · da42e9e3a6 | `vit tests/unit/node-access/network-admission.test.ts tests/unit/private-network/private-network-resolver.test.ts`, AC-003 | [Pass](evidence/IMP-04-units.excerpt.log): 11 admission cases including NA-4 and 6 resolver cases; 17/17. |
| IMP-05 · da42e9e3a6 | `vit tests/architecture` | [Fail](evidence/IMP-05-architecture.excerpt.log): 84 passed; NAS-80 missing from test names and the AFB-001–005 synchronous scan exceeded Vitest's default. No boundary assertion failure in AFB. |
| IMP-05b · 1b4121f8d3 | Same two cases only, base blobs read-only over both changed paths in a private namespace; hashes verified | [One fail, one pass](evidence/IMP-05b-base.excerpt.log): same NAS-80 assertion (Voice Input, already tracked by autobyteus-827 B); AFB passed in 1,733 ms. |
| IMP-05c/d · da42e9e3a6 | AFB case only, original 5 s limit | [Fail, diagnostic pass](evidence/IMP-05c-focused.excerpt.log): 7,667 ms unmodified; 1,954 ms with a scratch filesystem-counting preload. Its exit hook did not emit counts; the diagnostic does not replace the two timed-out runs. |
| IMP-06 · da42e9e3a6 | `pnpm -C autobyteus-server-ts typecheck`, AC-004 | [Pass](evidence/IMP-06-typecheck.excerpt.log): production 0, test-file errors 845 in 274 files, at baseline. |
| IMP-07 · da42e9e3a6 | `pnpm -C autobyteus-web typecheck` | [Pass](evidence/IMP-07-typecheck.excerpt.log): production and cross-package tests 0, test-file errors 85 in 35 files, at baseline. |
| IMP-08 · da42e9e3a6 | Catalog, licensing, artifact hygiene, secrets from 1b4121f8d3 | [Pass](evidence/IMP-08-cheap-gates.log): 3,664 test files mapped; all four gates exit 0. |
| IMP-09 · da42e9e3a6 | Web boundary, localization boundary and literal audit | [Pass](evidence/IMP-09-web-guards.log): zero unresolved findings. |

**Architecture failures:** the naming check reads the NAS contract and test names; this patch changes none. For the other case, the governed tree scan, TypeScript resolution and assembly checks are synchronous and have a 5 s default limit. Neither edited path is a governed source. [IMP-05](evidence/IMP-05-architecture.excerpt.log) compares the same case and scanner against the earlier timeout at Round 16. The exact I/O/CPU split of the slow invocation is unknown. TESTING.md rules 9 and 12 normally call for fixing a test timing issue; this Task expressly restricts edits to the model suite's setup and a doc comment, so the existing issue stays separate ([FU-001](follow-ups.md)). No timeout was increased or result hidden.

## Downstream coverage and limitations

After independent review, API/E2E owns the executable proof on the code commit. The matched [SD-01 trial](evidence/SD-01-trial.log) and [ARCH-REV-001](design-review-report.md) recorded 23/23, 44/44 combined and 2 mutation failures, not new implementation runs.

1. AC-001: run `tests/e2e/node-access/node-access-model.e2e.test.ts` per its clean header on the container, plus the inherited-environment condition. Respect TESTING.md in both: inherit only from a controlled test-owned parent started under `env -i`, never the live app shell. Expect 23/23; do not change assertions.
2. AC-002: in scratch only, run the prescribed temporary admission mutation from the design. Require the NAS-07/NAS-11 and NAS-29 cases to fail and 21 to pass. Restore even on error and show an empty diff for `src/node-access/services/network-admission.ts`. No mutation committed or applied here.
3. AC-003: run `tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts` with its real container branch after `pnpm -C autobyteus-server-ts test:integration:prepare`; reuse IMP-04's two unit files. Keep this unmocked real-server boundary separate from the model suite.

No unrelated full suites, browser or Docker jobs, provider keys, user nodes or real data. No separate fresh-start, packaging, GraphQL or contract build check: no input changed. No release, publish, version or tag. Keep prepared dist outputs out of commits; leave the parked stale-ETag worktree alone.
