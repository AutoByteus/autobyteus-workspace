# Implementation Revision Record — runtime-accounts-498

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, design-review-report.md round 3 | N/A → DI-001 discovered | Initial baseline / Design Impact | SR-004, SR-005; ARCH-REV-003; CRR/API-REV/DR N/A | Blocked for design recovery |
| IR-002 | Architecture Reviewer, design-review-report.md round 4 and Solution Designer Remove addendum | DI-001 → DI-002, DI-003 discovered | Rework / Design Impact | SR-006; ARCH-REV-004; CRR/API-REV/DR N/A | Blocked for design recovery |

### IR-001 — First-use history retention

- Prior: N/A. Current: Design Impact to Solution Designer, Large / High unchanged.
- Approved REQ-006, REQ-008, UC-002/003/004/007, AC-005/009. The prototype's existing-entry-only rule leaves the first vendor history on a removable account. SR-005's write boundary does not authorize creating history in the Default store.
- Delta: no product code. Commit 139ad22cb5 captures the unchanged E-20 walk.mjs dependency, IMP-01-first-conversation.mjs and .txt under evidence/. Plan and detailed recovery request in implementation-handoff.md.
- IMP-01: isolated Codex 0.179.0 app-server + loopback stand-in. Empty existing Default sessions directory: resume survives Remove. Missing: not found before and after Remove, rollout lost. No real-account actions. No other runtime or product validation claimed.

### IR-002 — History recovery and account-specific presentation

- Prior IR-001 Design Impact (DI-001). Trigger: Architecture Reviewer round 4 ARCH-REV-004 Pass, SR-006, plus Solution Designer's ordering addendum. Current Design Impact DI-002/003 to Solution Designer. Large / High unchanged. CRR/API-REV/DR N/A.
- UC-001–010 checkpoint: 4e001802ed adds runtime-accounts, shared-store preparation and credential environment leaf. a2dd01a419 begins server account/status actions, launch/restore and movement, removal checks, GraphQL, failure label contracts, trace, replay and web folding. Not built, rendered or ready for review.
- IMP-02 MP-004 real agy 1.6.1 placed the database and sidecars in Default (location only). IMP-04 production manager: Codex resume after Remove now succeeds with or without prior sessions, closing the IMP-01 reproduction at that boundary (AC-014). No real-account actions.
- DI-002 (REQ-006/007, AC-007/008): IMP-03 reproduces wrong-account resets on Continue and reload; a label alone does not select the failed process's usage. DI-003 (AC-013): UXJ-009 depends on account presence while UC-010's file read is forbidden. Required decisions in implementation-handoff.md.
- Evidence 3183d9647a, 42c8efac2e. IMP-05 catalog OK, ticket comparison zero new reciprocal pairs, integrated comparison unavailable. Four cycle advisories, three size fixes, test/fixture, UI and integration work remain for rework.
