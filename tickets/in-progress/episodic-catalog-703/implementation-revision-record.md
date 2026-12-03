# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 / SR-002 (direct); Round 1 | 696 FU-003 (EC-06, EC-05); 704 FU-002 | `Initial Baseline` | SR-001, SR-002 | EC-06 test drift since autobyteus-29, fixed; EC-05 its own product-side cause, routed as Design Impact; 527 stated; the `topRun` comment |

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
