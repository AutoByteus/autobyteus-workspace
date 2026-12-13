# Code Review Report — autobyteus-816

> The latest round, CRR-004, is the **API/E2E failure-origin review** below. It has no scorecard. The implementation review it rests on is CRR-003 (Pass, 10.0/10), kept unchanged from "Review Round Meta" onward.

## Failure-Origin Round (CRR-004)

### Failure Context

- Review Entry Point: `API/E2E Failure-Origin Review`
- Triggering report: `api-e2e-execution-coverage-report.md` API-REV-001, result `Fail`, preliminary classification `Unclear`. Commits:
  - tested build: `1946b92890`;
  - report: `cf10c3ea37`;
  - evidence: `e3522fb659`;
  - Proofline: `bc136f4`.
- Source last reviewed: CRR-003 at `40c363cd75`. Between that and `1946b92890` there is no production source change. The last source commit is `f3252b7a22`. `git diff --name-only 40c363cd75 1946b92890` lists only two server e2e tests, two phone probe files and ticket docs.
- Task size / risk: `Medium` / `High`, unchanged.
- Testing rules read: `TESTING.md`, rule 9 (line 727; same text in `origin/personal de78c96233`). Rule 9 requires the cause of every failure, and says a green rerun is not a cause.
- Failing cases, commands and evidence (all in `evidence/api-e2e/logs/`):

| ID | Command | Expected | Observed | Evidence |
| --- | --- | --- | --- | --- |
| F-01 | `env -i PATH HOME TMPDIR pnpm test:e2e` (server, serial forks) | Each built test server exits after SIGTERM | 7 × `TEST_SERVER_STOP_TIMEOUT` (15 s bound), in three consecutive server-using files: `test-vault-editing` TVE-01..04/06, `mcp-http-auth-remote-server` restart, `removed-remote-provider-leftover-startup` | `API-02-server.log` 395–455; diagnostic rerun `API-02-diagnostic.log`, 12/12 pass, 13 closes in 38–52 ms |
| F-02 | same run | API-21: Antigravity notified; API-22 follows from it | API-21 "not met within 20000 ms" (`:172`); API-22 TypeError reading `api21.codexRunId` (`:206`) | `API-02-server.log`: `RUNTIME_PROBE_TIMED_OUT … agy models, boundMs: 30000` before the file; file 28368 ms |
| F-03 | `pnpm -C autobyteus-web test:e2e:mobile-shell` | MSP-16 shows the file text | Blank file after `ERR_NAME_NOT_RESOLVED` on `cdn.jsdelivr.net/…/monaco-editor@0.55.1/min/vs/loader.js`. In the same tab, MSP-11 (Artifacts timeout) and MSP-17 (outside-file text) also failed: 6 unexpected browser errors | `API-03-default.log`; rerun `API-03-rerun.log` 4/4 |
| F-04 | same run | MSP-83-1: the card reads "Resets at …" in Europe/Berlin | reset was null | `API-03-default.log`; rerun 4/4 |

- Load: the run started at 07:52, load 13.73/10.46/19.57, 41 minutes after boot; it ended at 08:25, load 6.73/9.97/13.10. I ran nothing heavy; all of my checks are reading, `git diff`, and the logs.

### Scenario Check

None of the failing tests represents a ticket-816 behavior. AC-012 (other apps keep working) is not blocked: every runnable-app path in the same runs passed. That includes about 30 built-server files with clean stops, among them the application files that run this ticket's code, and all 816/781/789 phone cases. No in-scope acceptance criterion depends on F-01..F-04.

### Origin Per Failure

| ID | Cause | How established | Did 816 cause it? | Origin | Follow-up |
| --- | --- | --- | --- | --- | --- |
| F-01 | **Not found.** The built server missed the 15 s SIGTERM bound in a stretch of three consecutive server-using files, then stopped cleanly again. The helper records nothing about what the server was doing at the timeout, so no source can be named. | Read (`test-runtime-bootstrap.mjs` ~340-370, the log order of the 65 server-using files), Measured (durations from the log) | No. `git diff fea66302fa 1946b92890` touches no shutdown, signal, timer, vault, MCP or harness path, and the server source adds no timer, listener or `process.on`. The same built server, with 816's code, stopped cleanly in about 30 files before and after the stretch, including the application ones, and in all 13 rerun closes. | Pre-existing, outside the change (the server e2e harness or the environment under load). The cause stays open in the follow-up, with the stop diagnostics needed to find it. | FU-006 (urgent) |
| F-02 | The test's faked `setTimeout` also drives the server's 30 s vendor-command bound. `nextTick` advances 60 s while the real scripted `agy models` is still running, so the bound fires, the Antigravity record is never written, and API-21 fails; API-22 reads API-21's result. | Measured: the 30 s bound fired inside a file that ran 28.4 s of real time, which only the fake-clock advance can do. Read: the test's own comment names the hazard. The same failure was hit by other tickets on 2026-10-23, 2026-10-24 and 2026-11-06. | No: no change under update notifications or runtime management. | Pre-existing test-design race | FU-007 (urgent) |
| F-03 | The file viewer loads Monaco from public jsDelivr (`MonacoEditor.vue:9`, `@monaco-editor/loader` default paths). The loader keeps one shared promise and rejects it on `loaderScript.onerror`, so one DNS failure blanks every file in that tab. That explains MSP-16, then MSP-11 and MSP-17 in the same tab. | Read (`@monaco-editor/loader@1.7.0` `lib/es/loader/index.js` `init`) | No: the file viewer and Monaco are untouched by 816. | Pre-existing product defect (it also affects offline users), surfaced by a DNS failure in the environment | FU-008 (urgent) |
| F-04 | The probe waits a fixed `sleep(1_000)` and then reads the card once (`mobile-turn-failure-cases.mjs` ~270-279). The component fills `resetAt` only after an async `readNodeRuntimes()` in `onMounted` (`TurnFailureSegment.vue:111-115`), so under load the reset was still null. | Read | No: neither file is changed by 816. | Pre-existing probe timing race | FU-009 (urgent) |

The green reruns are recorded only as narrowing the search, not as causes (rule 9).

### Review Gap

None. No failure involves code that 816 changed, so source review had nothing to catch. The CRR-003 findings, scores and classification are unaffected.

### Follow-ups

- FU-006, FU-007, FU-008 and FU-009 were added to `follow-ups.md`. All four are urgent under rule 9, because the whole server e2e suite and the whole phone probe failed without a cause in any ticket of ours. Until those items are fixed, every later report that runs these suites names them.

### Classification And Routing

- Classification: **pre-existing problems unrelated to this change**. There is no implementation defect, review gap, design impact or requirement gap.
- Route: back to `/api_e2e_engineer`, which records F-01..F-04 as out of scope under FU-006..FU-009 and finishes API-REV-001 on that basis. The urgent rows also go to `/solution_designer`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` at SR-009a
- Investigation Notes Reviewed As Context: `investigation-notes.md` (E-1..E-19, as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` through SR-009a
- Design Spec Reviewed As Context: `design-spec.md` SR-009 / SR-009a (consolidated). Read in full: Contracts A–D and C2, the decision table rows 1–9, Phone Row, Available Card, Words, Ownership Map, Dependency Rules, Design Walk.
- Supplemental Task Artifacts Reviewed As Context:
  - `ui-consistency-checklist.md`;
  - the Product UI package `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/refused-app-look-816/ui-ux-spec.md` at `d2386979`, as the styling authority (styling checked through the IMP-29 render and class reading; behavior is judged against the design spec);
  - `follow-ups.md`;
  - the Proofline `listing-change.md` at `bc136f4`.
- Relevant Solution Revision IDs: SR-001..SR-009a
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-007 Pass at `95ba38c263`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-005 D after AR-004; ARCH-REV-006 AR-005/L-5; ARCH-REV-007)
- Relevant Architecture Review Revision IDs: ARCH-REV-001..007
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` IR-005 (IMP-27..30), with IR-001..004 history
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001..IR-005 (IR-004 words superseded)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): IR-005 rewrites the refused card and the phone row, which the prior findings-free rounds never touched in this form. It also:
  - adds a shared interface field set (Contract C/C2: `minimumAutoByteus`, `madeForOlderAutoByteus`, a changed `needsNewerAutoByteus` meaning);
  - adds a new owner mutation on the data-keeping update path (Contract D);
  - adds a new popover component and composable;
  - changes the shared ⋯ trigger, the Install dialog and the Available card.

  That spreads across spines and shared shapes, so I ran every structural check and re-scored the whole scorecard. A/B (CRR-001) are unchanged since CRR-001 and were rechecked only where the new web code reads them.
- Trigger:
  - CRR-001: IR-002 first source review.
  - CRR-002: IR-003 styling delta.
  - CRR-003: IR-005, the revised requirements (SR-009a) and the approved UI. Not a reviewer finding.
- Prior Review Round Reviewed: CRR-002 (Pass, no findings)
- Latest Authoritative Round: 3
- Reviewed commits:
  - AutoByteus `codex/autobyteus-816-installed-apps-contract-cut`, cumulative `fea66302fa..40c363cd75`. The IR-005 production delta is `1ec804085f..40c363cd75`: source `64580edf06`, `b30fa4b989`, `47f37ffb6d`, `f3252b7a22`, plus the superseded `4edba7721d`. Evidence and docs: `4706f5cbe3`, `d1f07b7b1a`, `40c363cd75`.
  - Proofline `c61d41b..bc136f4`. The product is unchanged since `1106f5a`; `bc136f4` only edits the listing draft.
  - I reviewed the commits, not the working trees. The trees are clean apart from the five untracked `dist/` folders.
- Machine load: 7.60 at start, 6.44 before my module-cycles run. That was the only heavy-ish job, and it ran alone.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. There is a new owner mutation over the data-keeping update path, an additive signed-listing field, and a new read across server, web and phone, ending in releases. The classification holds.

## Review Scope

- Changed implementation and behavior reviewed:
  - **Server:**
    - `application-listing-entry.ts`: the lenient `minimumAutoByteus` read, and `runnabilityHere` / `isRunnableHere` (C2);
    - `application-listing-service.ts`: `versionAction`, `reinstall`, `recordOf`, `requireRunnableEntry(action)`, and the item flags and minimum;
    - `api/graphql/types/application-listing.ts`: the fields and the owner `reinstallListedApplication`;
    - `docs/modules/application_listing.md`.
  - **Web:**
    - `ApplicationUnavailableCard.vue`: the `decide` table, sentences, button, busy;
    - `ApplicationRefusalInfo.vue`: the popover;
    - `useApplicationRefusalReason.ts`;
    - `MobileUnavailableApplicationRow.vue`;
    - `ApplicationAvailableCard.vue`: made for older, minimum;
    - `ApplicationCardMenu.vue`: trigger contrast, `muted`;
    - `ApplicationInstallDialog.vue`: `reinstallPackageId`, focus, pending/failure;
    - `pages/applications/index.vue`: `reinstall`, `updateAutoByteus`, dialog state;
    - `applicationListingStore.reinstall`, `applicationsPageStore.reinstall`, `PackageAction`;
    - the listing GraphQL document and types; the demo unreachable-operation entry;
    - en/zh-CN words, with the old keys removed.
  - **Proofline:** the `listing-change.md` minimum rows and the `check-listing.mjs` instruction.
- Files / areas reviewed:
  - every production file in the IR-005 delta;
  - the tests `application-reinstall.integration.test.ts`, `application-listing-entry.test.ts`, `application-listing-service.test.ts`, `application-listing-resolver.test.ts`, `ApplicationUnavailableCard.spec.ts` (case table), `applications-recovery.spec.ts`, and the store/dialog/available specs by case list;
  - unchanged collaborators read for the trace: `ApplicationPackageCommandService.updateListedPackage` (`application-package-command-service.ts:150-159`, no version guard, LISTING record required), `ApplicationCard.updateNeedsNewer` (`ApplicationCard.vue:232`), and `autobyteus-web/docs/applications.md`.
- Explicit exclusions:
  - API/E2E's own durable test changes (`autobyteus-web/tests/e2e/mobile-applications-816-cases.mjs`, `mobile-shell-probe.mjs`). They go to the post-API/E2E test-code review.
  - Real-package data continuity, the fresh-start desktop build, the native phone shell, releases and signing.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Read SR-009a: REQ-001..019, AC-001..020, DEC-008..018, and the UI approval through the checklist. The design spec owns behavior; the UI package owns styling.
- Design spec's use cases and production paths verified against the implementation: yes (table below).
- Design review report and round confirmed: ARCH-REV-007 Pass. AR-005 (direction of a listed entry) and L-5 are resolved in C2 and are implemented as specified.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none beyond SR-009a.
- Remaining material ambiguity: none that blocks. The ordering of rows 3/5 is discussed in C-9.

Decision-table rows are those in design-spec "The Refused Card (desktop): behavior". `card` means `ApplicationUnavailableCard.vue` at `40c363cd75`, and `decide` is at `card:126-141`.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | See note UC-001 below. |
| UC-002 | Confirmed | Row 7. Same version, listing made for older → no button; sentences "Made for an older AutoByteus." + "No new version yet." (`card:140`, `sentences` `:147-152`). Case "7 older equal". |
| UC-003 | Confirmed | `MobileUnavailableApplicationRow.vue:10-15`: name + `reason(refusal)` without a minimum, so NEEDS_NEWER reads "Made for a newer AutoByteus.". No remedy, button or version; still a `div`. The empty-state rule is unchanged from CRR-001. |
| UC-004 | Confirmed | Rows 8/9. `decide` returns `reinstall` for any non-LISTING, non-built-in, non-NEEDS_NEWER install (`card:131`). See note UC-004 below. |
| UC-005 | Confirmed | INVALID → rows 4/6/7/8/9 by source. NEEDS_NEWER or BUILT_IN → row 2 (`card:128-130`): "Update AutoByteus", plus "{minimum}+" only from an owner LISTING verified item (`minimum` `:144-145`). The click emits `update-autobyteus` → `navigateTo(isEmbeddedWindow ? '/settings?section=updates' : '/nodes')` (`index.vue:242`). |
| UC-006 | Confirmed | ⋯ holds Remove only (`card:24-34`, `can-info`/`can-reload` false), when owner and removable. `muted` gives `hover:bg-slate-200`. The shared trigger is now `text-slate-500` on every card (`ApplicationCardMenu.vue:12-15`, REQ-018). `together` comes from `namesOfInstall` (unchanged). |
| UC-007/008 | Confirmed (no code change) | `update` → `updateListedPackage`. Only the guard was refactored to `versionAction(...) !== "update"`, with the same meaning as `compare <= 0`. |
| UC-009/010 | Confirmed (package) | Proofline product unchanged since CRR-001. The listing draft adds `minimumAutoByteus: 1.5.16-beta.9` on Proofline 0.3.0 and Lead Radar 1.2.0, and the checker rule (design Contract C, Release Plan). |
| UC-011 | N/A here | Release notes; delivery. |
| UC-012 | Confirmed | See note UC-012 below. |
| UC-013 | Confirmed | Row 1 first (`card:126`): no button, no ⋯ (`canRemove` needs owner), no subtitle (`sourceLabel` `:114-119`), no detail (`card:16` passes null; the server also nulls it). The popover adds "Only the node's owner can fix it.". |
| UC-014 | Confirmed | See note UC-014 below. |

Notes for the longer rows:

- **UC-001 (row 3).**
  - Owner, LISTING, verified (`card:132-133`) and `listingItem.updateAvailable` (`:135`) → **Update {item.version}**. The button text plus the version is at `card:59-69`, `buttonVersion` `:160-164`.
  - The click emits `update(listingId)` → the page's existing `update` → `updateListedApplication` → `updateListedPackage` (same package id).
  - Server: `updateAvailable` now requires `status === "RUNNABLE"` and `versionAction === "update"` (`application-listing-service.ts:141-156`).
- **UC-004.**
  - The page's `reinstall` (`index.vue:232-240`): FILE → `installDialog = { reinstallPackageId }`, which opens the existing dialog focused on the file choice (`ApplicationInstallDialog.vue` `onMounted`). The warning, the 409 and the Replace confirmation are unchanged (the early return on `APPLICATION_ALREADY_INSTALLED`). Replace marks `page.pending[target] = 'reinstall'`, which shows the card's "Reinstalling…", and a failure writes `page.failures[target]`.
  - LOCAL_PATH → `page.reload(packageId)` ("Reinstalling…" via `pending 'reload'`, `card:184-185`).
- **UC-012.**
  - `ApplicationCard.vue` is unchanged. `updateNeedsNewer` (`:232`) reads `needsNewerAutoByteus`, which is now true only for newer entries, so an older listed version no longer prompts backwards (AC-020).
  - Available card: madeForOlder is checked before needsNewer (`ApplicationAvailableCard.vue:46-61`). Neither shows Install.
  - Other consumers of the flags: none outside these (`git grep`).
- **UC-014 (row 4).**
  - Condition (`card:136-139`): INVALID, item runnable (`!needsNewer && !madeForOlder`) and `item.version === installedVersion`.
  - Path: `emit('reinstall')` → `page.reinstall(listingId)` → `applicationListingStore.reinstall` (`lifecycle 'reinstall'`, busy "Reinstalling…", failure in `listing.failures`) → owner `reinstallListedApplication` (`application-listing.ts` resolver, `requireOwner`).
  - Server `reinstall` (`application-listing-service.ts:98-112`):
    - a fresh verified runnable entry;
    - the record must exist;
    - `versionAction === "reinstall"`; otherwise "Use Update" (higher) or "no longer listed" (lower);
    - an entry gone with a record present → "no longer listed" (`requireRunnableEntry` `:124-127`);
    - then `commands.updateListedPackage(entry)`, the in-place replace under the busy lock. It never removes the app.
  - Proven by `application-reinstall.integration.test.ts`, which damages `application.json` on a real in-process node and then reinstalls. It checks the same app and package IDs, the workspace file kept, the saved setting kept, the secret SET, and the same vault entry IDs.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Path / Lifecycle | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001/002/007, AC-001/004/014 | User | Owner | Get a refused listing app back | Desktop page | Normal | Rows 3/7 | Update {version} or no button with the reason | Founder's Lead Radar/Proofline | Supported Normal Scenario | Use |
| S-2 | UC-014, AC-016 | User | Owner | Repair a damaged listing app without losing keys | Card row 4 | Explicit Edge | `reinstall` → `updateListedPackage` | Same package, data, setting and vault entry | DEC-011, E-18 | Supported Explicit Edge Scenario | Use |
| S-3 | UC-004, AC-006/018 | User | Owner | Fix a file or folder install | Rows 8/9 | Explicit Edge | Dialog / reload | Existing replace or reload | DEC-014 | Supported Explicit Edge Scenario | Use |
| S-4 | UC-005, AC-017/020, REQ-016/019 | User | Owner | Understand a newer or older contract | Row 2; Available card | Explicit Edge | C/C2 flags | Minimum only when newer; "Made for an older AutoByteus" when older | AR-005, DEC-016 | Supported Explicit Edge Scenario | Use |
| S-5 | UC-003/013 | User | Phone or non-owner window | See why | Row 1; phone row | Normal | Same read, no detail | Reason only | DEC-004, DEC-018 | Supported Normal Scenario | Use |
| S-6 | — | User | Owner | Click Update while the listing just failed to refresh but an old offer is in memory | — | — | — | — | Design rule "a button only when its click acts now"; CRR-001 stale-offer suppression | Supported Explicit Edge Scenario (as behavior to keep, see C-9) | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Evidence | Disposition | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- |
| C-9 | `decide` checks "list not verified" (row 5) before `updateAvailable` (row 3), while the design lists row 3 first and says "first match wins" | S-6, design rule under the table | `card:132-135`; spec case "5: ignores stale offers on an error" | Reject | Rows 3 and 5 can both hold only when a stale offer is in memory after a failed refresh. The code follows the table's stated rule ("a button appears only when its click acts now") and the earlier IR-002 stale-offer fix. The server re-verifies anyway. The design's own row 3 assumes a verified listing ("the listing item has `updateAvailable`" from a verified view). No behavior conflict with an approved outcome. |
| C-10 | `isRunnableHere` is now used only by tests | Principle 17 vs design C2 | `application-listing-entry.ts:126`; the design's C2 code block lists it | Reject | The design spec defines it as the entry file's public predicate. It is a one-line alias with no second logic, so not a dead path that misleads. |
| C-11 | The server `reinstall` accepts a same-version reinstall of a *runnable* (not damaged) install | Contract D | `application-listing-service.ts:98-112` | Reject | The design's Contract D does not require INVALID. It is an owner-only, in-place, data-keeping replace under the busy lock, so it is harmless. Only the card restricts it to INVALID (row 4). |
| C-12 | Popover document/window listeners could leak | Off-spine | `ApplicationRefusalInfo.vue` watch with `cleanup` | Reject | The listeners are added on open and removed by the watcher's cleanup on close or unmount. |
| C-13 | FILE Reinstall marks the card busy only on Replace, not on the first non-replace attempt | S-3 | `ApplicationInstallDialog.vue` `installChosen` | Reject | The first attempt is the existing install path, which normally answers 409 and leads to the confirmation. The dialog shows its own working state. A failure is mirrored to the card. |
| C-14 | Web docs (`autobyteus-web/docs/applications.md` ~424-427) do not describe refused cards, Reinstall or "Made for an older AutoByteus" | Docs | `git show` of the doc | Reject as a finding | Documentation sync belongs to delivery (Docs-Impact below). |
| C-15 | Phone row drops the minimum even when known | REQ-005 / design Phone Row | `MobileUnavailableApplicationRow.vue:14` | Reject | By design: the phone has no listing view. |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above. Every row 1–9 maps to one `decide` branch; Design Walk cases are covered by spec cases (`ApplicationUnavailableCard.spec.ts:71-86`, owner and non-owner). |
| Behavior-defining supplemental artifacts | 1 | Pass | Words table ↔ en/zh-CN keys, 15 `unavailable.*`/card keys each, the same key set in both languages. Old interim keys are all removed. The UI package's classes are as rendered in IMP-29: refused card `bg-slate-100`, tile `!bg-slate-200 !text-slate-500`, the white outlined button. |
| Data contract followed | 2 | Pass | See note on category 2 below. |
| Persisted-data transition | 2 | Pass | Not Affected. C is optional signed metadata read leniently. D reuses the existing transition. |
| Reusable owned structures | 2 | Pass | One reason function (`useApplicationRefusalReason`) shared by the card popover and the phone row. This also removes CRR-001's C-5 double switch. |
| Shared-structure tightness | 2 | Pass | `ListingRunnability` is one enum, and the two booleans are derived from it in one place (`itemOfEntry`). |
| Data-flow spine preserved | 3 | Pass | Card → emit → page → page store → listing store → GraphQL → listing service → command service, as in the Ownership Map. No GraphQL in components (Guidance). |
| Off-spine concern clarity | 3 | Pass | The popover is its own component. Navigation for Update AutoByteus lives in the page. |
| Design health preserved | 4 | Pass | The listing policy stays in `ApplicationListingService`. Install/busy state stays in the command service. |
| Ownership boundary | 4 | Pass | The version rule is owned once (`versionAction`, shared by `itemOfEntry`, `update` and `reinstall`, as Contract D requires). Direction is owned by `runnabilityHere` in the entry file. The card only tests version equality ("the node orders versions"). |
| Existing capability reuse | 4 | Pass | Reinstall rides `updateListedPackage`; file Reinstall is the existing dialog; folder Reinstall is the existing `reload`. |
| Repeated coordination | 4 | Pass | `page.reinstall` mirrors `page.update` (listing action, then catalog and packages refetch), one action each. |
| No unjustified duplication | 4 | Pass | — |
| Empty indirection | 4 | Pass | `useApplicationRefusalReason` has two callers and real logic. `page.reinstall` adds the refetch. |
| Authoritative Boundary Rule | 4 | Pass | The card reads only props. The listing service uses only the registry's and commands' public methods. |
| Dependency graph | 5 | Pass | See note on category 5 below. |
| Visible dependencies | 5 | Pass | No new lookups. The listing service uses its injected `registry`/`commands`/`list`. |
| Interface/API clarity | 6 | Pass | `reinstallListedApplication(listingId)` has one subject and the same guard and return as `updateListedApplication`. The item flags are explicit, and runnability is both false (design C2), never `!needsNewer` alone (`card:136`). |
| SoC / file responsibility | 7 | Pass | Card: decision and footer. Popover: open/position/dismiss. Composable: words. |
| File placement | 7 | Pass | Siblings of the existing Applications components; composable in `composables/`. |
| Flat-vs-over-split | 7 | Pass | — |
| Naming | 8 | Pass | `runnabilityHere`, `madeForOlderAutoByteus`, `reinstall` and `Reinstall` keep one meaning each across server, wire, web and words. The refusal kinds match Contract A's names. |
| Patch-on-patch | 9 | Pass | The interim card, Details, label/remedy lines and filled button were replaced, not layered (`git diff` of the card: -lines include the old template and remedy logic). |
| Test scenarios clear | 11 | Pass | See note on category 11 below. |
| Fixtures reusable | 11 | Pass | `listed()`/`same`/`damaged`/`future` builders; the shared `TestListingWeb` publisher. |
| No stale tests | 11 | Pass | The old Words-table card cases were replaced. The architecture inventory count moved 32→33 for the popover, with no rule weakened. |
| API/E2E readiness | 11 | Pass | Selectors listed in the handoff. Real-data journeys are listed for API/E2E. |

Notes on the longer rows:

- **Data contract (category 2).**
  - C: `minimumAutoByteus` is kept only when the regex matches (`application-listing-entry.ts:98-99`). It is exposed only for `NEEDS_NEWER` (`application-listing-service.ts:153`), and is null on record-only items (`:172`).
  - C2: `needsNewerAutoByteus` / `madeForOlderAutoByteus` come from one `runnabilityHere` status (`:151-152`).
  - D: same return type as Update.
  - B is unchanged, and there is no `availableVersion`.
- **Dependency graph (category 5).** My own run: `pnpm check:module-cycles --ticket` at `40c363cd75` (target origin/personal `631ac539d6`, base `fea66302fa`).
  - "new reciprocal folder pairs: 0", exit 0.
  - Server depth-2/3 edge counts are unchanged since CRR-001 (1933/2473).
  - Web edge counts are unchanged (948/1187) at +4 files.
  - `application-listing-entry.ts` does not import the bundle-side refusal helper (C2 rule); `git grep` shows no `application-bundles` import in `application-packages/listing`.
- **Tests (category 11).** These cover every requirement on the server and in the browser:
  - Server: `runnabilityHere` cases (equal, unknown key, higher, lower, mixed, non-numeric, `constructor` key); the minimum valid, malformed and absent; an old entry with a minimum → older, no minimum, install refused as older; reinstall equal/higher/lower/missing/unverified/non-owner; the integration continuity test.
  - Web: the card table for owner and non-owner, busy/failure, popover dismissal, Remove; page recovery routing (listing/folder/file); Available made-for-older and minimum.

## Source File Size And Structure Audit

Effective non-empty lines: base `fea66302fa` → CRR-002 → now. Tests, generated code and the demo JSON are excluded.

| Source File | Base | CRR-002 | Now | `>500` | `>220` Delta | SoC | Placement | Classification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| server `application-listing-service.ts` | 126 | 126 | 165 | Pass | Pass | Pass | Pass | OK |
| server `application-listing-entry.ts` | 94 | 94 | 113 | Pass | Pass | Pass | Pass | OK |
| server `api/graphql/types/application-listing.ts` | 79 | 79 | 89 | Pass | Pass | Pass | Pass | OK |
| web `ApplicationUnavailableCard.vue` | 0 | 139 | 176 | Pass | Pass | Pass | Pass | OK |
| web `ApplicationRefusalInfo.vue` (new) | 0 | 0 | 93 | Pass | Pass | Pass | Pass | OK |
| web `ApplicationInstallDialog.vue` | 240 | 240 | 253 | Pass | Pass | Pass | Pass | OK |
| web `pages/applications/index.vue` | 199 | 229 | 245 | Pass | Pass | Pass | Pass | OK |
| web `applicationListingStore.ts` / `applicationsPageStore.ts` | 142 / 152 | 142 / 166 | 151 / 170 | Pass | Pass | Pass | Pass | OK |
| web `ApplicationAvailableCard.vue`, `ApplicationCardMenu.vue`, `MobileUnavailableApplicationRow.vue`, `useApplicationRefusalReason.ts`, `graphql/applicationListing.ts`, `types/applicationListing.ts` | ≤106 | ≤106 | ≤109 | Pass | Pass | Pass | Pass | OK |
| A/B server files (provider 449 etc.) | — | — | unchanged since CRR-001 | Pass | — | — | — | carried from CRR-001 |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `minimumAutoByteus` is an additive optional field read leniently, a format rule (E-17), not a version branch. No old-shape fallback. |
| No legacy old-behavior retention | Pass | Interim UI (Details, amber label, remedy lines, filled button) removed with its keys. |
| Dead code removed | Pass | The old row `reason`/`remedy` computeds, the card's remedy function and 15 keys per language were removed. `isRunnableHere` is kept by design (C-10). |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes` (delivery)
- Why:
  - The server listing doc is already updated (`docs/modules/application_listing.md`: field, direction, Reinstall).
  - The web Applications doc does not yet describe refused cards, the info popover, Reinstall, Update AutoByteus or "Made for an older AutoByteus".
  - Release notes (UC-011).
- Files or areas likely affected: `autobyteus-web/docs/applications.md` (~420-430, the listing/Available section, and the installed list); beta release notes; the listing PR (`check-listing.mjs` field check).

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Evidence |
| --- | --- | --- |
| ARCH-REV-005 D: in-place reinstall keeps the data and secrets of an invalid app | Confirmed | `application-reinstall.integration.test.ts` (IMP-27) |
| ARCH-REV-006 AR-005: an older listed entry never points backwards | Confirmed | `runnabilityHere` older branch; the minimum is null unless newer; Available made-for-older; `updateNeedsNewer` follows the corrected flag |
| SR-004 identity (FU-003) and owner-only `detail` | Confirmed | Unchanged since CRR-001. The popover receives `detail` only for the owner (`card:16`). |
| L-3 registry removability | Confirmed | Unchanged (`canRemove`) |

None new.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10.0/10 (fully re-scored this round).

## Findings

None.

## Follow-ups

- Follow-ups this review added: None.
- FU-001..003 stand. FU-004 is addressed for listing items (C), and FU-005 is pulled into REQ-018, as the handoff says.

## Classification

N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule); informational note to `/implementation_engineer`.

## Residual Risks

- Real-package and data outcomes are not proven by unit or browser preview. API/E2E must prove:
  - Lead Radar 1.1.0→1.2.0 by the button and by the direct call, including on beta.9;
  - Proofline 0.2.2 no offer → 0.3.0 by file and by listing, with settings and keys;
  - damaged listing → Reinstall on a real node;
  - a folder fixed on disk → Reinstall;
  - file → Reinstall → Replace;
  - the Update AutoByteus route in a real embedded window and a real remote-node window.
- The listing format change needs the listing repository's `check-listing.mjs` and signer to accept `minimumAutoByteus`. This is the design's escalation trigger, checked at the listing PR (delivery).
- Whole web suite: IMP-07 (IR-001) was not one clean exit. IR-005 ran 23 targeted files (200 tests) covering every consumer of the changed shared components. `git grep` shows no consumer outside `components/applications`, `components/mobile/applications`, the page and the stores.
- The branch is behind the fetched target; integrated checks belong to delivery.

## Latest Authoritative Result

- **Latest round: CRR-004, API/E2E failure-origin review of API-REV-001.**
  - Origin: pre-existing problems unrelated to this change (F-01..F-04 → FU-006..FU-009, all urgent). F-01's cause is not yet found; it is tracked in FU-006.
  - No implementation defect and no review gap. Returned to `/api_e2e_engineer`.
- Implementation review result, unchanged since CRR-003:
- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; all categories 10.
- Notes:
  - CRR-003, Full Re-Audit of IR-005 against SR-009a and the approved UI (`d2386979`).
  - No findings and no Low findings passed with.
  - Earlier rounds: CRR-001 (Full Review, IR-002) and CRR-002 (Targeted Delta, IR-003); both passed with no findings.
