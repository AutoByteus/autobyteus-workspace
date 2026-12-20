# Code Review Report — autobyteus-133 / Task 98 Round 27 `host-name-rule-owner`

## CRR-001: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1 (the first code review; IR-002 includes IR-001's DI-001 resolved through SR-004).
- **Scope:** `Full Review` of `279813a777..e9ce3bbb0a` outside this ticket's folder, with the two product commits reviewed separately:
  - `1996a82c1b`, the move: one `git mv` at 100% similarity, five production import paths, one test import path and one feature-doc line.
  - `2eecbdee03`, the exports: nine `export` keywords removed in four files.
- **Trigger:** the user's standing rule (DEC-005) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (DEC-002–007), `design-spec.md`, `solution-revision-record.md` (SR-001–005), ARCH-REV-001/002, `follow-ups.md` (FU-001–003), `implementation-handoff.md`, and the evidence IMP-04b/05/06.
  - Code:
    - both diffs
    - the moved file: it imports only `node:net` and exports three functions
    - `node-access/domain`'s peers (`client-address.ts`, `ip-network.ts`)
    - `git grep` for the old path, which finds nothing, with no alias or re-export
    - for each of the nine names: every reference in the repository, and its use inside its file
- **Classification:** Small / Low. Confirmed: a file move and keyword removals, with no change to any rule.

### Use Cases And Behavior Basis

- **UC-001, the dependency.**
  - remote-access no longer imports api: the pairing service now takes `hostNameOfUrl` from `node-access/domain`.
  - All other users already imported node-access, and node-access imports none of them, so no edge is added.
  - The cycle check passes (IMP-06): 81/223/257 → 80/222/256. Only `api <-> remote-access` is gone, at all three depths, 0 new pairs, `review: no finding`.
- **The rule's new home (DEC-002).** `node-access/domain` holds the node's other pure admission comparisons (`client-address.ts`, `ip-network.ts`). The host-name rule is how the node compares the name a request was addressed to, so it belongs beside them. Its name and content are unchanged (R100). The doc line points to the new path.
- **UC-002, the Host gate, browser access, MCP local access and pairing.**
  - Commit 1 changes import paths only. Its ESNext output is byte-identical except for those paths, and the rule file is unchanged (IMP-05).
  - Commit 2 removes exports only. Its ESNext output differs only by the two runtime `export ` keywords (`parseConfiguredClientNetworks`, `buildMobileUrlFromServerBaseUrl`).
  - Each of the nine names is referenced only in its own file. `RequestHostPolicy` also appears in a `describe` title, `GLOSSARY.md` and the feature doc, but only as prose. Both runtime functions are called inside their files (`:108`, `:111`).
  - Declaration emit has 0 errors after each commit. The types still used in exported signatures remain in the `.d.ts` as local types. `ConfiguredClientNetworks` and its parser are now fully private (IMP-04b).
- **Tests.**
  - 244 tests pass in 21 files, including all six E9 unit files (95 cases).
  - Server typecheck: 0 production errors, and the test diagnostics are byte-identical to the base (848 in 275 files). Web: 0 and 85 in 35.
  - The test catalog, licensing, hygiene and secret checks pass.
  - The node-access-boundaries architecture test gives 3 passes and 1 failure, identically on the base and on the branch. The failure is NAS-80, a pre-existing problem already sent urgently as FU-001.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | `resetNodeBrowserAccessForTests` and `resetRemoteAccessPairingServiceForTests`, in touched files, are production code that only tests call (DESIGN.md rule 11). They are kept, and recorded as FU-002 | Reject (follow-up challenged and accepted) | I checked whether this could be closed here. The two hooks are part of one pattern across the repository: 37 `…ForTests` exports and 70 calling test files. An e2e helper resets six singletons together, five of them in files this ticket does not touch. Removing these two would need a new way to isolate tests across five test files and would leave the pattern split. That is a separate design decision, not a move. The kept reason is the pattern, not "it predates" (SR-005), and this ticket does not change those lines |
| C-2 | node-access, the module that receives the file, has 13 unused exports in files this ticket does not touch (FU-003) | Reject (follow-up accepted) | Principle 17 applies to touched files. This ticket adds no unused export there: the moved file's three exports are all imported |
| C-3 | Commit 2 widens the ticket beyond the move | Reject | It is required by DEC-006 (Principle 17 in touched files, as in Rounds 22–24). It is in its own commit, so commit 1's exact proofs hold, and its emitted change is exactly two keywords |
| C-4 | The test file stays in `tests/unit/remote-access/` while the rule is now in node-access | Reject | It also tests `remote-access-request-host.ts` (DEC-003). Only its import changed |

### Structural Checks

- **Runtime correctness (category 1): Pass.** Content is unchanged, import paths are the only difference in commit 1, and commit 2 removes two `export` keywords.
- **Data contract (category 2): Pass.** None. Persisted data: Not Affected.
- **Spines (category 3): Pass.** The Host gate, browser access and pairing paths are unchanged.
- **Ownership (category 4): Pass.** The host-name comparison now sits with node-access's other admission comparisons. api/security keeps its gates and policies.
- **Dependencies (category 5): Pass.** One pair is removed at three depths and nothing is added. The moved file imports only `node:net`.
- **Interfaces, files and naming (categories 6–8): Pass.** The file keeps its name, and nine names that were exported without reason are now private.
- **Legacy and cleanup (categories 9–10): Pass.** No alias or re-export is left at the old path. The follow-ups FU-002 and FU-003 hold up when challenged.
- **Tests and readiness (category 11): Pass.** No fresh-start build is needed (DEC-004: no workspace-package import or build input changed). API/E2E still owns E9's four API integration files, three e2e files (one gated) and the web guards.

Source size: path-only changes, plus 7 lines changed in commit 2.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (urgent, sent), FU-002 and FU-003 (not urgent) stand. I challenged FU-002 and FU-003 above and agree both are outside this ticket.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
