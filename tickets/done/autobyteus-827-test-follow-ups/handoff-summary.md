# autobyteus-827 — five test follow-ups

Small / Low, direct; independent reviews not applicable. SR-003 → IR-002 → API-REV-001 → DR-001.
User decision DEC-002: keep refusing messages during Team stop. Only the story waits, on the bound peer Team’s actual end record. No product change.

- §5.1 reached S27 under normal and 1.5 s shutdown; S19 produced the closed-resource refusal in both.
- Held and queued input history runs on both page types. Two stale row mocks removed; eight row tests pass.
- Demo passed four probes at three sizes. Extra error text, a blank screen and zero populated conversations still fail.
- SDK message box passed 97/97 on Chrome 159. The probe explicitly rejects Chromium 145.
- Migration order already fixed on personal. Five order tests and 148 related checks passed. No migration edited.

Evidence verified (96.4%); no user check or accepted unverified criterion. Scripted CLI on Mac, not original Linux host; Chromium 148 not directly measured. See api-e2e-execution-coverage-report.md and release-deployment-report.md for proof and scope. Delivery merged origin/personal 554a1c0a34 into 75b2a3eee3 and passed integrated checks, including web typecheck in a clean worktree. Repository target personal; no release requested. Use the finalization receipt in release-deployment-report.md for final commits and cleanup.

Nonurgent follow-ups in follow-ups.md: FU-001 possible Org restart during shutdown (unmeasured), FU-002 process-table timeouts under load, FU-003 additional evidence for autobyteus-1001 FU-004. Historical in-progress paths in evidence refer to this archived folder; temporary raw diagnostics are not required.
