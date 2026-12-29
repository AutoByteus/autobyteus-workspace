# Investigation Notes — chat-answer-images-1002

## Investigation Meta

- Request: autobyteus-1002. The original request is the saved Task; Ryan, 2026-12-29: "I think this is definitely a bug. We should ask the project task manager to create a bug ticket and we need to fix this immediately."
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, `codex/autobyteus-1002-chat-answer-images`
- Base: `origin/personal` `1b88350f44f422f0144f04eeca8385db5e3304a2`; finalization target `personal`
- Bootstrap: complete, dependencies installed; no blocker
- Current solution revision: `SR-003`
- Authorities read (2026-12-29): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `design-principles.md`, `project-documents.md`, `reality-check.md`, `handoff.md`; project `DESIGN.md`
- Investigation status: complete; one premise is left to validation (UNK-1)

## Cause

The Task's reading is right, and is now reproduced. A conversation gives `MarkdownRenderer` no way to turn a picture's path into something the window can load (`TextSegment.vue:3-7`; the same in the Think, InterAgentMessage and SystemTaskNotification segments). The path becomes the `<img>` address unchanged, so it means something only to a page loaded from the same disk. `file://` pictures lose their address in sanitizing.

## Existing Behavior By Use Case

| UC | Path today | Evidence |
| --- | --- | --- |
| UC-001 | phone page (HTTP from the node) → `<img src="/abs/x.png">` → the node's own origin, no key → 401 | INV-01 |
| UC-002 | window page → `<img src="/abs/x.png">` → the page's own origin → 200 with the app's page, width 0 | INV-02 |
| UC-003 | `file://` page → `<img src="/abs/x.png">` → the disk | Ryan's screenshot; read, not run by me |
| UC-004 | `AgentConversationFeed` follows only component updates (`onUpdated`, line 457) and any scroll that ends more than 40 px from the bottom stops the following (line 261) | INV-04, INV-05 |
| UC-005 | this node is asked for the other node's path | INV-03 |
| UC-006 | `direct`: the address is used as written | read |
| UC-007 | `MarkdownPreviewer` passes its own resolver; `MediaSegment.vue:119` uses the same loader | read |

## Relevant Facts

| Item | Fact | Implication |
| --- | --- | --- |
| `utils/markdownImageResource.ts` | A picture address is already resolved as `direct`, `managed` or `blocked` | Reuse it |
| `composables/useMarkdownSegments.ts:189-216` | Applies the resolver to picture tokens before sanitizing | Works for `file://` too |
| `utils/fileExplorer/nodeFileContent.ts:20` | `nodeFileContentUrl` builds the address of the node's file route | Reuse it |
| Route `GET /rest/node-files/content` | On the phone's list (`phone-permissions.ts:17`); refuses AutoByteus's own files to a phone with 403 (`user-file-reply.ts:81-83`); `no-cache` with an ETag (`:90-93`) | No server change |
| `composables/remoteRuns/remoteRunFile.ts` | `remoteRunFileNode` is the one decision "this run's paths are on another node"; `RUN_VIEW_FILES_KEY` is provided by `AgentEventMonitor.vue:125` | The place for the conversation's picture rule |
| `composables/useAuthorizedObjectUrl.ts:114-203` | The map loader drops everything on any change and publishes only when all have loaded. `refresh` in its result has no user | Must change for REQ-003 |
| `components/workspace/agent/AgentConversationFeed.vue` | On the base 493 lines, 477 not blank (corrected in SR-003: the first count was the prototype's) | A few lines fit |
| File panels (`FileViewer`, `MarkdownPreviewer`) | Never rendered inside `AgentEventMonitor`; `MarkdownPreviewer` passes its own resolver | A preview cannot pick up the conversation's resolver |
| Past work journals (rough search) | Absolute paths and `file://` are the common picture forms; `<img src="/abs…">` is rare | Scope of REQ-001 |

## Probes And Reproduction

All runs: real node from this worktree, production phone bundle, 390×844, 8 Mbit/s unless said.

| ID | Method | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| INV-01 | Base, probe case MSP-1002-1 | Path asked at the page's own origin without the key, 401; icon + name. `file://` picture has no `src` | Reproduced | `evidence/phone-before.png`, `evidence/reproduction-phone-cases.patch` |
| INV-02 | Base, MSP-1002-2: `nuxt dev` with the owner credential, standing in for a window on another node and for a browser | 200 with the app's own page; width 0 | Reproduced | `evidence/desktop-other-node-before.png` |
| INV-03 | Base, run on a second node | This node asked for the path (401) | Reproduced | MSP-1002-1 |
| INV-04 | Prototype A (resolver only) | Both cases show pictures, but nothing until 7.0 s for four 1.6 MB pictures; the feed ends 886 px above the newest message; no read for the other node's run | Measured | — |
| INV-05 | Trace of scroll events in the feed (temporary logging, removed) | When a picture gets its `src`, its name disappears and the content shrinks; the browser moves the scroll position; that scroll event is handled after the picture has grown, reads "not near the bottom" and stops the following | Measured | `evidence/follow-latest-check.mjs` shows the old rule 463 px off in Chromium |
| INV-06 | Parallel reads | All four pictures arrive together at 6.6 s | Measured | — |
| INV-07 | Prototype C (one by one) | 1.9, 3.5, 5.2, 6.9 s | Measured | — |
| INV-08 | Prototype D (one by one + follow rule) | Both cases pass; 0 px from the bottom after each picture; reader scrolled up 500 px unmoved; key in the header, never in an address; missing file: icon + name | Measured | `evidence/prototype-source.patch`, `evidence/phone-prototype.png`, `evidence/desktop-other-node-prototype.png` |
| INV-09 | Follow rule alone, Chromium and WebKit | New rule: 0 px off in both; reader who moved up not moved | Measured | `evidence/follow-latest-check.mjs` |
| INV-10 | Redrawing the message 40 times while a picture is shown, Chromium and WebKit | No empty frame | Measured | `evidence/streaming-redraw-check.mjs` |
| INV-11 | Prototype D, unit tests of `components/workspace/agent` + `components/conversation` | 322 pass, 5 fail, all in `AgentConversationFeed.spec.ts`: they put the reader at 100 px in a feed that never stood at its latest edge | Measured | — |
| INV-12 | Prototype D, `pnpm -C autobyteus-web typecheck` | Pass | Measured | — |
| INV-13 | Prototype D, `pnpm check:module-cycles` | Exit 0; no new reciprocal pair, no enlarged group; two review notes for new imports inside existing groups | Measured | disposition in `design-spec.md` |

| INV-14 | SR-003, `evidence/SR-003-keep-place-check.mjs`: load the picture first, then measure, put it in and correct in one step; Chromium and WebKit, `blob:` and node addresses, PNG and SVG | The picture has its full height in that same step in both engines. The reader's line moves 0 px in every frame; without the correction 714 px in WebKit. Chromium's own correction is not doubled. Each file is read once | Measured | the script |
| INV-15 | SR-003 prototype on the real phone page, both engines (`evidence/SR-003-phone-probe.mjs`, cases API-06, API-07, MORE) | Tap on "Thinking": 0 px. Pictures above the reader: 0 px. Pictures last in the message: at most 12 px from the bottom in every frame. Pictures inside an opened "Thinking", reader further down: at most 1 px. An answer that grows below its picture: 0 px off, no frame without the picture | Measured | the script |
| INV-16 | iOS 26.1 simulator, `WKWebView`, real drag and fling (`evidence/SR-003-ios-touch-check/`, standalone page, three pictures of 233 px above the reader) | Correcting at once: under a finger the correction is lost (the text jumps 233 px, as without it); in a glide it flickers by about 250 px or ends the glide (548 to 586 px of about 980). Waiting until the finger is up and three checks 50 ms apart see no scroll: drag 384 px (383 without pictures), fling 1007 px (975 to 1006 without), no jump, 4 of 4 each | Measured | the project |
| INV-17 | SR-003 prototype, `MSP-1002-1…3` | Pass, twice. An earlier build failed `MSP-1002-2` (278 px off): a picture named twice in one message was held at its first place only; fixed in the prototype | Measured | `evidence/SR-003-prototype-source.patch` |
| INV-18 | SR-003 prototype: unit tests, typecheck, cycle check | The feed's **original** spec from the base passes unchanged. 6 picture tests fail because the test environment never loads images. Typecheck passes. No new reciprocal folder pair | Measured | — |
| INV-19 | An answer is still being written; the person taps "Thinking" at the latest message; base and prototype, both engines | The feed pulls them to the bottom in most rounds; once they have scrolled they stay. The same on the base | Reproduced on the base | FU-006 |
| INV-20 | A touch on text that is still being written (API/E2E, `evidence/API-16-touch-on-written-text.txt`; Chromium and iOS 26.1) | A touch sends all its events to the element it began on. The renderer replaces that element with each piece of the answer, so the feed never hears the end, and its "a finger is on the feed" stays true until the next touch. The element itself got its `touchend` in every such run, also off the page | Measured by API/E2E | CR-3 |
| INV-21 | SR-004 prototype: the feed listens for the end at the element the touch began on (`evidence/SR-004-touch-end-prototype.txt`) | Component test with the element removed: `touchend` and `touchcancel` pass, both fail without the change; element still there: one lift, put in once. The feed's base spec passes unchanged (19 of 19). API-16 in Chromium: the picture shows without a second touch. iOS not run with the change | Measured | the evidence file |

- **Why CR-3 was missed:** I took the feed's `activeTouch` over as a fact and did not ask when it is wrong. On the base a flag that stayed true cost little; now pictures wait for it. My finger check (INV-16) used finished text.
- **Why the first solution failed** (CR-1, CR-2): it read a height change and a scroll event afterwards and guessed what had caused them. A section that a person opens looks the same as a picture that arrives. My check of it had the pictures below the reader and measured `scrollTop`, which does not change when the text moves.
- The probe's overall verdict was "Fail" in the prototype runs although both cases passed. I assume it counts the browser's error line for the deliberately missing file; not confirmed.
- Temporary diagnostics: logging in the feed; removed. The product source is back at the base.
- Reproduction to start from: `git apply tickets/in-progress/chat-answer-images-1002/evidence/reproduction-phone-cases.patch`, build the phone bundle, then `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1002-1,MSP-1002-2 --output-dir=<fresh>`. Fails on the base, passes with `prototype-source.patch`. The cases assert only that the pictures show; times, feed position, scrolled-up reader, missing file and the other node's run are recorded values that I read in the output.

## Structural And Payload Surface Inventory

- Payload surfaces: none.
- Structural surfaces: web renderer only (one resolver, one loader composable, one feed rule).
- API, persistence, security, deployment, ownership boundary changes: confirmed absent.

## Persisted Data And State Facts

Not affected.

## Product Design

Not requested; no new screen, control or text.

## Supplemental Artifact Inventory

| Path (`evidence/`) | Purpose | Related | Status |
| --- | --- | --- | --- |
| `reproduction-phone-cases.patch` | Probe cases that reproduce the bug | Asserts AC-001, AC-002; records values for AC-004, 006 to 009 | Start from it |
| `prototype-source.patch` | Working prototype; not production code | all | Reference; the design differs where `design-spec.md` says so |
| `SR-003-prototype-source.patch` | Working prototype of the current design, on commit `42a378b5cf`; not production code | REQ-003, 004, 008 | Reference; replaces `prototype-source.patch` for the feed and the renderer |
| `SR-003-phone-probe.mjs` | API/E2E's probe with the cases MORE and LIVE added | AC-006, 007, 012 | Reference |
| `SR-003-keep-place-check.mjs`, `SR-003-ios-touch-check/` | Standalone checks of the correction and of the finger | AC-007, AC-013 | Reference |
| `SR-004-touch-end-prototype.txt` | The change that ends CR-3, with its results | AC-014 | Reference |
| `follow-latest-check.mjs` | Check of the withdrawn follow rule | — | Superseded |
| `streaming-redraw-check.mjs` | Standalone browser check | REQ-003 | Reference |
| `phone-before.png`, `phone-prototype.png`, `desktop-other-node-before.png`, `desktop-other-node-prototype.png` | Before and with the prototype | REQ-001 | Reference |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution / Owner | Status |
| --- | --- | --- | --- | --- |
| UNK-1 | Unknown | The packaged desktop window with its embedded node was not run. `NodeCredentialAttacher` adds the owner credential to every request to a node, pictures included (read) | AC-003 / API/E2E | Closed: API-05 passed |
| UNK-2 | Unknown | A real iPhone was not used. The two browser mechanics were checked in WebKit, the whole page only in Chromium | Named in the validation report | Open, low. iOS 26.1 was run in a simulator with a standalone page, not with the phone page |
