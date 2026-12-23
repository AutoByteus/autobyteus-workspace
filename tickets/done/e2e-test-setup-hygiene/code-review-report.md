# Code Review Report — autobyteus-151 `e2e-test-setup-hygiene`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `5167648835..30f40499f3` outside `tickets/`: commit `3a4c4fe40c`, 28 files, +256/−191. Test code only, no `src/` file.
- **Trigger:** the user's standing rule (independent review before merge) overrides Small/Low's direct route.
- **Reviewed as context:** requirements (SR-001), investigation notes, design spec (SR-003), ARCH-REV-002, implementation handoff, SD-03, SD-04, SD-05, AR-02, IMP-01–06, `follow-ups.md`.
- **Classification:** Small / Low. Confirmed.
- **Identity:** the commit equals `evidence/SD-05-revised.diff` once `index` lines are ignored. Nothing outside `tickets/` changed after it. `origin/personal` is still `5167648835`.

### Use Cases And Behavior Basis

The approved requirements give each use case a real actor and entry: a person or agent running the suites. All confirmed.

**UC-001, no live gate (REQ-001, REQ-002): correct.**
- Path: product or test code → suite stub → guard → credential attachment → network. The setup files run in list order, so the `fetch` a stub keeps is already the guarded one.
- I probed it with a temporary suite, removed afterwards:
  - a kept `fetch` behind `vi.stubGlobal`, and a `Request` with `POST`, were both refused;
  - both errors were caught in the test, all 3 cases passed, and the file still failed, naming `GET https://example.com/a, POST https://example.org/b`;
  - the query (`?key=…`) did not appear;
  - the guard's `afterAll` ran after the suite's own hook;
  - a closed local port gave the ordinary connection error, and a relative URL gave the ordinary `TypeError`.

**UC-002, image host (REQ-004): correct.**
- `agent-runtime-node-policy.ts` is the only production reader of the marker, through the default `fs` import that the setup changes. On this image host the policy answers `user`.
- A named `existsSync` import would still see the marker (my probe shows it). No code reads the marker that way, and the design states this limit.
- The three suite pins, the schema test's pin and the helper are gone. The image rules keep their tests with facts passed in, plus the container suite.

**UC-003, live runs (REQ-003): preserved.**
- With `RUN_CODEX_E2E=1` the guard is not installed (probe).
- I looked for live cases that only a scripted gate would unlock, since the guard would break them. I listed every e2e file that reads the test vault with its gates:
  - every live case also needs a live gate. The closest one, API-05c in `agy-skill-definition-changes-transport`, needs `RUN_GITHUB_PROXY_E2E`;
  - reading the vault itself is not affected: `shared-vault-https.ts` uses Node's HTTPS request, not `fetch`.

**UC-004, the vault helper (REQ-005): correct.**
- `openOwnVault` follows the server's order: key source off, config, database, vault. A failed open closes what was opened, and close resets the vault before it rebinds Prisma.
- All seven suites open it before their server starts and close it after the server closes. In the notifications suite it still opens before fake timers and closes after real timers return.
- `openFixtureKeyrings` no longer reads the live vault selection, so its refusal and the three workarounds have no purpose left. SD-04 ran those three suites with an unreachable vault address: they pass.

**UC-005, the two failing suites (REQ-006, REQ-007): correct.**
- `standalone-error-termination-lifecycle` now uses the real lifecycle service instead of a stale fake, so it covers more than before.
- `model-metadata-provenance-graphql` saves its keys the way the app does.

**REQ-008:** no assertion, case or time limit changed in an existing test. The added `expect` lines are all in the new unit test.

### Checks I Ran

On `3a4c4fe40c`'s code, this image host, `env -i`:

| Check | Result |
| --- | --- |
| The temporary guard probe, without a gate and with a live one | As described above |
| 17 files: `tests/unit/setup`, both repaired suites, update notifications, personal settings, private repositories, `peer-host-refused`, four runtime-management suites, three AutoByteus runtime suites | 16 passed, 1 skipped (live-gated); 95 tests passed; no refused request |

Accepted without rerunning: SD-03's whole e2e and unit runs (their setup files are the ones committed, they set no gate, and the base moved by ticket documents only), SD-04 and AR-02 (gates), IMP-02–06.

`github-credential-proxy-runtime-shells` was not run by anyone: it needs the test vault and real GitHub. Its vault lines are the same as in two suites that ran, and it typechecks.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | A live case behind a scripted gate would be refused | Reject | No such case exists (UC-003 above) |
| C-2 | One live gate turns the guard off for every file of that run | Reject | Accepted in architecture review. Live runs name their suites, and the ordinary run stays guarded |
| C-3 | A new scripted gate stays unguarded until someone lists it | Reject | Accepted ruling. It errs toward not breaking live suites, and the list's comment says what to do |
| C-4 | `export` on `AgentRuntimeNodeFacts` lost its last importer | Follow-up **FU-010**, already recorded | A one-word change in a `src/` file this ticket does not touch; REQ-008 keeps `src/` unchanged |
| C-5 | `initializeLiveServerVault`'s return value lost its last reader | Follow-up **FU-011**, added | The file is not touched by this ticket, and nothing misbehaves |
| C-6 | `team-agent-tools-mcp-lifecycle` integration case fails | Follow-up **FU-009**, already sent as urgent | IMP-05 shows the same `processAccount` error with the base's `vitest.config.ts` |

### Structural Checks

1. **Runtime correctness: Pass.** See the use cases.
2. **Data contract: N/A.** Nothing stored or exchanged changes.
3. **Spines: Pass.** One new link, between the suite stub and the credential attachment, at the only point every stub shares.
4. **Ownership: Pass.** "Which hosts may a test reach" and "is this computer an image" are facts of the test process, and the shared setup now owns them. Before, they were repeated per suite or missing. One helper owns opening the node's vault. The three suites that still open it themselves use a database that a built server made, which the helper would replace.
5. **Dependencies: Pass.** `tests/setup` → `tests/helpers` → `test-support`, none back. `test-keyrings.ts` drops its dependency on the live vault. Module cycles: 0 new pairs (IMP-02).
6. **Interfaces: Pass.** `guard`, `allow` and `assertNothingRefused` each do one thing; `openOwnVault` returns its own close.
7. **Files and placement: Pass.** The rule, its installation and the marker setup are separate files in the existing folders. The largest new file has 73 lines.
8. **Naming: Pass.**
9. **Legacy: Pass.** No compatibility path.
10. **Cleanup: Pass.** No leftover import or name in the touched files. No reference is left to `user-install-node-facts` or `initializeTestKeyrings`.
11. **Tests and readiness: Pass.** The new unit test covers the refusal in three input forms, local addresses, `allow`, the gate rule and the marker. The proposed `TESTING.md` text waits for the user's yes.

### Is It A Design Improvement?

Yes, for the tests. Two facts and one setup sequence that suites repeated, or silently lacked, now have one owner each, so a new suite is covered without knowing about them. The product is unchanged.

### Review Scorecard

All 11 categories score 10 (category 2 is N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

- Added: **FU-011** (small).
- Unchanged: FU-003–FU-010.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
