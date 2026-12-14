# Docs Sync Report — autobyteus-830 (round 2)

## Scope

- Ticket: autobyteus-830, round 2: no own top row in Lead Radar (1.2.2); Proofline keeps its row and moves up (0.3.1);
  SR-005..SR-008. Round 1 (the chat button) is released; its report is in this file's history (`b8485fcf1b`).
- Trigger: API/E2E pass (`API-REV-004`); direct route (`task_size` Small, `architectural_risk` Low).
- Bootstrap base reference: AutoByteus `origin/personal` @ `b8485fcf1b`; Lead Radar `origin/main` @ `3725266`;
  Proofline `origin/main` @ `4d543c3`.
- Integrated base reference used for docs sync: AutoByteus `origin/personal` @ `90f0c0c3df` (merge `7749c0ef9f`); Lead
  Radar and Proofline `main` unchanged.
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: delivery changed no long-lived doc. Implementation already updated the two app READMEs' version lines; they
  name 1.2.2 and 0.3.1 and reached `main` with those releases, after the founder's word.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| AutoByteus `docs/`, `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Could describe an app's page | No change | They describe no app's top row; this round changes no AutoByteus code |
| Lead Radar `README.md` | Names versions | Updated (by implementation) | On `main`, released |
| Lead Radar `DESIGN.md`, `TESTING.md` | Project rules | No change | They name no top row |
| Lead Radar `RELEASE.md` | Will be followed for 1.2.2 | Needs follow-up | Still calls the repository private (`follow-ups.md` FU-003) |
| Proofline `README.md` | Names versions | Updated (by implementation) | On `main`, released |
| Proofline `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | No change | The macOS keychain dialogs in its tests are FU-006 (a helper fix) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| Lead Radar `README.md` | Version | Install lines name 1.2.2 | The round's version |
| Proofline `README.md` | Version | Install and update lines name 0.3.1 | The round's version |

## Durable Design / Runtime Knowledge Promoted

`None`: page markup and styles only.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Lead Radar's top row (mark and name), its styles and `tests/topbar-style.test.ts` | Nothing; the search-box case moved to `tests/search-style.test.ts` | — (no doc described it) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: none for docs; the releases are done.
