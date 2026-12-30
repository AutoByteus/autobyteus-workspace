# Implementation Revision Record

| Revision ID | Trigger | Findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design-review-report.md](design-review-report.md), round 2 | N/A (baseline) | Initial Baseline | SR-001–004, ARCH-REV-001–002; CRR, API-REV, DR: N/A | Ready for independent source review |

## IR-001 — Run a level 3 package on existing installations

- Prior result N/A → implementation complete. Architecture passed SR-003. The user's SR-004 changes delivery only; carry UC-008 / REQ-009–010 to delivery for the one beta and post-release Windows check.
- REQ-001–008, UC-001–007: b6591759dd wrote the image level into the package and showed a Docker instruction on Windows. 93533162a5 separates those facts, guards the Windows maximum and tests the actual package before signing on each native architecture. 427814dc9b fixes the test fake's create path. 1f52b8ebc5 passes both refusal codes through one Windows failure event and localizes the reason and details. 75fb95f12e updates the four guides and case 98, including AR-004's independent package and recovery wording.
- [Implementation handoff / checks](implementation-handoff.md#checks-run): real arm64 refusal → same package accepted with only systemLevel changed; local release-step, starter, Windows and rendered checks. Medium / High unchanged. No user setup touched. Signed upgrades, branch builds, x64, WSL data and actual beta remain downstream. No passing startup check can prove availability of a tool first used later.
