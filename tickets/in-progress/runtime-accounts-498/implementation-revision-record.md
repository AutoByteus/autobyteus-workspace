# Implementation Revision Record — runtime-accounts-498

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, design-review-report.md round 3 | N/A → DI-001 discovered | Initial baseline / Design Impact | SR-004, SR-005; ARCH-REV-003; CRR/API-REV/DR N/A | Blocked for design recovery |

### IR-001 — First-use history retention

- Prior: N/A. Current: Design Impact to Solution Designer, Large / High unchanged.
- Approved REQ-006, REQ-008, UC-002/003/004/007, AC-005/009. The prototype's existing-entry-only rule leaves the first vendor history on a removable account. SR-005's write boundary does not authorize creating history in the Default store.
- Delta: no product code. Commit 139ad22cb5 captures the unchanged E-20 walk.mjs dependency, IMP-01-first-conversation.mjs and .txt under evidence/. Plan and detailed recovery request in implementation-handoff.md.
- IMP-01: isolated Codex 0.179.0 app-server + loopback stand-in. Empty existing Default sessions directory: resume survives Remove. Missing: not found before and after Remove, rollout lost. No real-account actions. No other runtime or product validation claimed.
