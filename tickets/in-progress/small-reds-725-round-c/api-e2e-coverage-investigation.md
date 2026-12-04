# API/E2E Coverage Investigation — small-reds-725, Round C (test-only tree)

## Meta

- Requirements: `requirements-doc.md` (Round C: REQ-C1..C7, DEC-C1..C8, DEC-D5). Implementation: `implementation-handoff.md`, `implementation-revision-record.md`.
- Tree: `codex/small-reds-725-round-c` @ `c3407672f4` on origin/personal `76049d5fe1` (688 Part B). Nine test or probe files; no product source. C1's product change (DEC-C4, Medium/High) is not in this tree (DEC-C5). This tree is Small / Low, direct.
- Design review / code review: `N/A — not applicable` for this tree. API/E2E revision `API-REV-001`, round 1.

## Review Findings

- **C1 rule tests (DEC-C1):** one file per idle owner. The four cases that need C1 (rule 1 quiet-after-quiet, rule 3 not-quiet re-arm, in each owner) are marked `it.fails` with a comment. Since `it.fails` passes for any failure, they were flipped in temporary copies (API-02): each fails at the rule's own assertion (`expected [ 1600 ] to deeply equal [ 1000 ]`; `expected [] to deeply equal [ 2000 ]`), not at a harness error.
- **D1:** the expectation now has the inline-code wording, matching `skill-update-notice-builder.ts:51-54` (`inlineCode(change.skillDir)`, `inlineCode(file.path)`).
- **D3 (DEC-C6 a):** the principle documents are read under `references/`; the Team is "Product Team"; the capsule's `skills/solution-designer` is checked as a link to the source skill before and after the restore.
- **D5 (DEC-D5):** one approved reach, `agent-run-follower.ts:getAgentRunService`, with its reason.
- **REQ-C4:** comments only.
- **RC-12 (DEC-C7/C8):** the two-server file is not edited. It stands as "passes at low load, fails under load, cause unseen". C1's rule 3 is the candidate fix.

## Reuse

- Since the live D1 and D3 runs (recorded at `d07c667ebf`, after the refresh onto 688 Part B), only the two rule files and the architecture test changed. So `D1/IMP-D1-01` (Claude 2/2) and `D3/IMP-D3-01` (AGY, pass) stand.
- `RC12/IMP-RC12-04` (R1 61/61 at load 15.58) stands as the RC-12 record.
- The architecture folder run started above the load bound (44.62), so it is rerun (cheap).

## Planned Cases

| Case | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | REQ-C1 tests | Rerun | the two rule files |
| API-02 | REQ-C1 tests (validity of `it.fails`) | Temporary probe | the same files with `it.fails` flipped to `it`, in copies deleted after |
| API-03 | REQ-C7 | Rerun | `tests/architecture` at load ≤ 40 |
| API-R1 | REQ-C3, REQ-C6, REQ-C2 record | Reused | IMP-D1-01, IMP-D3-01, IMP-RC12-04 |
| API-04 | REQ-C3..C7 | Review | above |

## Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`.
