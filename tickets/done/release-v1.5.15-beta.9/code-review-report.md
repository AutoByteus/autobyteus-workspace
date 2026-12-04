# Code Review Report — release v1.5.15-beta.9 (autobyteus-730): failure-origin review of the pre-tag release smoke

## Review Meta

- Entry point: API/E2E failure-origin review (API/E2E round 1 on `origin/personal` `1fd5d41883`). No tag exists.
- Inputs:
  - `api-e2e-execution-coverage-report.md` (API-730-01…05);
  - `evidence/api-e2e/` (`repro-agy.log`, `pre688-agy.log`, `repro-live-claude.log`, `suspects/`);
  - `evidence/delivery/pretag-release-smoke-diagnostic-team-member-own-stream.txt`;
  - autobyteus-688's design spec (`tickets/done/conversation-order-688/design-spec.md`, C-6).
- Scope: whether the failing scenarios still represent approved behavior, and where the failure originates. This is not a general suite review.

## Is the failing behavior still approved?

- **Product behavior (as designed): yes, the product is right.** 688 C-6 "Root streams (revised for AR-003)":
  - Team and Org root streams **stop sending members' conversation frames**: `SEGMENT_*`, `TOOL_*`, `TURN_*`, `ASSISTANT_COMPLETE`, `ERROR` from the member's `AgentRun`, and so on.
  - `AGENT_STATUS`, `TOKEN_USAGE_UPDATED`, `MEMBER_INPUT_MESSAGE` (settlement) and `TEAM_COMMUNICATION_MESSAGE` stay.
  - A member's conversation is read from `/ws/agent/<memberRun>?root_kind=agent_team|agent_org&root_run_id=<root>`.
  - The Org view follows the same table.
- **Delivery's diagnostic matches that exactly.** The Team stream carried `CONNECTED, TEAM_EXECUTION_VIEW_SNAPSHOT, RUN_TREE_SNAPSHOT, TEAM_RUN_LIFECYCLE, AGENT_STATUS, MEMBER_INPUT_MESSAGE`. The member's own stream carried `… USER_MESSAGE, SEGMENT_*, TURN_COMPLETED` (`ownStreamTurnCompleted: true`).
- **The tests' waits are stale.** I read the consumers at `1fd5d41883`:
  - `agy-linked-skills-transport.e2e.test.ts`:
    - E04 (L286, L297-300): the lead member's `TURN_COMPLETED` on `/ws/agent-team`;
    - E05 (L328, L334-335): the director's `TURN_COMPLETED` inside `ROOT_EXECUTION_EVENT` on `/ws/agent-org` (the director is an Org member);
    - E06 (L367, L379): `DELEGATED:` in the lead member's reply content on the Team socket;
    - E10 (L532, L535): the designer's `TURN_COMPLETED` on the Team socket.
  - `workspace-skill-links-live.e2e.test.ts`: the "brand-new team member" case (L300) calls `ask` (L164-176), which waits for the member's `TURN_COMPLETED`/`ERROR` on the Team socket.
  - Every one of these reads a frame that 688 C-6 removed from the root stream.
  - E04's first check (the skill failure text) still passes, because that refusal is the root's command answer, not a member conversation frame. It stays valid.
- **Origin control:** the same AGY file passes 10/10 on `464bda0e9b`, 688's first parent (`pre688-agy.log`), and fails 4/10 at the head (`repro-agy.log`). The Claude live case fails with only `AGENT_STATUS` in the tail (`repro-live-claude.log`).

## Classification

- **Origin: invalid/stale test.** autobyteus-688 (`03d32aac3d`) intentionally moved members' conversation frames to the member's own stream, and these tests still wait on the root stream. There is no implementation defect, no Design Impact and no Requirement Gap; 688's approved behavior is unchanged.
- **Class: `Local Fix`, owned by API/E2E** (test code). This differs from the preliminary "owner implementation". Under the review classification rules, a stale test is API/E2E-owned. The fix changes only test code and test support, in the 730 carrier. It returns through API/E2E execution and my proportional test-code review, and delivery gets the commits from that route.
- **Was it detectable in 688's reviews?**
  - It was not a source defect: 688's product code does what C-6 says.
  - The miss was in stale-test selection. 688 chose suites by the queries it removed (IMP-18), not by what socket readers assert (TESTING.md's "A behavior removed or replaced…" row asks for the latter). The smoke's gated files were therefore never run on 688's code (API-730-05). This is already recorded by API/E2E with its durable check, FU-730-01.
  - Review-side lesson: when a change alters which stream carries a frame, the reviewer should also grep the socket readers' waits in gated suites.

## What the fix must keep (from the approved design and the PM's conditions)

- Read each member's conversation (`TURN_COMPLETED`, `ERROR`, the reply text, `DELEGATED:`) from `/ws/agent/<memberRun>?root_kind=agent_team&root_run_id=<team>`; for E05 use `root_kind=agent_org&root_run_id=<org>`. Send commands on the root socket as before: a member's own stream refuses commands with `COMMAND_NOT_ON_MEMBER_STREAM` (C-6).
- Keep every existing assertion, including the root view's status and token assertions and E04's skill-failure text on the Team socket.
- Open the member stream **before** sending, or rely on its snapshot (`AGENT_STREAM_SNAPSHOT`), so a fast turn's `TURN_COMPLETED` is not missed. `claude-self-turn-input.e2e.test.ts` L90-91 shows the pattern.
- Cover every consumer the smoke runs: E04, E05, E06 and E10, and the live "brand-new team member" case for claude, codex and grok, which share one `ask`.

## Follow-ups (recorded by API/E2E, not part of this fix)

- FU-730-02: the other stale root-stream waits (7 scripted suites failing, plus the live readers), as one list for carrier 725.
- FU-730-01: the TESTING.md row for stream-delivery changes (rule files are excluded from 730).
- Grok's 429 quota is not part of this failure.

## Latest Authoritative Result

- **Failure-origin review: Local Fix (stale test code), owned by API/E2E.** Product behavior is as designed (688 C-6). Recipient: `/api_e2e_engineer`.
