# Documentation sync — autobyteus-844

Large / High, independent architecture, source and test review. DR-001 after merging personal (bootstrap 9d476b17dd → implementation 1100d70291 → 940936fd26) into the ticket at c035ab8fb0. SR-007 and PRQ-001 change scope records only. Checks: [delivery evidence](evidence/delivery/integration.log), [verification](release-deployment-report.md).

| Long-lived document | Result and reason | Authority |
|---|---|---|
| docs/custom-application-development.md | Updated: replaces blanket Try again guidance with version narrowing, optional picker, default and custom continuation paths, old-host fallback. Compatibility row belongs with the separate SDK stamp after beta publication. | Design contracts, SDK implementations and API-07/08 |
| autobyteus-application-frontend-sdk/README.md | Updated: widened read type, new actions and opt-in for custom send. | Contract 7, panel offer rule |
| autobyteus-application-backend-sdk/README.md | Updated: optional methods, queue, outcomes, no resend. | Handler context, IR-002 |
| GLOSSARY.md | Updated: conversation is per binding/member, not a new global setting. | DEC-001, design |
| autobyteus-server-ts/docs/modules/application_communication_model.md | Updated: negotiated page, all hosts, routes, outcome vs route refusal. | API-02/09 |
| autobyteus-server-ts/docs/modules/application_orchestration.md | Updated: two queued operations, distinct Agent/Team paths and existing claim. | Continuation service, SR-006 |
| DESIGN.md, TESTING.md, RELEASE.md | Unchanged: independent release compatibility rule 9 still applies. Existing catalog, typecheck, cycle, impact and release procedures work; no new policy. No data migration. | IR-002, CRR-002/003 |
| Lead Radar README.md, DESIGN.md, TESTING.md, RELEASE.md | Separate app sync with step 3 on published dependencies. Do not describe a released feature on 1.2.2. Vault-only live prerequisite PRQ-001 belongs to a separate change. | SR-007 |

The SDK no longer assumes all reads contain only v1 entries. The old panel and original page remain supported, not removed. The shared model-selection rule replaces the web-only copy; the node supplies runnable choices, not a second picker policy in the app. No claim that future router proposals are installed (FU-002). Workspace docs pass. See [handoff](handoff-summary.md) for the remaining release sequence.

SDK release: compatibility table and 0.5.0 upgrade note added at a75a9e679f, matching contracts 5/7/7/1, devkit minimum 1.5.18-beta.1.

Lead Radar 8296d1d: README now distinguishes contract-7 compatibility from the new controls, explains the current-search choice and unchanged Configure setting. DESIGN records the queue's continuation, failed-switch and work-ownership rules. No provider or lead-count claims in [app notes](lead-radar-release-notes.md). No policy edits. The live script's credential path in TESTING.md must change with PRQ-001, not by documenting an unsupported command now.

DR-002 final: PRQ-001 replaced the credential path. App release notes match published controls, listing and fallback; no additional change needed. No remaining documentation gap.
