# Implementation Revision Record — chat-answer-images-1002

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `solution-handoff.md`, first round | `N/A` | `Initial Baseline` | `SR-001`, `SR-002` | Implemented; own checks pass |
| IR-002 | Solution Designer, `solution-handoff.md`, second round, for `code-review-report.md` CRR-001 | CR-1, CR-2 (API-06, API-07, API-10) | `Rework` after `Design Impact` | `SR-003`, `CRR-001`, `API-REV-001` | Implemented; own checks pass |
| IR-003 | Solution Designer, `solution-handoff.md`, third round, for `code-review-report.md` CRR-002 | CR-3 (API-16) | `Rework` after `Design Impact` | `SR-004`, `CRR-002`, `API-REV-002` | Implemented; own checks pass |

## Revision Entries

### IR-001 — Pictures named by path show in a conversation on every surface

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, first round
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed; IMP-02 to IMP-07 pass
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Why this revision is recorded: the initial implementation baseline
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007
- Implementation delta: the run view gives its messages the rule for pictures; the loader reads one after another and keeps what is shown; the follow rule is its own composable and only the reader's move up stops it
- Changed files or areas: commits `aeb4407e0d`, `346a6e9175`, `52cd33cc08`, `fea35e67eb`, `d80ebea5e7`; list in `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: `implementation-handoff.md`, "Checks Run"
- Next recipient or routing: `/api_e2e_engineer` (Medium, Low)
- Remaining limitations or risks: not run on a real phone; a desktop window on another node is shown by a stand-in

### IR-002 — A picture is put in without moving what the person reads

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, second round, after `code-review-report.md` (CRR-001) on API/E2E round 1
- Triggering finding IDs: CR-1 (opening "Thinking" at the latest message scrolled it away), CR-2 (in WebKit a picture above the reader pushed their line off the screen)
- Classification: `Rework` after `Design Impact`
- Prior authoritative result: IR-001; API/E2E round 1 `Fail` (API-06, API-07, API-10)
- Current authoritative result: implemented as revised; IMP-09 to IMP-16 pass, IMP-08 shows both failures before the change
- Related solution revision IDs: `SR-003`; code review `CRR-001`; API/E2E `API-REV-001`; architecture review and delivery `N/A`
- Why this revision is recorded: the round 1 follow rule guessed from the feed's height why it had changed
- Approved behavior or requirement IDs affected: REQ-003, REQ-004, REQ-008; AC-006, AC-007, AC-012, AC-013
- Implementation delta: the feed and its spec are the base's again, plus a `ref` and one call; `useLatestEdgeFollow.ts` and its spec are removed; `useLoadedImages.ts` loads a picture off the page; `useKeepPlace.ts` puts it in and corrects the feed's place in one step, waiting for a finger and a glide; `MarkdownRenderer.vue` uses both, per place that names a picture
- Changed files or areas: commits `9e53dc45b7`, `6c59e01de6`; list in `implementation-handoff.md`, "Key Files Or Areas"
- Local validation and result: `implementation-handoff.md`, "Checks Run"
- Next recipient or routing: `/api_e2e_engineer` (Medium, Low)
- Remaining limitations or risks: not run on a real phone; the old behavior in FU-006 remains

### IR-003 — The feed hears the finger lift, also when the touched text is gone

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, third round, after `code-review-report.md` (CRR-002) on API/E2E round 2
- Triggering finding IDs: CR-3 (API-16: a picture stayed away after a finger rested on text being written)
- Classification: `Rework` after `Design Impact`
- Prior authoritative result: IR-002; API/E2E round 2 `Fail` (API-16)
- Current authoritative result: implemented as revised, and the feed also holds the touched element; IMP-17 to IMP-24 pass
- Related solution revision IDs: `SR-004`; code review `CRR-002`; API/E2E `API-REV-002`; architecture review and delivery `N/A`
- Why this revision is recorded: a touch ends at the element it began on, which the growing answer replaces; and iOS WebKit drops that end when the replaced element has been collected
- Approved behavior or requirement IDs affected: REQ-003; AC-014
- Implementation delta: `handleTouchStart` adds the two end handlers to the touched element, once each; the template's two listeners go; the flag `activeTouch` becomes `touchedElement`, the element itself
- Changed files or areas: `AgentConversationFeed.vue`, new `AgentConversationFeed.touchEnd.spec.ts`; commits `c3c25d0f63`, `3f842d9a52`
- Local validation and result: `implementation-handoff.md`, "Checks Run", round 3
- Next recipient or routing: `/api_e2e_engineer` (Medium, Low)
- Remaining limitations or risks: not run on a real phone; `design-spec.md` still calls the fact `activeTouch`
