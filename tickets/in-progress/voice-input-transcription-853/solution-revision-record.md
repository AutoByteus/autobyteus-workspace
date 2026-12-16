# Solution Revision Record: autobyteus-853 (`voice-input-transcription-853`)

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | initial coherent baseline after the 853 diagnosis and the founder's direction | N/A | N/A | Ready for Approval | UC-001 to UC-011, REQ-001 to REQ-017, AC-001 to AC-016, DEC-001 to DEC-008 | baseline for the founder's review; DEC-001 and DEC-002 need him |
| SR-002 | Requirements | the founder's architecture direction (2026-12-15/16): a separate transcription server project; Voice Input configures a provider (address + key); the standard transcription API; users' own endpoints | N/A | Ready for Approval | Approved | UC-001 to UC-013; REQ-001 to REQ-018; AC-001 to AC-017; DEC-001 to DEC-012 | approved within the direction; design starts with the data contract |
| SR-003 | Requirements and Design | the contract validation and the design's investigation (2026-12-16): F-1 to F-6; UC-006's trigger; the sizes; the microphone panel on other nodes; the idle memory rule | F-1 to F-6 (`data-contract.md` §8) | Approved (SR-002) | Approved; design spec written | UC-006, UC-014 (new), UC-015 (new); REQ-007, REQ-013, REQ-019 (new), REQ-020 (new); AC-005, AC-012, AC-018 (new), AC-019 (new); DEC-012 | approved within the direction, user informed; the design follows the validated contract |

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
