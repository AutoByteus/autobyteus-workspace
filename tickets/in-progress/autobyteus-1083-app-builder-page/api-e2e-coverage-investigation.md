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

## API-REV-002 independent group pick
From 53ddf406b0..59e7838c8f, no merge. TESTING.md unchanged, same project
instructions and test catalog. SR-010 and CRR-005: app-pages (open shell and
card recovery), app-catalog (all sources), app-runtime (revision and readiness),
app-config and extensions (setup host), conversation-view and app-builder
(link and selection), phone (same destination), web-shell (store lifecycle),
build-release and desktop-shell (DEC-017), others always. Prior wider union
stands for unchanged seams.
IR-005 plan agrees; keep union, no renamed expectations. New mounted tests
IMP-17 cover both failures; extend listing probe for cross-window refresh if
not covered. Use temporary adaptation of the same probe for fresh npm create,
desktop launch, role pairing and signed fixture integration: these require
external package, server data socket, browser routing and disposable profiles.
No provider. Production phone by mobile-shell-probe.mjs method. No new
legacy or persisted-data branch, previous decision unchanged.

### Rerun cases and reality checks, SR-010
| ID | Plan | Reality |
|---|---|---|
| R | Reuse IMP-17..19, CRR-005 1376 plus unaffected earlier R, API-01/02/03a/04g/04o/06 and 05 model, draft, history and language proof; no changes there | No user sequence |
| API-05F | UC-004/008/010, AC-015, desktop link after bad version, reason vs missing, open page refusal and repair, reader no diagnostic | Passed |
| API-05M | UC-014, AC-014/016: source and controls without focus, owner, reader and closed page; second owner changes listing | Passed |
| API-05 | AC-007,014,008: Task to DONE and live list, name, link, removal, New chat | Passed |
| API-03/03c/03e/03b1/03b2 | Shell, setup, catalog and running app probes reached by new reads | No user sequence |
| API-04d | Clean package as in release-desktop.yml and TESTING.md, embedded server and short app walk; DEC-017 | Passed |
| API-04m | Production demo via iOS script | No user sequence |
| API-04p | Paired /mobile, AC-001/009, SR-010 refusal and retry, production web | Passed |

05F/M: original cases and timings still apply. Owner checks Settings while
iterating on a build. A reader follows the same link. A second owner window
installs an app; observer needs its up-to-date availability (no simultaneous
writes). 05: user checks work after Task finished. 04d: maker installs and
tries own app. 04p: reader opens answer on phone, retries after repair.
All zero coincidences. No timing held; scripted text and local signed publisher
only. Reuse shell layout cases, actual navigation already proved. No merge.

API-03 P03 durable delta: CR-009 crossed two catalogs, and only the in-window
action was protected by an existing node test. Add a passive second owner page
to the existing signed-list install. Same API-05M reality check; assert version,
offer disappearance and Remove without refocus. Use the CLI observations for
the strict clock, not the time the signed download takes on a test runner.
Per the DEC-017 quiet slot, do the builds as soon as the real-node reproductions
are done; rerun the remaining catalog probes afterwards.

Observation while resetting the API-05M fixture (not a failed planned
acceptance case): after a complete uninstall and new install, an old
individual Settings URL still shows "Application not found". See FU-007.
AC-014 specifies App Builder list, Applications and chat; SR-010 extends
the detail page to refusal and repair, not resurrection of a deleted app.
All those checks passed. The old detail-by-ID mechanism also needed a
navigation to read the same ID again; no claim of a run on base.

### API-03 P15: durable real-node check for the refused-app page (added 2027-01-02)
Planned after the delta scored 94.6%: the AC-015 failure of API-REV-001 is now
guarded only by mounted tests that mock the node's answers. Add P15 to
application-listing-probe.mjs (group app-catalog, which already owns install,
reload and refusal of packages): a folder app's page open, the folder's version
becomes unusable (a slot names a team that does not exist), Reload on its card;
the open page and a reader's page must name it and say why; repaired, Reinstall
on the card, the open page follows. Reality check: API-05F's (UC-004/008, AC-015,
the maker changes the app and reloads it, then looks at its page): Passed.

### Phone probe on the production bundle (added 2027-01-02, after the restart)
Found on re-reading TESTING.md: behaviour the phone also offers is proven by a
case in `test:e2e:mobile-shell`, and the selected group `phone` had its probe
unrun on this ticket although IR-005 changes the phone's application host. API-04p
used a temporary harness. Added:
| ID | Plan | Reality |
|---|---|---|
| API-04s | The probe's existing application cases (MSP-39, 68, 72, 86, 98, 781, 789, 816, 986, 996-6, 1001, 1003, 1029) on this bundle | No user sequence |
| API-04t | New durable case MSP-1083-1: a chat link opens the app on the phone; a version that cannot be used is named with its reason; repaired, Try again opens it; removed, the link turns to text (UC-004/008/010, AC-009, AC-014, AC-015; scenario S-6) | Passed |
Group `ios-app` ("a phone screen or the demo build its UI tests drive"): decided
after these, with what they show.
| API-04i | Group `ios-app`, which the catalog names: both conditions hold (a phone screen and the demo build its UI tests drive changed; no native code did). Build the app with this demo build; run `DemoUITests` and `ApplicationsRealNodeUITests` (real node of this source) on a simulator of my own. Not run: core, hosted, smoke and media tests, which drive unchanged native code or a stand-in page | No user sequence |

### Group evaluation (API-REV-002)
Judged from the groups' files and from running them. IR-005's changed specs sit in app-pages and phone; this round's test
changes are in app-catalog (listing probe P03, P15) and phone (`MSP-1083-1` and its registration). Each group still
holds one feature: app-catalog already owns installing, reloading and refusing packages, and P15 enters through its
card's Reload; phone owns every phone screen and flow. No split or move, and the plan (keep the union) needs no
correction. `ios-app` was added to the pick for the changed phone screen and demo build and was run (API-04i).
`android-app` is not needed: its device tests load their own fixture pages, not the product's phone screens.
`check:test-catalog` OK after the changes.

## API-REV-003 — CR-010 (test-code review CRR-006, Local Fix)
Source unchanged (91add45702); HEAD 40c10dbfc6 adds review documents only. No product defect; API-REV-002 results stand.

| Existing test | Decision | Why |
|---|---|---|
| `autobyteus-web/tests/e2e/workspaces/workspace-responsive-probe.mjs`, `validateApplicationEnteredBoundary` | Needs Update | Opens a ready app's card and then waits for the settings page's header. Since AC-015 the card goes straight into the app, where no header is drawn, so the probe would end without results |

Correction: settings page by the card menu's Settings, back to Applications by the navigation, app by the card. Same
things proven: shell and navigation at 700x700, no workspace-only surfaces, the controls menu, leaving by Applications.
If the card lands on the settings page instead of the app, the probe says why rather than timing out.

Group `workspaces` was already picked; only its probe reaches this change (the reviewer searched all packages; my own
grep agrees: the other probes open the settings address directly). My API-REV-001 search for what the change made
untrue missed it: I corrected the probes that failed when run and never searched every test for a card click.

| ID | Plan | Reality |
|---|---|---|
| API-07 | Whole `test:e2e:workspace-responsive` against an isolated node with one ready app (configuration fixture, one optional field) and a web dev server: first the uncorrected file, to see CR-010 happen, then the corrected one. Any other failure is also run on base 6db0e7a26c | UC-004, UC-008 as written for the application part; the rest is an existing suite |

Result: API-07 Pass. Both picks unchanged (`workspaces` already in them); the correction changes no file's group, and
`check:test-catalog` is OK. `workspaces` still holds one feature: this probe checks the workspace page's layout at
18 sizes and the shells around it. Found on the way, old and outside the ticket: FU-009.
