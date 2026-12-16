# Solution Revision Record: autobyteus-853 (`voice-input-transcription-853`)

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | initial coherent baseline after the 853 diagnosis and the founder's direction | N/A | N/A | Ready for Approval | UC-001 to UC-011, REQ-001 to REQ-017, AC-001 to AC-016, DEC-001 to DEC-008 | baseline for the founder's review; DEC-001 and DEC-002 need him |
| SR-002 | Requirements | the founder's architecture direction (2026-12-15/16): a separate transcription server project; Voice Input configures a provider (address + key); the standard transcription API; users' own endpoints | N/A | Ready for Approval | Approved | UC-001 to UC-013; REQ-001 to REQ-018; AC-001 to AC-017; DEC-001 to DEC-012 | approved within the direction; design starts with the data contract |
| SR-003 | Requirements and Design | the contract validation and the design's investigation (2026-12-16): F-1 to F-6; UC-006's trigger; the sizes; the microphone panel on other nodes; the idle memory rule | F-1 to F-6 (`data-contract.md` §8) | Approved (SR-002) | Approved; design spec written | UC-006, UC-014 (new), UC-015 (new); REQ-007, REQ-013, REQ-019 (new), REQ-020 (new); AC-005, AC-012, AC-018 (new), AC-019 (new); DEC-012 | approved within the direction, user informed; the design follows the validated contract |
| SR-004 | Requirements and Design | the Product Team's consistency review of `ui-ux-spec.md` (2026-12-16), its "Design needs" 1 to 7 | the readiness check cannot detect an unknown model; `ready` alone cannot tell progress from failure | Approved (SR-003) | Approved; design spec updated | UC-001; REQ-011, REQ-019; AC-018; C-4, C-5, C-6 | approved within the direction, user informed; the UI spec found consistent |
| SR-005 | Design | ARCH-REV-001 (Fail, Design Impact: AR-001, AR-002, L-001) and the founder-requested UI consistency and flow review (F1 to F5) | in-flight work had no end and no staleness rule; the server's unexpected end had no status row | Approved (SR-004; unchanged) | Revised | C-4 rows `server-stopped`, `enter-server`; Provider's in-flight rule; DS-008, DS-010; L-001 | no requirement changed; the UI revision is with the Product Team |

## Revision Entries

### SR-001: Voice Input on every node with a choice of transcription server

- **Phase and classification:** Requirements, Initial Baseline.
- **Trigger:** the founder's direction in the 853 discussion (2026-12-15) and the PM's scope widening (855 merged into 853).
- **Triggering finding IDs:** N/A.
- **Prior status:** N/A.
- **Current status:** requirements Ready for Approval; no design yet.
- **IDs affected:** all, as listed in the index.
- **Scenario basis:** the founder's Docker ARM64 node (853 diagnosis); the rejected scenarios are recorded.
- **Why recorded:** the first baseline presented to the founder.
- **Sections:** all of `requirements-doc.md` and `investigation-notes.md`.
- **Supplements:** the 853 diagnosis (evidence only).
- **Product design:** N/A.
- **Intended behavior changed:** Yes (new behavior).
- **Approval:** pending: DEC-001 and DEC-002 are Needs user; the rest is within the direction.
- **Design and review basis:** N/A.
- **Classification:** N/A.
- **Handoff:** none yet.
- **Downstream impact:** none yet.
- **Remaining gaps:** ASM-001, ASM-002, RSK-001 and RSK-002 are for architecture investigation.
- **Next action:** the founder answers DEC-001 and DEC-002; then approval, then the design (the data contract first).

### SR-002: provider model (our own transcription server, or an endpoint with address and key)

- **Phase and classification:** Requirements, Refinement (the user changed the intended design direction before approval).
- **Trigger:** the founder, 2026-12-15/16:
  - the transcription server is its own project, and Voice Input downloads and starts it;
  - Docker configures the Mac's endpoint;
  - local needs no key, and providers bring their configuration;
  - "yeah" to the key once it is reachable from other computers, and to the standard API;
  - "some users have their own transcription endpoints … they can just configure";
  - "start to write the contract file and validate it. Then we start the design process."
- **Prior status:** SR-001 Ready for Approval (not approved).
- **Current status:** SR-002 Approved (Solution Designer within the founder's direction, user informed 2026-12-16).
- **IDs:**
  - REQ-002, 003, 004, 005, 006, 009, 010, 011, 012, 013, 017 rewritten;
  - REQ-018 new;
  - UC-001, 003, 004, 012, 013 rewritten or new;
  - SR-001's pairing-based serving superseded;
  - DEC-001/002 decided by the founder; DEC-009 to DEC-012 new.
- **Intended behavior changed:** Yes.
- **Approval:** SR-002 by the Solution Designer within the founder's direction; the reference is this conversation, 2026-12-16.
- **Design:** none yet; the design begins with the data contract.
- **Remaining:** ASM-001, ASM-002; the base revision of `autobyteus-voice-runtime`.
- **Next action:** the contract file and its executable validation, then the design, then Product Design (the founder asked for Claude Sonnet 5.5, xhigh).

### SR-003: the validated contract and the design's corrections

- **Phase and classification:** Requirements refinement (evidence-driven, within the direction) and the first design.
- **Trigger:** the contract validation (29 of 29 after its fixes) and the architecture investigation, 2026-12-16.
- **Findings:**
  - **F-1:** the server decodes the WAV itself, because MLX needs `ffmpeg`;
  - **F-2:** Voice Input checks the 25 MB limit before sending;
  - **F-3:** services need a model name;
  - **F-4:** the common subset holds;
  - **F-5:** a server part cannot choose the client's error code;
  - **F-6:** the server ends when Voice Input's stdin closes.
- **Requirement changes:**
  - **UC-006 and REQ-013:** the carry-over happens at the owner's Voice Input Update, and 1.0.0 keeps dictating until then.
  - **The sizes:** the environment is 1.3 GB and the model 459 MB, not "a 2 GB model".
  - **REQ-007:** failures reach the clients as `ACTION_FAILED` with the cause's message. The phone shows its generic text and the desktop the message.
  - **New UC-014 and REQ-019:** this computer's microphone choice and Test show only on the card of the node this computer dictates with.
  - **New UC-015 and REQ-020:** after 30 idle minutes the server gives back the model's memory and keeps listening.
- **Contract changes:**
  - C-1: `sharing: {port, apiKey} | null` replaces the separate `port`, `allowOtherComputers` and `apiKey` fields.
  - C-1b keeps 1.0.0's layout.
  - C-2 adds stdin and the idle memory release.
  - C-3 sends causes as messages, with no 848 codes.
  - C-7 needs no folder rename; the environment is reused.
- **Intended behavior changed:** Yes, small and within the direction. UC-014 follows from REQ-001; UC-015 preserves 1.0.0's behavior; REQ-007 now states what the unchanged phone and node really do.
- **Approval:** the Solution Designer within the founder's direction (2026-12-16); the user is informed in the next report.
- **Design:** `design-spec.md` (SR-003), which follows the validated contract.
- **Remaining:** ASM-001 and ASM-002, both for API/E2E.
- **Next action:** finish the design, then the Product Team's UI task (Claude Sonnet 5.5, xhigh), then present the reviewed design to the founder before implementation.

### SR-004: the Product Team's consistency questions

- **Phase and classification:** Requirements refinement and design revision (within the direction), from the Product Team's UI work.
- **Trigger:** the consistency request from the Product Team's coordinator (run `product_ui_ux_designer_37b29197d5b74e11a8e5a099ce797db3`), 2026-12-16, on `ui-ux-spec.md` (`/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/voice-input-providers-853/tickets/in-progress/voice-input-providers-853/`).
- **Answers:**
  1. **`status.state`:** added to the page's View, with `status.reason {code, host?, port?, httpStatus?}` so the page translates by code, not by matching English text. The node's `status()` stays `{ready, message}`.
  2. **Messages:** adopted as written ("transcription server"; in-progress messages begin "Getting ready: "; the three new ones). C-3, C-4 and C-6 carry them; the code keeps `provider`.
  3. **`setProvider this-computer` while in use** keeps `sharing` (Try again); **saving an endpoint** re-checks at once, also unchanged (Check again).
  4. **A saved key and another origin:** Voice Input enforces it too: with `apiKey` absent and a new origin, the key is cleared (REQ-011).
  5. **The web additions:** accepted into the Change Scope (card status line, list poll, other-node note, the panel's not-ready line, the wording fixes). The list poll is the engineering choice for "the card follows the page": no bridge change.
  6. **The unknown model:** UC-001 is corrected; it fails at dictation with the server's own message (S11d). A model-list test was rejected: servers that load on demand (for example Speaches) do not list every model, so a working setup would show Not ready and lose its microphone.
  7. **Noted:** the Folder row dropped (the View has no folder); 1.8 GB is measured on Apple silicon only (ASM-003); the card's status line stays English, as for every extension.
- **Intended behavior changed:** Yes, small: UC-001's model case, the key-origin rule, the REQ-019 additions.
- **Approval:** the Solution Designer within the founder's direction (2026-12-16); the user is informed in the next report. The UI spec is approved by this consistency finding (the founder's standing word for the Product Team).
- **Remaining:** ASM-001, ASM-002, ASM-003, for API/E2E.
- **Next action:** the Product Team finalizes; then architecture review (Large/High), then the reviewed design goes to the founder before implementation.
- **Finalized (2026-12-16):** the Product Team approved and closed its ticket: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (Approved; visual references `…/visual-references/` VIS-001 to VIS-030; design repository branch `personal`, design commit `eaeb08f82f`, ticket closed at `02336c304b`). It found that SR-004's card poll could miss its TR-014 (model loading counts as ready). The design now reads the list every 4 s whenever the Extensions page is open (design spec, extensionsStore). No requirement changed.

### SR-005: architecture review ARCH-REV-001 and the UI flow review

- **Phase and classification:** Design revision (Design Impact from architecture review), within the approved requirements.
- **Trigger:** `design-review-report.md` ARCH-REV-001 (2026-12-16): Fail, 9.6; AR-001 and AR-002 (Medium), L-001 (Low). Also my consistency and flow review of the Product Team's UI for the founder (F1 to F5, sent 2026-12-16).
- **Changes:**
  - **AR-001:** Provider owns one in-flight rule: a work token that advances at start, stop and every choice, sharing or key change; a step or result applies only while its token is current; `stop` aborts the fetch and checks, kills the `prepare` tree and stops the server, settling within 4.5 s, so Remove and Update are safe. Server files and Server process take an AbortSignal. The design walk covers Off, Remove, Update and a switch while preparing, and a second save while checking; DS-010 states what an interrupted preparation leaves.
  - **AR-002:** C-4 gains `server-stopped`, after one automatic restart per 10 minutes; the recovery is Try again or Off/On; DS-008 agrees. The Product Team adds its text with F1 to F5.
  - **L-001:** the moved range is 20-217 at v0.3.2, with the getaddrinfo helper beside the download code.
  - **F3:** C-4 gains `enter-server` for a node with no build; the Product Team may reword it.
- **Intended behavior changed:** No requirement changed. The automatic restart keeps 1.0.0's behavior (its worker restarted on the next use).
- **Remaining:** the Product Team's UI revision (F1 to F5, `server-stopped`), then architecture re-review of SR-005, then the founder's design review.
- **UI revision 2 (2026-12-16):** the Product Team's revision 2 (branch `design/voice-input-providers-853`, commit `4a890602`) resolves F1 to F5 and adds `server-stopped` and `enter-server`; found consistent. Contract changes it brings: messages never say "this computer" (`ready-here` "on this node"; `preparing` and `checking` drop "Getting ready: "; the refusals and the catalog description say "node"); `enter-server` worded "Enter the address of a transcription server."; the page bridge's load message gains the optional `nodeName`. Design: `extensionPageBridge.ts` and `ExtensionPageFrame.vue` join the Change Scope.
- **Finalized:** revision 2 is merged into the design repository's `personal` (head `d4cbe723`, design commit `4a890602`): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` and `visual-references/` (39 images). Unchanged from what was found consistent.
- **ARCH-REV-002 (2026-12-16): Fail, 9.8; AR-003 (Medium, Design Walk, MP-006).** One counter did two jobs: every `setProvider` advanced it and aborted a starting server, and a listening server's end was checked against an undefined "life token". Fixed in Provider's in-flight rule: a work token for work in flight (advanced only by new work; choosing this computer while it prepares, starts or listens changes nothing, as C-5 says) and a server-life token held by the server's handle `{port, ended}` until Provider stops that server. DS-008 uses the same names; the design walk adds MP-006. The residual of a `prepare` outliving a killed node is closed with `prepare.lock`. No requirement or contract shape changed.
- **ARCH-REV-003 (2026-12-16): Fail, 9.8; AR-004 (Medium, Design Walk, MP-007).** The `prepare.lock` added for ARCH-REV-002's residual killed by a recorded process-group id, which could hit an unrelated program after id reuse. Replaced by the reviewer's option (a): the runtime's `prepare` runs under `prepare_guard.py`, which holds an exclusive OS file lock for the whole run and ends its children when its stdin closes; a second bring-up waits for the lock (status `preparing`). Nothing is killed by a recorded id. Contract C-2b added (add-only in runtime 0.4.0).

### SR-006: the founder's direction for the settings page

- **Trigger:** the founder, 2026-12-16: "Why did you make the UI a little bit too complicated? … it asks where the transcription will be stored … what I imagine is … different options … The user can select like an internal transcription server", then "it's a very simple UI … One is built-in … Others allow us to give the URL … the built-in provider is just the provider's configuration. Maybe we integrate Google in the future as well."
- **Change:** the page offers the transcription provider as options, **Built-in** and **Other server**, each with only its own settings; no "where" question. The contract's provider kind `this-computer` is renamed `built-in` (and the View's `thisComputer` → `builtIn`), so the code says what the page says; `endpoint` stays for the standard-API kind. Not yet implemented, so the rename costs nothing. The prototypes in `contract-validation/` keep the old name (throwaway).
- **Google:** FU-003, a later provider kind (REQ-015).
- **Intended behavior changed:** No. Names and the page's structure only. Approved by the founder's own words.
- **Next:** the Product Team's revision 3; then architecture re-review together with AR-004's fix; then the founder's design review.
- **UI revision 3 (2026-12-16):** found consistent (design branch `design/voice-input-providers-853`, commit `e5445b76`; finalization pending). Contract: `none-chosen` "Choose a transcription provider."; the catalog description "Dictate instead of typing, with built-in transcription (about 1.8 GB, downloaded once) or another server."; `ready-here` shown as sent; SR-005's `nodeName` dropped (the page names no computer), so `extensionPageBridge.ts`, `ExtensionPageFrame.vue` and `extensions.md` §5 leave the Change Scope.
- **UI revision 3 finalized (2026-12-16):** `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md`, 43 visual references; design commit `e5445b76`, approval `52545f69`, `personal` head `e96a787f`. Unchanged from what was found consistent. The UI is final; one complete architecture review request follows.
- **ARCH-REV-004 (2026-12-16): Pass, 10/10.** AR-004 resolved; SR-006's rename and UI revision 3 verified against the contract. The reviewer held the implementation handoff until the founder approves the design. Residual notes are in the design's Guidance For Implementation; REQ-002 and UC-003 now use the word "Built-in" (wording only).
- **Design approved (2026-12-16):** the founder, 2026-12-16: "you understand the whole like flow, right? … if you think it's consistent and logical and then if you review past then it's a past for me as well. If you have feedback … you should ask … [the] designer to continue to update and until you feel like, okay, it's complete, it's reviewed." I found no remaining feedback: the page already shows "Downloads about 1.8 GB once." under the dropdown before Download is pressed, so the button keeps its label. Handed to `/implementation_engineer`. Releases are not authorized.

### SR-007: the download size wording (ASM-003 measured)

- **Trigger:** API/E2E's ASM-003 measurement (2026-12-16): linux-x64 934,275,090 bytes on disk (about 1.25 GB received), win32-x64 800,855,929 bytes; darwin-arm64 about 1.8 GB. Windows is more than half below "about 1.8 GB", the threshold ASM-003 set.
- **Change (DEC-014):** "about 1.8 GB" becomes "up to 1.8 GB" in the catalog description, Built-in's line and the `preparing` message, in both languages. No field, behavior or requirement changes; a copy change over the approved UI spec, decided under the founder's standing word on design (the Product Team is told for its record).
- **Also (DEC-013):** the Mac Docker path is accepted by equivalence while the founder's answer on throwaway containers is open.

### SR-008: the founder asks for a beta release and a real Docker-node test

- **Trigger:** the founder, 2026-12-16: "By the way this ticket needs a release of beta please. And of course … the testing should make sure that the Docker node can also be used … I guess the API E2E are able to test that part. Yeah, please update in the requirements."
- **Changes:** REQ-021 (a beta release in the order runtime, package, AutoByteus beta with the privacy policy, catalog); AC-020 (a new throwaway AutoByteus node container on Docker Desktop dictates through Voice Input 2.0.0 to a test Mac node's Built-in server, with before/after listings and cleanup; the founder's containers, volumes, settings and nodes untouched); AC-021 (the release, by delivery). DEC-013's equivalence is superseded for the Mac Docker path. No design change beyond the release section.
- **Addendum (2026-12-16, Project Task Manager):** after 863's release the 1.5.18 line is closed on iOS and `v1.5.19-beta.1` is published. AC-021 and the release section now require the beta version to be chosen from the current tags and Apple's version state, and recorded in the release evidence (DEC-015). The default next-beta suggestion may still point at 1.5.18 until 865 lands. Release-step detail only; no change to intended behavior or design.
- **Addendum (2026-12-16, the founder):** the catalog may be released while the iOS TestFlight upload is pending, because the iOS app is unchanged (DEC-017 revision). Release-order detail only; no change to intended behavior or design.
