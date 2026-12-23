# Docs Sync Report: autobyteus-39 (app chat voice)

## Scope

- Ticket: autobyteus-39, `app-chat-voice-input-39`.
- Trigger: `/code_reviewer`, CRR-004/CRR-005 and API-REV-002 Pass on the merged tree.
- Bootstrap base: `origin/personal` @ `e19bc82c07`.
- Integrated base used: `origin/personal` @ `6303ae9239` (merge `0f4ddbb108`); product and test sources as at `ff7a9bb2e5`.
- Post-integration verification: `release-deployment-report.md`, Rerun plan.

## Why Docs Were Updated

- Summary: implementation wrote the feature's docs and glossary entries on the branch. Delivery audited them against the merged tree; they match. Delivery's only doc edit is the merge resolution in `remote_access.md`.
- Why they are long-lived: a new page-to-host contract, a rule for when an app may start the microphone, and what an existing application needs.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | new terms | `Updated` (on branch) | App chat dictation, Microphone notice |
| `autobyteus-web/docs/applications.md` | host rules, phone | `Updated` (on branch) | |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | contract grows | `Updated` (on branch) | |
| `autobyteus-web/docs/remote_access.md` | phone Applications and dictation | `Updated` | conflict resolved: menu wording, dictation clause, Accounts entry |
| `autobyteus-web/docs/electron_packaging.md` | voice capture owners | `Updated` (on branch) | |
| `docs/custom-application-development.md` | app developers | `Updated` (on branch) | "Dictating a message", Lead Radar named |
| SDK and contracts `README.md` | public surface | `Updated` (on branch) | |
| `TESTING.md`, `TEST-CATALOG.md` | new probe and phone case | `No change` | both sit in existing groups' folders; `check:test-catalog` passes |
| `DESIGN.md`, `RELEASE.md` | project rules | `No change` | no new principle or release step; no release made |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Isolation | The page gets state and words only; AutoByteus records | `requirements-doc.md`, `design-spec.md` | contract doc, developer guide |
| Start and discard rules | When a dictation may start and when its words are dropped | `requirements-doc.md` (REQ-006, REQ-008, DEC-005) | `applications.md` |
| Adoption | SDK later than 0.5.0, an AutoByteus release with the host change, rebuild and reinstall | `requirements-doc.md` (REQ-010 to REQ-012) | developer guide |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| One unsent-text box for a whole chat panel | Unsent text kept per conversation | developer guide, "Drafts" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: ask `/project_task_manager` for merge clearance (`merge-plan.md`).
