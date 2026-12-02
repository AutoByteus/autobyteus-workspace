# Implementation Revision Record — org-task-root-696 (autobyteus-696)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/solution_designer`, `design-spec.md` (SR-001) | N/A | `Initial Baseline` | SR-001 | A Task an Org's unit delegated names its Org as `topRun`; SDV-06 12/12; the regression named, `dc9df13941`; next `/api_e2e_engineer` |

## Revision Entries

### IR-001 — the Task card's top run under CM-3

- Classification: `Initial Baseline`.
- Current authoritative result:
  - `listedTopRunOf` maps a tree top that is an Org's unit run to that Org.
  - The Task service's resolver uses it, and is async through the root view builders.
  - The web is unchanged.
  - The feed e2e is red with the base resolver and green with the fix (8/8).
  - SDV-06: green on `cb5e1c80f3`, red on `dc9df13941` (the Org only), and 12/12 with the fix.
- Approved behavior affected: REQ-001, REQ-002; AC-001…AC-003.
- Implementation delta: `implementation-handoff.md`.
