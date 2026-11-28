# Docs Sync Report — autobyteus-670 (release-hold-fixes-670)

## Scope

- Ticket: `release-hold-fixes-670` (Project Task `autobyteus-670`, requested by `/project_task_manager`: the release hold). Two no-behavior-change fixes: the phone demo's coverage list names `SetUsageLimitSwitchEnabled` as unreachable with the reason `settings` (REQ-001), and the Nodes row's sandbox label sizes by the app's rem scale, `text-[0.6875rem]`, instead of `text-[11px]` (REQ-002).
- Trigger: API-REV-001 `Pass` (97 %); `task_size` `Small`, `architectural_risk` `Low`, direct route (no architecture or code review).
- Bootstrap base reference: `origin/personal` `730ccd18bb`.
- Integrated base reference used for docs sync: `origin/personal` `730ccd18bb` (the base has not moved; no merge was needed).
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; `release-deployment-report.md` lists it.

## Why Docs Were Updated

- Summary: **no long-lived doc was updated.** The ticket changes one JSON entry and one CSS class; both land in places the docs already describe in general terms, and the general terms stay true.
- Why this should live in long-lived project docs: nothing new does. The rule that a GraphQL operation the phone never sends is listed in `unreachable-operations.json` with a reason is already written down (`autobyteus-web/docs/remote_access.md` and `TESTING.md`), and the check that enforces it (the demo coverage spec and the demo build) is what found the gap. The ticket applies it; it does not change it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; rule 9 (no compatibility), rule 12 (build-only runs for build steps and gates) | No change | The ticket applies them; the build-only run (`DEL-08`) is rule 12's proof |
| `TESTING.md` | The demo operation coverage rule; "Fresh-start build" | No change | Its rule covers the ticket: the coverage spec and the demo build ran (delivery `DEL-04`, `DEL-07`, CI `DEL-08`); none of the three changed files is a build input, and API/E2E ran the demo build from a fresh clone anyway (API-001) |
| `RELEASE.md` | Finalization and release rules; "Build-only release run" | No change | Read from the branch; unchanged by the ticket |
| `autobyteus-web/docs/remote_access.md` (line 221 and the phone's feature gates) | The doc of the demo's coverage rule and of `unreachable-operations.json` | No change | It already says an operation the phone never sends is listed with a reason; the `settings` reason already names "model routing" (the mutation belongs to the Model Routing panel, which the phone's `desktopSettings` gate keeps off the phone: API-002) |
| `autobyteus-web/docs/` (the Nodes page, Text size) | Whether a doc describes the sandbox label's size | No change | `remote_access.md` line 26 mentions the phone's Text size, not this label; no doc names the label's font size |
| The fixed-px font audit (`tests/integration/app-font-size-fixed-px-audit.integration.test.ts`) | The rule "no `text-[Npx]` class in settings or chat" | No change | It lives in the test, with its own header comment; no doc restates it. The ticket brings `NodeRow.vue` into line with it and loosens nothing |
| `docs/design-cases.md` | A design case the ticket may add | No change | Nothing new was learned about a design: the base failed two checks that its own change set had not run (a missed coverage entry, a fixed-px class). That is the checks working |

## Docs Updated

None.

All statements were checked against the code on the branch: `unreachable-operations.json` (the entry, under the `settings` reason, between `SetUpdateChecksEnabled` and `StartAgentRuntimeSignIn`, sorted as its neighbours), `NodeRow.vue` line 39 and its spec's assertion, the demo build's output (`The demo answers all 265 compiled operations`), and API/E2E's rendered label (11 px at the default Text size, 12.375 px at Large, 13.75 px at Extra large).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The demo's unreachable list and the demo build | A new GraphQL operation must be answered by the phone demo or listed with a reason; the demo build, not the spec alone, is the authority, and `release-ios.yml` runs it twice | `design-spec.md`; autobyteus-669 `DEL-08` | Already in `TESTING.md` and `remote_access.md` (no change) |
| Font sizes by rem | A fixed-px size does not follow the user's Text size; the audit keeps settings and chat on the rem scale | `design-spec.md`; autobyteus-541 FU-001 | The audit's own header (no change) |

## Final Result

- Result: `No impact` on long-lived docs, with the rationale above.
- Rationale: the ticket changes no behavior a doc describes: the phone's behavior is unchanged, the label looks the same at the default Text size (and now follows the Text size, like the name beside it).
- Follow-up needed: `None` for docs.
