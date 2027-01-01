# Implementation revision record — autobyteus-1028

## Revision index

| ID | Trigger | Findings | Classification | Related | Result |
|---|---|---|---|---|---|
| IR-001 | Architecture Reviewer, [design-review-report.md](design-review-report.md) round 3 | N/A | Initial Baseline | SR-007 → SR-008, ARCH-REV-003 | Ready for independent Code Review |
| IR-002 | Code Reviewer, [report](code-review-report.md) round 1 | CR-001, CR-002, CR-003 | Local Fix | SR-007 → SR-008, ARCH-REV-003, CRR-001 | Ready for repeat source review |

### IR-001 — Framework templates and local installs (2027-01-01)

- Prior implementation: N/A. No triggering rework finding. CRR, API-REV, DR: N/A. Large / High confirmed.
- Current authority: [implementation-handoff.md](implementation-handoff.md) and 39abc5fc48..5e1e36200f. REQ-001–014; all approved user and operational cases in the trace.
- beb8d879c4, bc9759e840: local control contract, lifecycle, package commands, repair and diagnostic tests.
- fd6f59f348: create-app entry, questions, template projects, project tool and builder selection, atomic local installs and Studio watch.
- 8b74cf6998, 48444ed922: five-package workflow, licensing, template checks and documentation. No version bump or publication.
- fd3e85e99a, bd24200182, 74dfabd89d: focus reads and retained usable Applications cards, coalescing by node and catalog/navigation tests.
- 2ba803e81d, c4ba322a24, 5e1e36200f: responsive chat spacing and icon, Vue and Vite resolution in the workspace, runnable plain fixture tests.
- Implementation checks IMP-01–11 pass; excerpts and limitations in handoff. No new design finding. Review next; live agents, isolated desktop and release/fresh-start checks remain for independent validation.

### IR-002 — Retain Available during the first installation (2027-01-01)

- Prior result: [CRR-001](code-review-revision-record.md), round 1 at 53e433267d, Fail (Local Fix). Current: implemented and checked, back to Code Reviewer. SR-007/008 and ARCH-REV-003 unchanged; API-REV and DR: N/A. Large / High confirmed.
- CR-001 (UC-017, REQ-014, AC-022): b33daeedfb, autobyteus-web/pages/applications/index.vue and pages/__tests__/app-pages/applications-recovery.spec.ts. The spinner now depends on whether the catalog has been read, not its length. The new test holds a focus read pending after an empty result and then supplies the first card. d26e2121a7 installs the real memory router and active Pinia in the recovery fixture.
- CR-002: [handoff, Test Impact Plan](implementation-handoff.md#test-impact-plan) accepts the six Vitest runners’ Vite 8 peer; no dependency or product change. IMP-13 maps their groups and reviewed results; unrun suites are selected, not counted as passes.
- CR-003: b33daeedfb updates TESTING.md, backend SDK and computer-desk READMEs and devkit comments in template-materializer and load-application-devkit-config. No change to existing applications, Docker or 0.2.0 history.
- IMP-12 failed on the old page, passed after the fix (8 cases, final recovery fixture 7/7); IMP-14 gates pass. See [checks and limitations](implementation-handoff.md#checks-run). Real desktop, live agent, packed interactive creation, Studio edits, released-host and frozen build checks remain downstream.
