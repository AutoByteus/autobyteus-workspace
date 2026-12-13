# Solution Revision Record: autobyteus-816

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements + Design | Task autobyteus-816 (2026-12-13); the founder's screenshot; the operator's view of his desktop; the founder: "fix both applications … you are the solution designer" | N/A | N/A | Requirements Approved (within the direction); Design complete | UC-001..UC-012, REQ-001..REQ-011, AC-001..AC-012, DEC-001..DEC-006 | To architecture review |

## Revision Entries

### SR-001: Refused installed apps become visible with Update; Proofline 0.3.0; Lead Radar upgrade proof

- Trigger: Task autobyteus-816, the founder's phone screenshot ("No applications"), and the operator's desktop view (no cards; "All applications are installed").
- Urgent findings, sent before design:
  - the update path keeps the data (package id kept);
  - correction: on beta.9 there is no Update button for a refused app, so no workaround that installs from a file;
  - the manual `updateListedApplication` path is to be proven on an isolated node first.
- Requirements approved within the direction. The founder is informed in this conversation. DEC-001 (contract policy) and DEC-006 (publication) are his.
- Premise corrected: Proofline keeps no dossiers (D-09); its kept state is its settings and keys.
- Design: the refusal kind on catalog diagnostics; a new `listUnavailableApplications` read; a desktop card with Update from the listing view; a phone row; Proofline bumped to SDK 0.4.1 / contract 7 / 0.3.0.
- Classification: Medium / High, so architecture review.
- Remaining gaps: U-1 (proof), U-2 (Proofline on 0.4.1), U-3 (Nebius key in the test vault).

### SR-002: Releases in scope

- Trigger: the founder (2026-12-13): "Please design solution this ticket needs release as well".
- Changes:
  - DEC-006 decided: release, beta channel under the standing delegation;
  - REQ-012 and AC-013 added;
  - the design gains a "Release Plan": AutoByteus beta → Proofline 0.3.0 → listing PR and signed list.
- Approval: the founder's words. The intended app behavior is unchanged.
- Routing: the revised package goes to the architecture reviewer, who already holds SR-001.

### SR-003: Architecture review ARCH-REV-001 answered

- Trigger: `design-review-report.md` ARCH-REV-001 (Fail, Design Impact): AR-001, AR-002, AR-003 (Medium); L-1, L-2 (Low).
- Changes:
  - the source classification comes from the registry snapshot entry;
  - the existing enum is reused, with a `removable` field;
  - UC-013 covers the non-owner window;
  - `RemovableApplication`, and Remove counts refused apps;
  - the wording contradictions are fixed;
  - the beta notes are reworded;
  - an Update pending state is added;
  - FU-001 is recorded.
- Approval: UC-013 is a consistency detail within the direction (Solution Designer). The founder's intended behavior is unchanged.
- Routing: architecture review, round 2.

### SR-004: Implementation Design Impact DI-001 (IR-001)

- Trigger: `/implementation_engineer` IR-001 DI-001, with evidence `evidence/implementation/IMP-11-identity.log`.
- Changes:
  - Data Contract B: the identifiers of refused apps are those `listApplications` already gives every caller, LOCAL_PATH paths included. There is no second ID scheme. The wrong "no folder path" wording is withdrawn, and FU-003 records the existing exposure.
  - The phone's Words cell is corrected to match AC-005.
  - ARCH-REV-002 L-3 applied: Remove follows `removable`; a folder without a record is removable.
- No behavior change. Classification unchanged (Medium / High).
- Also: FU-002 is widened. The AutoByteus server itself pins `tar` 7.5.22, which has many high advisories below 8.0.0. The server uses it for package files and skill archives; it filters links, but the PAX and DoS advisories remain. Sent as urgent.
- Routing: architecture review (round 3).

### Evidence decision DEC-007 (2026-12-13, no revision of requirements or design)

- Trigger: API/E2E, `evidence/api-e2e/logs/API-01-vault.log` (no Nebius key ID in the test vault).
- Decision: AC-008 is proved with stand-ins on an isolated node, plus a recorded check that the application code is unchanged since 0.2.2. The real model reply is accepted untested scope. ASM-002 is closed (false). AC-008's environment wording is aligned.

### SR-005: Greyed refused card, bright Update (DEC-008, the founder's idea, 2026-12-13)

- Trigger: the founder: "why not make the card like grey, but make the update version itself light".
- Changes: design-spec "Visual State Of A Refused App". The card surface becomes slate-50, the icon greyed, the name slate-500. The reason line and the Update button keep full colour; no opacity on the whole card. The phone row is greyed to match.
- Behavior and contracts unchanged. Delta classified Small / Low → `/implementation_engineer` directly; API/E2E reruns only the card and phone-row visual checks.

### Evidence decision DEC-009 (2026-12-13, no revision)

- The whole checks run now, serially, under the founder's never-pause rule; the order is in DEC-009.

### SR-005 addendum: Product Team design pass (2026-12-13)

- The founder asked for a simple UI design from the Product Team. It was delegated to `/product_team` (team run `product_team_8ceb616cc44d495a9f77bf9c16af1988`, coordinator `product_ui_ux_designer_11becfff3bde46fe9507cdf2744c77dc`).
- Scope: styling of the refused card in states (a)–(h) and of the phone row only; no words or behavior change.
- The interim SR-005 styling is built meanwhile so the release is not held up. The Product Team's approved spec replaces or confirms it before code review closes, and goes to `/implementation_engineer` as the final styling.

### SR-006: Words for an app with broken files (DEC-010, 2026-12-13)

- Trigger: the founder, on the phone rows: "cant be opened?".
- Changes: for the INVALID label, "Its files have a problem." replaces "Can't be opened."; the phone remedy becomes "See why in AutoByteus on your computer." (en and zh-CN). Desktop behavior is unchanged (Details open, Remove when removable).
- Delta: Small / Low (two translated strings per language, spec and screenshot updates) → `/implementation_engineer`. The Product Team was told about the new texts.

### SR-007: Version numbers in the words; Reinstall for a broken listing app (DEC-011, 2026-12-13)

- Trigger: the founder: "updates use the version number", "beta+ something", "when file is broken … reinstall … otherwise, it leaves user no choice", "investigate check whether its possible", "continue please".
- Investigation: E-16..E-19. Remove deletes an app's keys, so Reinstall must be the in-place replace, never Remove plus install.
- Requirements: UC-014, REQ-013..REQ-015, AC-014..AC-016, DEC-011 (supersedes DEC-010's label). FU-004 is new.
- Design: Data Contract B `availableVersion`; `ApplicationListingService.availableVersionOf` and `reinstall`; mutation `reinstallListedApplication`; Words rows MADE_FOR_OLDER, NEEDS_NEWER and INVALID.
- Classification: Medium / High → architecture review (round 4).

### SR-007a: Concise words (2026-12-13)

- The founder: "Needs an update to {version} text too long right? make it concise". The Words table was rewritten short: the version goes on the button or the phone's first line, the reason goes into Details, and the phone lines are "… on your computer.". Words only, in the same review round.

### SR-007b: Only the necessary words (2026-12-13)

- The founder: "please make texts concise, only keep neccessary words". Labels: "Update needed", "Needs newer AutoByteus", "Broken". Buttons: "Update to {version}", "Reinstall". Phone line 2: "Update / Reinstall on your computer". "You have {current}" is dropped, and the reason moves into Details. Words only. The design-spec Words table is the authority; earlier quoted texts in the requirements doc are superseded by it.

### SR-007c: ARCH-REV-004 AR-004 (requirement gap) fixed (2026-12-13)

- Requirements: UC, REQ and AC rows refer to Words-table states instead of quoting texts. REQ-002 now has the reason in Details, owner only. REQ-014 and AC-015 drop "You have {current}". The persona row, the goal, line 30, UC-011 and the UI section are aligned.
- Design: the basis line is at SR-007c; Paths UC-013, the Review Response, the beta notes, the Visual State label line and the DI-001 phone row are aligned.
- No architecture change. The suggestions are taken into guidance: use `windowNodeContextStore.isEmbeddedWindow` for "its own embedded node", and derive `itemOfEntry.updateAvailable` from `availableVersionOf`.

### SR-007d: Product Team styling approved; two text alignments (2026-12-13)

- The founder asked the Solution Designer to review the Product Team's UI (http://127.0.0.1:3816/applications) and approve it if it is good.
- The review covered the live reference with every state and the phone reference VIS-018. All texts match the Words table, and the states follow the design:
  - the non-owner card has no ⋯, no Details and no button;
  - Details is closed for MADE_FOR_OLDER and open for Broken;
  - a failure shows the red box, then the button again;
  - contrast is measured at 4.5:1 or more.
- Approved as the final styling: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/refused-app-look-816/tickets/done/refused-app-look-816/ui-ux-spec.md` @ `05859a8a`.
- Consistency changes, from comparing with the working card beside it:
  - the button text "Update to {version}" becomes **"Update {version}"**, the working card's own wording;
  - the version shows bare ("0.2.2"), not "Version 0.2.2", as on working cards.
  The phone line "{version} available" is unchanged.
- Delta: Small / Low (styling classes and two strings) → `/implementation_engineer`, together with the SR-007 work in progress.

### SR-007e: Labels say what is wrong, footers say what to do (DEC-012, 2026-12-13)

- Trigger: the founder, on the design reference: "Update needed, but no update yet. What is that? … updates needed, but no details … updates its folder. It's so strange." The contradiction was in the Solution Designer's own SR-007b Words table. The SR-007d review checked the design against that table, not the table against a user's reading.
- Changes: the Words table rows plus rules 1–5. Labels: "Made for older AutoByteus", "Made for newer AutoByteus", "Broken". Details only on Broken. The folder footer becomes "Rebuild for this AutoByteus". The phone says "Check on your computer" without a known version.
- Delta: words and one display rule (Details shown only for INVALID). Small / Low → `/implementation_engineer`. The Product Team updates its reference so the founder can see it.

### SR-007f: The refused card's subtitle follows the working card's rule (2026-12-13)

- I reviewed the SR-007e reference by reading every card as a user (label → footer), all states (VIS-002 and the live reference). Every label and footer pair is now consistent, and Details appear only on Broken.
- One inconsistency remained. The working folder card (Signal Desk) says "From a folder", while the refused folder cards (Field Notes, Lab Console) showed a version, so "Rebuild for this AutoByteus" / "Fix its folder" had no context. The non-owner card showed a version where a working card shows nothing.
- Change: the subtitle uses `ApplicationCard.sourceLabel`'s rule: the version for listing apps, "From a folder", "From a file", or nothing for non-owners. Small / Low.

### SR-008: Three messages, two buttons (DEC-013, the founder, 2026-12-13)

- Trigger: the founder: "simplify the message … so many different messages … Just keep it short. Keep it simple … you either reinstall, you either update the application … you either update the software itself … made for older? What's the point?"
- The Words table is replaced by three lines ("Needs an update", "Needs reinstall", "Needs newer AutoByteus") and two buttons ("Update {version}", "Reinstall"), plus the busy and failure states. No second lines, no Details, no source-specific texts. The phone shows the same one line.
- Withdrawn: Contract B `availableVersion` (nothing shows it), the NEEDS_NEWER version texts, and the card's Details. REQ-014 and AC-015 are withdrawn; REQ-013 and AC-014 are reworded.
- Kept: the Reinstall mutation and button (ARCH-REV-005), the greyed card (the Product Team's styling), and the subtitle rule (SR-007f).
- Classification of the delta: Small / Low. It is a reduction: one field fewer and fewer texts, with no new behavior, so it goes to `/implementation_engineer` once the founder clears his pause. The Product Team updates the reference.

### SR-008a: File and folder installs always Reinstall (DEC-014, 2026-12-13)

- Trigger: the founder: "installed from a folder then just always reinstall … trigger corresponding UI".
- Design: a file install's Reinstall opens the existing Install-from-file dialog, and its Replace confirmation keeps the package id and the data. A folder install's Reinstall runs the existing `reload(packageId)`. Both show "Reinstalling…". Their line is "Needs reinstall" for any refusal except a newer AutoByteus. No server change.
- Proof needed (API/E2E): a refused folder app fixed on disk, then Reinstall (reload), opens with its data and keys; a refused file app with a newer file, then Reinstall and Replace, does the same.
- Delta: Small / Low (UI wiring to existing actions).

### SR-008b: The same card, greyed, with the working card's own button (DEC-015, 2026-12-13)

- Trigger: the founder: "you just show update version. Still the same button, but the card is grey … It's the same UI".
- Design: the working card's layout, greyed. The button is the working card's Update button, identical (outlined white with blue text), and Reinstall is the same. No line when there is a button; one grey line when there is none. The filled blue button and the amber label are superseded.
- Delta: Small / Low (styling and texts).

### SR-008c: "Needs AutoByteus {minimum}+" (DEC-016, 2026-12-13)

- Trigger: the founder: "AutoByteus version+ … it's typical".
- Design: an optional listing field `minimumAutoByteus` (additive; old nodes ignore it), read into `ApplicationListingItem` and GraphQL. The Available card and refused listing installs say "Needs AutoByteus {minimum}+"; everything else says "Needs a newer AutoByteus". The listing repository's entries and `check-listing.mjs` are part of the Proofline listing PR. REQ-016, AC-017. FU-004 is resolved for listing apps.
- Classification of the delta: Small / Low. One optional field read leniently, no data at stake, an additive external format → `/implementation_engineer` when the founder clears the pause.

### SR-008d: One button on every refused card (DEC-017, 2026-12-13)

- Trigger: the founder, on the preview: "needs an update … should be changed to update version … since it needs reinstall, just put the reinstall button there".
- Design: the DEC-017 table. Each refused card has exactly one button in the working card's Update style, and no text line. "Update" with nothing newer refreshes the listing in the web, then shows a short neutral note. Not-listed Reinstall shows "No longer listed". Update AutoByteus [{minimum}+] opens Settings → Updates (embedded) or Nodes (remote). Non-owner windows show the button disabled. The phone shows the button's words plus "on your computer". REQ-017, AC-018.
- Delta: Small / Low (web only, no server change beyond SR-007 and SR-008c).

### SR-008e: The reason in an info icon by the name (DEC-018, 2026-12-13)

- Trigger: the founder: put the info "in three dots or … next to the app name … that's how people typically show info".
- Design: an info icon after the name on refused cards. Its popover shows a plain sentence per refusal, plus the node's message for the owner. The ⋯ menu stays actions-only. Web only. Small / Low.

### SR-008f: No-op buttons are disabled (2026-12-13)

- Trigger: the founder: "Why the updates don't have a version afterwards? … there's no version." Draft Ledger's "Update" had no version, because none exists yet.
- Design: a button is enabled only when its click can act. Update without a version, and Reinstall of an app that is no longer listed, are disabled, with the reason in the info icon. When a version appears, the button reads "Update {version}". Small / Low.

### SR-008g: A button only when it can act (2026-12-13)

- Trigger: the founder: "when there's no version, then why there's still update button? What's the reason?"
- Design: no disabled buttons. A card shows its button only when the click acts now for this viewer. Otherwise there is no button, and the info icon says why (no new version yet / no longer listed / only the node's owner can fix it). The phone row shows that sentence. Supersedes SR-008f. Small / Low.

### SR-008h: UI approved (2026-12-13)

- `ui-consistency-checklist.md`: all 11 rules pass, with one string aligned (the popover's "Needs AutoByteus {minimum}+."). Approved on the founder's standing instruction. The Product Team integrates its reference. The implementation engineer resumes with SR-007 (server) plus the final UI (SR-007d to SR-008h).

### SR-008i: Requirement rows reconciled to the approved UI (2026-12-13)

- Trigger: API/E2E's test-validity note. The goal, line 30, the persona row, UC-001..UC-005, UC-013, REQ-002..REQ-005, REQ-015, REQ-017, AC-001, AC-004..AC-007, AC-014, AC-016, AC-018 and the UI section still quoted superseded texts. All are rewritten to the approved UI (SR-008d to SR-008h, `ui-consistency-checklist.md`).
- Contract B `availableVersion` stays withdrawn (SR-008): the phone never shows a version. No behavior change.
- The final UI package is integrated: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/refused-app-look-816/` (`personal` @ `db4f471f`, record `d2386979`).

### SR-009: One consolidated design (2026-12-13)

- Trigger: the founder: "The UI change are in these tickets … We should use correct UI … Do proper design and send to architecture review … It's not for follow up ticket … implement correctly in this ticket."
- design-spec.md is rewritten as one design, replacing the SR-001…SR-008i amendments (the previous text is at `c4c91874cd`). It covers:
  - contracts A (refusal kind), B (`UnavailableApplication`, with no `availableVersion`), C (listing `minimumAutoByteus`) and D (`reinstallListedApplication`);
  - the refused card's decision table (rows 1–9) with the info popover;
  - the phone row, the Available card's minimum, and the words;
  - ownership, dependencies, removal of the interim UI, the sequence, tests and the release plan, including the listing PR's field and checker.
- Pulled into this ticket: the ⋯ trigger contrast (FU-005 → REQ-018, AC-019).
- Classification: Medium / High → architecture review (round 6).

### SR-009a: ARCH-REV-006 answers (2026-12-13)

- AR-005: a listed entry's direction is decided in `application-listing-entry.ts` (`runnabilityHere`, design C2), using the numeric rule from Contract A and with no new import across the bundles/packages pair.
  - `needsNewerAutoByteus` means newer only.
  - The new `madeForOlderAutoByteus` covers the older case.
  - `minimumAutoByteus` is given only when the entry needs a newer AutoByteus.
  - Row 4 reads runnability from both fields.
  - The walk row and unit tests are added.
- The reviewer advised a follow-up for the older entry's wording. The founder said UI work belongs in this ticket ("It's not for follow up ticket"), so it is decided here: the Available card reads "Made for an older AutoByteus". These are the refused card's approved reason words, and the UI-consistency rules still pass (a button only when it acts; the same reason words on every surface). REQ-019, AC-020.
- L-5: the basis line now reads SR-009a. DEC-017's superseded parts are marked.
- Classification: Medium / High → architecture review (round 7).
