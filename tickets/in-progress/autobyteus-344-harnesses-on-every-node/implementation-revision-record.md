# Implementation Revision Record

The current code and [implementation-handoff.md](implementation-handoff.md) are authoritative; this record only locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design-spec (SR-003, corrected by SR-004) after ARCH-REV-002 pass; round 1 | N/A | Initial Baseline | SR-001, SR-003, SR-004, ARCH-REV-001, ARCH-REV-002 | Implemented; routed to Code Review |

## Revision Entries

### IR-001 — Node installs: agent runtimes installed and updated on every image node

- Triggering role, report path, and round: Solution Designer, [design-spec.md](design-spec.md) with [design-review-report.md](design-review-report.md) (ARCH-REV-002, pass); round 1.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: the implementation described in [implementation-handoff.md](implementation-handoff.md), commit given there.
- Related solution revision IDs: SR-001 (requirements), SR-003 (design), SR-004 (agy switch value `true`)
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001…UC-013, AC-001…AC-013, C-1…C-11, DS-001…DS-009.
- Implementation delta:
  - Server: new `runtime-management/agent-runtime-installs/` (store, state, shims, catalog, private Node, package install, policy, start step); installer port `AgentRuntimeInstaller` with `UserInstalls` and `AgentRuntimeNodeInstalls`; the status service drives the port (install, use previous, skipped version, copies-changed re-check); GraphQL `agentRuntimeInstallMode`, `useAgentRuntimePreviousVersion`, row `previousVersion`/`skippedVersion`, new refusal codes; `checksAgentRuntimes` replaces `desktopEmbeddedNode`; automatic default from the policy; `AUTOBYTEUS_TEMPORARY_COMPUTER=1` for temporary computers; `writeAtomicTextSync`.
  - Web: install mode in the automation store; Update/Install/Use previous version on any window of a node with node installs; skipped and install texts (en, zh-CN); `goBackFailed` announcement; generated types; demo list.
  - Image: after-marker layer with the private Node 24.24.0 (SHA-256 checked) and dsh at `/usr/local/bin/dsh`; `profile.d` puts the store `bin` first in login shells. System part byte-identical (level 3).
  - Launcher: FU-004 (`<node>-workspace` only when it exists, bash and PowerShell), FU-009 (`launcher-revision.json`, revision constant, notice on upgrade/update/status).
  - Docs: module docs, docker README, web settings doc, GLOSSARY.
- Changed files or areas: see the handoff's Key Files Or Areas.
- Local validation and result: see the handoff's Checks Run (IMP-01…IMP-23).
- Next recipient or routing: `/code_reviewer` (Large / High).
- Remaining limitations or risks: see the handoff's Known Risks (AC-012 pwsh proof, Windows workflow needs a push).
