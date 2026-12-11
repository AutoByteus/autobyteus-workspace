# Docs Sync Report — autobyteus-774

## Scope

- Ticket: autobyteus-774 — the Applications page, Applications always on, Configure on the run settings card (Project Task autobyteus-774)
- Trigger: `/code_reviewer` handoff after CRR-004 (source, IR-003 Pass) and CRR-005 (test code, Pass); API/E2E API-REV-002 Pass at 96%
- Route: `Code Review` (`task_size` Large, `architectural_risk` High; architecture review ARCH-REV-001..004)
- Bootstrap base reference: `origin/personal` `f527ea0a18`
- Integrated base reference used for docs sync: `origin/personal` `a5fd91882b` (16 commits: autobyteus-779's editable test vault, and a docs-only compaction note), merged into the ticket branch at `ba200a6fea`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (Initial Delivery Integration Refresh), logs in `evidence/delivery/RR-1..RR-5`; all pass

## Why Docs Were Updated

- Summary: the implementation stage already rewrote the docs for the behavior it changed (web `applications.md` and `settings.md`, server `applications.md`, `application_listing.md`, `application_orchestration.md`, `application_backend_api_gateway.md`, `agent_runtimes.md`, `grok_build_runtime.md`, `node_access_model.md`, SDK READMEs, the custom application guide, GLOSSARY, design cases) and removed `application_capability.md`. Delivery audited those against the integrated code and the evidence, and closed what was left.
- Why this belongs in long-lived docs: the page, the always-on rule, the retired `ENABLE_APPLICATIONS` setting, the Configure panel's rules, the tolerant application-entry reader and the launch-readiness rule for Antigravity and Grok are behavior later tickets build on.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules (rule 9 on published contracts, rule 12) | No change | The ticket applies rule 9 (clean cut for the GraphQL capability, tolerant reader for frozen package files). No rule is wrong or missing. |
| `TESTING.md` | Project testing guideline | No change | Rule 2 and QR-003 are applied by the ticket's checks; the harness change that makes it automatic is FU-003, Task autobyteus-783 (TESTING.md › Browser probes is that Task's to change). The base's own edit (autobyteus-779) came with the merge. |
| `RELEASE.md` | Project release guide; the ticket changed two sentences (`d37a35a84a`) | No change by delivery | The two sentences now read "The Applications page offers applications only from AutoByteus's signed listing" (Applications listing check) and "the Applications page" (AutoByteus applications listing). Both state a fact the ticket changed, as the requirements doc's Scope Guardrail allows. No rule changed. |
| `GLOSSARY.md` | The ticket renamed where the list is shown | No change | Line 449 already says "shown on the Applications page as the applications available to install". |
| `docs/design-cases.md` | Cases 46–48 from this ticket collided with autobyteus-779's Case 46 on the base | Updated (merge) | Kept 779's Case 46; this ticket's cases are now 47, 48 and 49, each with a "Cited as Case N in autobyteus-774's records" note, as Case 44 does. |
| `docs/custom-application-development.md` | SDK contract change | No change here | The compatibility table row for SDK 0.2.0 is added in the SDK release step (RELEASE.md, Application SDK packages, step 2), with the minimum AutoByteus version that step writes; see the release report. |
| `autobyteus-web/docs/applications.md` | Describes the page and Configure | Updated | Added what runs the page (`pnpm test:e2e:application-listing`) and the node's half of Configure (`application-launch-settings.e2e.test.ts`). The rest was written by implementation and read against the code and the probe results. |
| `autobyteus-web/docs/settings.md` | Settings lost its Applications section and the switch | No change | Read: "Settings: No Applications Section" (line 944) and the Server Settings text agree with API-02 P10. |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_listing.md`, `application_orchestration.md`, `application_backend_api_gateway.md` | Retired setting, listing fetch rule, saved settings realigned, routes removed | No change | `applications.md:299` (CR-004) reads correctly: the setting is retired, an existing `.env` line is removed at start, writes are refused (API-02 P01). `application_listing.md:126` says the list is fetched when the Applications page opens. |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` (Application Launch Readiness), `grok_build_runtime.md` (Known limits) | IR-002: Antigravity and Grok readiness | No change | Match LS-06 (API-04) and S05 (API-03): signed in → runnable, signed out → `SIGN_IN_REQUIRED`; the "not runnable" limit is gone. |
| `autobyteus-server-ts/docs/modules/application_capability.md`, `docs/modules/README.md` | Module removed | No change | Gone, with its index line. |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NAS-60 names the page that calls the owner operations | No change | Reads "The Applications page". |
| SDK READMEs, devkit README and basic template README, `applications/*/README.md` | The entry shape and "Install from the Applications page" wording | No change | Match the contract sources and the devkit's tests (IMP-11, API-08: `# pass 102`). |
| Docs searched for the retired terms (`ENABLE_APPLICATIONS`, `applicationsCapability`, `setApplicationsEnabled`, `Settings → Applications` and its variants, `supportedLaunchConfig`, `allowedExecutionResource*`, `selection-preview`, `available-execution-resources`, `SAVED_MEMBER_TOPOLOGY_STALE`) | AC-011; checked again on the integrated tree, with other phrasings | No change | Only statements that the thing is retired or gone, the design cases, and old tickets' records remain. `application_orchestration.md:98` ("may carry other keys") and `:125` (`resource_ref_json` no longer read) are true. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/design-cases.md` | Merge resolution | Cases 47, 48, 49 (this ticket's former 46–48) after 779's Case 46; citation notes | Two tickets took the next free number on separate branches |
| `autobyteus-web/docs/applications.md` | Addition | The page's browser probe and the node's launch-settings E2E are named where the page and Configure are described | A reader who changes the page or Configure should find what proves it |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The page joins installed apps, the signed list and the installs by package ID | Why the Applications page needs three stores and what it keeps itself (marks, Reload/Remove progress) | `design-spec.md`, `implementation-handoff.md` | `autobyteus-web/docs/applications.md` › The Applications Page (written by implementation) |
| Configure is the run settings card with app-specific limits | What the card shows for an app's agent, team and members; the W1–W6 saving rules | `design-spec.md` (W1–W6) | `autobyteus-web/docs/applications.md` › launch setup; `docs/design-cases.md` Case 47 |
| Tolerant reader for application entries; saved member settings realigned | The node accepts packages with the retired entry keys and ignores them; a saved row's `resource_ref_json` is no longer read; saved member settings follow the team | `design-spec.md` Persisted Data Decision | `autobyteus-server-ts/docs/modules/application_orchestration.md` |
| Launch readiness reads Antigravity and Grok sign-in | Why a check that grew its input needed a walk over every newly reached value | `code-review-report.md` CR-005, SR-008/SR-009 | `agent_runtimes.md`, `docs/design-cases.md` Case 49 |
| `ENABLE_APPLICATIONS` is retired | Removed from `.env` at start, writes refused (`retiredSettingNames`) | `requirements-doc.md` DEC-002 | `autobyteus-server-ts/docs/modules/applications.md`, `autobyteus-web/docs/settings.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Settings → Applications, `ApplicationsManager.vue`, `components/settings/applications/*` | The Applications page (`pages/applications/index.vue`, `applicationsPageStore`, `ApplicationCard`, `ApplicationAvailableCard`, `ApplicationInstallDialog`, `ApplicationRemoveDialog`, `ApplicationInfoDialog`) | `autobyteus-web/docs/applications.md` › The Applications Page; `settings.md` › No Applications Section |
| `ENABLE_APPLICATIONS`, GraphQL `applicationsCapability` / `setApplicationsEnabled`, `applicationsCapabilityStore`, `feature-flags.global.ts`, `ApplicationsFeatureToggleCard`, `application_capability.md` | Always on; the setting is a retired name | `applications.md` (server and web) |
| Chooser-era Configure: `selection-preview` and `available-execution-resources` routes, `useApplicationLaunchSelectionPreviews`, `ApplicationTeamMemberOverrideItem`, `SAVED_MEMBER_TOPOLOGY_STALE`, the amber stale-team box, `supportedLaunchConfig` and the slot's `required` / `allowed…` / `name` / `description` | The run settings card in Configure; entries are `{ slotKey, defaultExecutionResourceRef }`; saved members realigned | `application_orchestration.md`, `autobyteus-web/docs/applications.md`, SDK contracts README |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release notes, finalization, then the release the founder asked for (beta, then Application SDK 0.2.0).
- Notes: problems found outside this ticket are not new; the follow-ups the ticket carries are FU-001..FU-006 in `follow-ups.md` (FU-003 → autobyteus-783; FU-005 and FU-006 → autobyteus-784; FU-001, FU-002 and FU-004 are sent by the Solution Designer when the ticket leaves the team). The existing FU-752-04 (`verify-packed` on this Mac's corepack) applies to the SDK release step.
