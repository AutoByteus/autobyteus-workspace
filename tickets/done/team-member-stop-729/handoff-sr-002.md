# autobyteus-729 — Round 2 result (SR-002): approved requirements and design → implementation

- Package: `team-member-stop-729`; Task autobyteus-729 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`). Requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- Classification: `Architecture Design Complete`, `task_size = Medium`, `architectural_risk = Low` → direct implementation route.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`. Branch `codex/autobyteus-729-team-member-stop`, fast-forwarded to `origin/personal` cfd111ac9a (the beta.10 release record). There is one commit on it, `d31640c334`, with the ticket documents. Nothing is pushed. Finalization target: `personal`, via Delivery with the PM's merge go. No release.
- Untracked build output from my investigation build, not to be committed: `autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`.
- Background tasks: none of mine are running. A `dist/app.js` on port 61246 belongs to another worktree (autobyteus-219); don't touch it.

## The request, in his words and the PM's

- The founder (phone, docker-8001, beta.8): "I feel currently the stop button stop the whole team not individual, please ask the software engineering team to find out."
- The Task asks for four things:
  - reproduce it on an isolated instance;
  - say in plain words what each stop does;
  - fix what differs, red test first, with the wording unambiguous on the phone;
  - extend `stop-generation-probe.mjs` with a three-member Team case.

## Approval basis

- `requirements-doc.md` is approved at SR-002. The PM approved it in the founder's name on 2026-12-04, with his words "you decide, you know best".
- DEC-004 is decided as (b): "a running Team never shows grey; when no member is working it shows green (waiting), the same on every runtime, one rule on the node (also a running Team before its first message)".
- REQ-002 and REQ-004 are approved as proposed. REQ-001 and REQ-003 are within the Task's direction.
- **Build go:** the PM said on 2026-12-04: "beta.10 is published and verified; the MERGE FREEZE on origin/personal is LIFTED. You may now build 729 … use your isolated test instance, not his nodes. Rule files stay unchanged without his yes."

## What to build (details: `design-spec.md`, Change Sequence)

1. **REQ-005 (node):**
   - Add `foldLiveTeamStatus` in the contracts' `team-aggregate-status.ts`: the team fold, but `idle` instead of `offline`.
   - `RunStatusEntry` keeps `runLive` from its root registration, uses the live rule while live, and tells its state on every registration change.
   - The Task page's `runOwnStatus` uses the live rule for an active Team.
   - Peer Teams and Org-mounted Teams stay as they are (FU-729-01, FU-729-02).
2. **REQ-002 (phone and desktop Settings):**
   - With a member of a Team/Org (or a Team copy) open, the stop is a visible text button on its own line, "Stop <run name>". Use the same test ids, one tap.
   - The run's own view keeps the icon (REQ-003).
   - Export `savedRunName` from `runMemberTree.ts`.
   - Rename `runSettings.delegated.stop/stopping` to `runSettings.stopNamed/stoppingNamed` (en, zh-CN, every usage).
3. **REQ-004:** add SGD-09 to `stop-generation-probe.mjs` (three AGY members, Stop on `b`, `a` and `c` stay running, the Team stays live; then the Team row reads idle, and offline after terminate). Add the MSP-67 visible-text assertion in `mobile-every-run-settings-cases.mjs` (Grok sparingly).
4. **Red tests first**, as the design lists them: contracts, run-status service, Task run control, `MobileRunSettings.spec`, `ExistingRunSettings` spec, and the AC-002 composer-Stop target test if it is missing.
5. **Reproduction to start from:** `evidence/repro/team-member-stop-repro.mjs` (command in the design's Guidance). R2 on AGY must turn from `offline` to `idle`.

## Constraints

- DESIGN.md and TESTING.md apply:
  - one heavy run at a time, no wait loops;
  - `env -i` for live runs, with the 1-minute load under 40;
  - no Docker against the real daemon.
- Use test data on an isolated instance only. Never use the founder's nodes or runs; they are not on beta.10, and they are his.
- No rule-file changes (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md). No release.
- Docs to sync are listed in the design (Change Sequence, step 7).

## Open risks and follow-ups

- FU-729-01: peer Teams can still show grey while live.
- FU-729-02: Org-mounted Teams.
- FU-729-03: dead `teamBranchStatus`.
- FU-729-04: Settings offers no stop for a live AGY Team copy whose members were all stopped.
- None of these is urgent. I send them to the PM when the ticket leaves the team.

## Documents

- `requirements-doc.md`
- `investigation-notes.md`
- `design-spec.md`
- `solution-revision-record.md`
- `follow-ups.md`
- `evidence/repro/`

All are in `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/`.

## Route

Handoff rules checked on 2026-12-04. Medium / Low matches the direct rule, so this goes to `/implementation_engineer`. The PM gets a short plain-words note for this round, as he asked ("Report per round").
