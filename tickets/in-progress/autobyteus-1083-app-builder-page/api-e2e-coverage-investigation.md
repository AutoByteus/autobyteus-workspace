# App Builder — coverage investigation 1083

## Independent Group Pick (before the Test Impact Plan)
6db0e7a26c..cef1d331be. Root TESTING.md and TEST-CATALOG.md. agent-builder and app-builder
(shared page, records, UI), agent-runs, teams, orgs, collaboration, streaming, run-history,
run-list, restart-resume (1/3/4/5: creation, delegation, activity, deletion, records),
composer, run-settings, user-action-requests, context-files, conversation-view
(draft, files, links and models); user-files, projects, workspaces, migrations (6, storage/read paths);
web-shell, phone, build-release, desktop-shell (menu, localization, gates, demo, generated types),
app-config, app-runtime, app-pages, app-catalog, extensions (state, setup and opening),
agent-definitions (selection), server-lifecycle, nodes, remote-collaboration (9 composition),
others always. Rule 7 includes every app-shell-stub caller as candidate; search changed GraphQL
types and owners across catalog. No general platform tool, runtime availability or prompt change.

## Basis and validity
Round 1, Large / High, CRR-003 Pass, IR-004 code 7584353503. Basis in this folder:
requirements-doc.md SR-003/006/008, design-spec.md SR-009, solution-handoff.md,
solution-revision-record.md, investigation-notes.md, product-design-request.md,
contract-check.mjs, design-review-{1,2,3}.md, approved app-builder-page-1083 visual
spec in autobyteus-web-design, design-review-report.md, architecture-review-revision-record.md
ARCH-REV-004, implementation-handoff.md, implementation-revision-record.md, code-review-report.md,
code-review-revision-record.md and follow-ups.md. No earlier execution/delivery.

Union with IR-004 Test Impact Plan including definitions, runtime groups, shared shell probe
callers and unchanged consumers enumerated there. No contradiction: wide selection
is candidate coverage, not a requirement to rerun unrelated live suites. Preserve Agent Builder
record path and format and check both pages' independent history through normal readers,
no migration. No Boolean or dual-path fallback. Replaced launch/history fixtures and UI
assertions still valid including IMP-14 folded member correction. FU-004 outside scope.
Add durable frame check in app-builder, and extend built restart check in agent-builder.
Keep browser journeys as real-system probes: machine-specific signed-in agent,
temporary work and rendered states not CI fixtures. Reassess upon failure.

## Discovery and planned cases
TESTING.md (only guideline), root and server/web AGENTS.md; package.json scripts in
root/server/web, server scripts/integration-test-prerequisites.mjs, web tests/e2e probe
headers, release-desktop.yml and docs/isolated-app-instances.md. Mac arm64 Node 22,
private HOME/CODEX_HOME/data, env -i, disposable ports, only invented apps and files;
explicit --autobyteus-data, test-owned local agents package e2f6860536; remove resources.
No user desktop or settings. Respect load caps. Real model minimal, no paid computer
without safe setup. Browser proves renderer only; isolated desktop for full workflows.

| ID | Coverage | Reality |
|---|---|---|
| R | Reuse IMP-01..16 per IR-004 Checks Run and non-superseded CRR results; docs only after source, rework deltas retested there. AC-001..024 seams only | No user sequence |
| API-01 | integration prereqs + application-backend failures, built restart; DS-003 AC-003/018 | No user sequence |
| API-02 | Durable motion, including CSS negative control. DS-003,008 AC-021..024 | Passed |
| API-03 | application listing, configuration, extensions and agent-builder page browser probes AC-002,015..018 | No user sequence |
| API-04 | Fresh desktop build (generated graphql), mobile/demo build, others and gates | No user sequence |
| API-05 | DS-001..005/007 desktop, phone: package, same name, agent link, follow install/update/break/remove, list, cards, settings, languages and panel switches AC-001..009,014..020 | Passed |
| API-06 | DS-001b/006/008 live team, draft and files, delete, menu including Projects, keyboard and folds AC-010..013/019..024 | Passed |

## Reality checks
02: person follows a delegated job, toggles rows and a member to inspect other work,
then a part finishes. Script Task data and completion, sample every frame through exit;
no forced race, zero coincidences. Removing CSS only as negative measurement.
05: developer wants to improve one of two identically named projects, opens result, iterates
and removes it, switches builders to work on its agent. Observe ordinary commits without
delay; 0 coincidences. Package absence also normal first use.
06: user reviews progress including opening worker from its Project, sends a file from
the page while preserving an unsent note in chat, cancels remaining work. Wait for
observable work and responses, no artificially short window; 0 coincidences.

API-01/02 delta: the restart assertion belongs in the existing agent-builder built
sequence (new app after pre-existing agent/team, then unreadable older file). For AC-021
extend run-list instead of duplicating its motion harness in app-builder: same feature
of run tree disclosure, one server, one browser, same CSS reference outside the lists.
Catalog now names it. Adapted IMP-11's temporary fixture/measurement; use timestamps
within the last day because the real rows hide older conversations on unrelated routes.
Old fixed fixture dates omitted the design team on the probe route; not a product failure.
Only the disposable clone's CSS was disabled in the negative control and it was restored.

API-03 validity correction (before rerun): P03 waits for an exact detail URL
for a ready app, P06 expects another intermediate Open, P11/12 prohibit even
Settings. Those expectations contradict AC-015/016. Assert direct host + visible
frame for ready apps, first Settings and absence of owner actions instead.
Cross-search card/button callers and both translations adds API-03b: NL-11
(double Open) and FM-09 (old Chinese Configure), run name-language and full-mode.
Reality: existing application opened by person with or without install rights,
also Chinese menu; no race, no coincidences; scripted workspace/app content.
Other label matches in logs/comments or programmatic IDs are not UI selectors.
Record API-03 separately as API-03 (listing), API-03c (configuration),
API-03e (extensions), API-03a (Agent Builder); API-03b as API-03b1 (name)
and API-03b2 (full mode). These are repository journeys in their probe-owned
environments, unchanged triggers. API-04d desktop, API-04m mobile/demo, API-04g gates.
API-03e: both returns to extension status require the settings page even
though the app can run. Choose Settings in the card menu instead of opening
the app. Keep the actual install, link, status and panel assertions.

## Group evaluation
Inspected the changed names/owners against catalog folders and the run results, including the
shared fixture callers. Agree with IR-004 on these features; no split or move. Added run-list
to the evaluation for API-02. Probe changes correct what users now do, not product behavior.

| Group | One feature? Why |
|---|---|
| agent-builder | Yes: the Agent Builder's own runs, selection and history; the new sibling run is a guard against contamination. |
| app-builder | Yes, the new group's 8 files cover choice, submission, deletion and opening from this page, not general Projects operations. |
| agent-runs | Yes: provisioning a single root, including the page it came from. |
| conversation-view | Yes: display and interaction with a message, including links. |
| teams | Yes: creating and viewing a team, not delegated worker visibility. |
| collaboration | Yes: association and visibility of related worker runs. |
| run-history | Yes: persisted grouping and retrieval, agnostic to how rows render. |
| run-list | Yes: visual expansion of the tree and its Task rows, in the Runs view and both builders. |
| workspaces | Yes: tools and run selection in a workspace, not a builder launch. |
| app-catalog | Yes: installs and their provenance, including project folder and available card actions. |
| app-runtime | Yes: availability, worker execution and change notification; worker cases genuinely passed with the built fixture. |
| app-pages | Yes: app surfaces and controls, including localized names across entry points and full mode. |
| phone | Yes: mobile gating and phone rendering/opening, distinct from desktop. |
| web-shell | Yes: shell navigation, sight after selection and side panels. |
| app-config | Yes: configuration and prerequisites, including access from Settings after extension status changes. |
API-04o: other global guards outside IMP-07/08 and CRR-001 checks, including new
fixture imports. No user sequence (static or test infrastructure). Keep demos and
desktop serialized. Native video node is a fixture launcher, not an assertion.

## DEC-017 order
API-04d preparation only for now. API-05 and 06 first against one browser with
the real development renderer and built server, temporary harness from agent-builder
probe including AGY for repeatable real Task handoff and a single live builder
for same-name app creation/selection and authored link. Use e2f6860536 archive.
No running desktop, other computers or background service changes. Desktop short
walk and demo production build only under the conditions in evidence-decision-DEC-017.md.

API-05F focused reproduction AC-014/015: send the Markdown while the app
is healthy, then reload with a bad bundle reference as in API-05, click
both earlier message links and compare the two server queries. Repair and
repeat, then remove. Ordinary update and reuse of a chat; zero coincidences.
Only the text response scripted; no delayed request.
API-05M AC-014/016: after an app appears, open its card menu to remove it.
Normal folder install and removal; no overlap, delay or coincidence. Compare
open owner page with the same page freshly opened; server package read is control.

## DEC-017 after section 1
Next Round: API-04d beyond preparation, API-04m including paired AC-009.
The build needs a confirmed quiet window; this product needs correction first.
Keep the same limits and do not trade the shell for browser-only proof. For
pairing use mobile-shell-probe.mjs (production phone UI, private address routed
to loopback), not the user's phone. Use New chat with the API-05 fixture reply.
The API-05F/05M controls held no request and scripted only reply text (05F).
Add regression checks at both failed boundaries when fixing and replay those
journeys with a CLI install, not only an in-window package action.
