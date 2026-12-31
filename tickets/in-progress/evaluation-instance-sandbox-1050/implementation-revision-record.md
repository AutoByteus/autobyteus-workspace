# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 3 (pass) | `N/A` (`AR-006` handled) | `Initial Baseline` | `SR-005`, `SR-006`, `ARCH-REV-003` | Implemented; ready for code review |

## Revision Entries

### IR-001 — Evaluation instances run in the system's light sandbox

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 3
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `task_size` Medium, `architectural_risk` High, both confirmed
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-007; UC-008 and UC-009 pass through
- Implementation delta: the instance starts through a launch file into `sandbox-exec` or `bwrap`; the folders rule; the Mac's stand-in `ps`, `pgrep`, `pkill`, `top`; the check with `withoutSandbox`; `workFolder`
- Changed files or areas: `autobyteus-server-ts/src/evaluation-instances/`, its composition and tool text, one line of `build-studio-server.ts`, one export of `runtime-accounts.ts`, `scripts/copy-build-assets.mjs`, module document, access model (NA-8), glossary, test catalog, tests
- Local validation and result: `implementation-handoff.md`, "Checks Run"
- Next recipient or routing: by the handoff rules (Large or High goes to code review)
- Remaining limitations or risks: `implementation-handoff.md`, "Known Risks"
