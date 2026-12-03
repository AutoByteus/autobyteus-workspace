# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 / SR-002 (direct); Round 1 | 696 FU-003 (EC-06, EC-05); 704 FU-002 | `Initial Baseline` | SR-001, SR-002 | EC-06 test drift since autobyteus-29, fixed; EC-05 its own product-side cause, routed as Design Impact; 527 stated; the `topRun` comment |
| IR-002 | Solution Designer, SR-003 (the answer to IR-001's Design Impact); Round 2 | EC-05; REQ-004 | `Requirement/Design Revision` | SR-003 | `rootOf` returns the full pass's root; AC-006 tests red, then green; EC-05 passes 4/4 |

## Revision Entries

### IR-001 — Round 1: EC-06, EC-05, 527, the `topRun` comment

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` (SR-001, SR-002), direct route; Round 1.
- Triggering finding IDs: 696 FU-003; 704 FU-002 (the comment).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - **EC-06:** red since autobyteus-29's merge `dc9df13941`. O3's writer is an Org agent unit, a run of its own, and is rightly listed (the contract's attribution by an agent run's own metadata; CM-3). The case now damages that unit's own `run_metadata.json` and expects the warning naming it. 7/7.
  - **EC-05:** intermittent. A catalog's title flips when its newest run is an Org agent unit, which discovery names by its definition id (through `agents/`, no history row) in one process and by its member name (through its Org) in another. **Design Impact.**
  - **527:** not yet built; the effects are stated.
  - **The `topRun` comment:** done. No TESTING.md change.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation.
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, REQ-003.
- Implementation delta: `aca4db437e` (EC-06; the contract doc), `7e56118ea8` (the comment).
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/solution_designer` (Design Impact, EC-05).
- Remaining limitations or risks: EC-05 can still fail in a whole run until it is decided. Not found: why the test's server process does not locate an archived Org's unit through its Org.

### IR-002 — Round 2: EC-05 fixed under SR-003

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` "SR-003", REQ-004 and AC-006; Round 2.
- Triggering finding IDs: EC-05 (IR-001's Design Impact).
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-001. EC-05 was intermittent (a catalog title flipped between passes).
- Current authoritative result:
  - **The fix:** `RunFolderDiscovery.rootOf` (now async) returns the root the full pass reports a folder under: an Org's unit run under its Org when its own record names it, the Org is admitted and its tree lists it; otherwise the family root, including when a record read fails. The catalog's `journalChanged` awaits it.
  - **AC-006's two tests:** red on the base, green after. The unit suites pass 272/272.
  - **EC-05:** passes in four whole-file runs. EC-06 and EC-07 pass too.
- Related solution revision IDs: SR-003.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this implementation revision is recorded: SR-003.
- Approved behavior or requirement IDs affected: REQ-001, REQ-004.
- Implementation delta:
  - `74bf2a3a59`: discovery, the catalog, two new tests, two test updates for the async `rootOf`, the contract doc;
  - `d4bf21186d`: the family-root fallback and its test.
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-05…IMP-09).
- Next recipient or routing: `/api_e2e_engineer` (direct, Medium / Low).
- Remaining limitations or risks: H's title still varies from run to run with the same-minute tie (the contract's rule). The whole server E2E and unit suites are API/E2E's to run.
