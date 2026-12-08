# Handoff: Computers (autobyteus-739), Architecture Design Complete

- Classification: `Architecture Design Complete`, task size `Large`, architectural risk `High`.
- Route: `/architecture_reviewer`. The handoff rule matches Large or High.
- Package: `computers-739`, solution revision `SR-008`, 2026-12-07.
- Task: autobyteus-739 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
  - Requested by the founder through `/project_task_manager`.
  - Part of autobyteus-566. Depends on autobyteus-731.
  - Ticket 2 is autobyteus-752, "Computers for applications". It waits for this ticket and the founder's go.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739`.
  - Branch `codex/computers-739`, never pushed.
  - Base `origin/personal` at `7bba46634d`; that is also the finalization target.
  - The ticket folder `tickets/in-progress/computers-739/` is not committed yet.
- Other repositories in scope:
  - `AutoByteus/browser-docker`. Local clone: `/Users/normy/autobyteus_org/browser_docker`, `origin/main` at `f6fde98` (1.4.2).
  - `AutoByteus/autobyteus-skills`. Local clone: `/Users/normy/autobyteus_org/autobyteus-skills`. Changes go there as a PR, never to `main`.

## Original request and goals

The founder's words, in short:
- Rename sandboxes completely to **computers**: `create_computer`, `run_in_computer`, `destroy_computer`. Leave no confusing names; the other meanings of "sandbox" stay.
- Two kinds of computer:
  - plain: a Linux desktop with Chromium, and nothing of ours inside;
  - with AutoByteus: today's sandbox node.
- Chromium starts by itself (FU-731-01), through a clean base-image switch that replaces the `mobile-safe` leftover.
- A timed-out command is really stopped (FU-731-02).
- Same guardrails as today. Idle removal after 30 minutes replaces the lifetime parameter.
- The computer's screen in Studio: a "Computers" tab with an "Open computer" button.
- A sealed migration for the stored names.
- The skill `autobyteus-computers` as a PR.
- A security statement.

## Approval basis

- **Requirements:** Approved at `SR-006`.
  - The founder approved DEC-004 (sealed migration) and the complete rename: "renaming should be complete …".
  - Everything else was approved by the Solution Designer within the direction, on the founder's go relayed by the PM.
- **Design:** the Task requires the founder's approval before anything is built. On 2026-12-07 the founder delegated it:
  > "you will validate the data flow spines for each use cases, if working then you send for review for arhictcture reiewer. i will not do review myself"
  - The Solution Designer validated every use case (design-spec § Spine Validation Per Use Case): all hold, with four recorded refinements.
  - The design is therefore approved under that delegation (`SR-008`). This review is the independent check.
- **Review authority:** requirements-doc § Review Authority. A finding that adds behavior, policy, a migration obligation or a compatibility promise is a `Requirement Gap` and comes back to the Solution Designer.

## Documents (all in `tickets/in-progress/computers-739/`)

- `requirements-doc.md`: REQ, AC, scenarios, decisions, Scope Guardrail.
- `investigation-notes.md`: §5 and §6 hold the design-phase evidence.
- `design-spec.md`: the design, including the classification, the migration plan, the change sequence and the spine validation.
- `solution-revision-record.md`: SR-001 to SR-008.
- `data-contract.md`: the authoritative contract (tools, routes, record, container, migration, security statement in §8).
- `rename-inventory.md`: what is renamed and what is kept; the final search must match it.
- `follow-ups.md`: FU-739-01 to FU-739-05.
- `probes/`: real-Docker evidence (`computer-flow-probe.log`, `node-kind-screen.log`, `rfb-handshake.log`, `switch-image/`).

## Constraints (from the Task)

- No release. A later beta carries it only on the founder's word.
- No rule-file change.
- No stored-data change without a sealed migration (approved).
- Experiments: one computer at a time, named and removed by exact name.
  - Leave the founder's real nodes and the Docker launcher's state untouched.
  - Use no keys or tokens outside the test vault.
- DESIGN.md and TESTING.md apply. The live checks:
  - a fresh computer's desktop and CDP answer;
  - the browser-automation skill completes a small real task through the new tools;
  - the guardrails hold.
- browser-docker: publish only on the founder's word (DEC-008). The product pin must follow that publish, before merge.
- Do not push to the skills repository's `main`.

## Points for the reviewer's attention

1. **Desktop pipe.**
   - The pipe is generalized into `src/desktop-streams/`, with per-route closes, `onInput`, and one shared viewer registry.
   - `/ws/node-desktop` must keep its behavior.
2. **Owner-only routes.** `/ws/computer-desktop` and `/rest/computers` are owner-only (SR-007 refinement; FU-739-05 covers phones).
3. **Plain image source.** The plain computer's image is read from the shipped `docker/system-level.json`. That file is added to the server package's "files".
4. **Sealed migration `20261207_sandboxes_to_computers`.**
   - It calls the Docker CLI from inside the migration area.
   - It runs Docker only when old sandbox data exists.
5. **Old journal lines.** Journals of earlier runs render old tool calls through the generic line; no converter keeps an old name.
6. **Release order.** Base image publish (founder's word), then the product pin, then merge.

## Open risks

- The merge waits for the base image publish (DEC-008, the founder's word).
- Every Docker node runs on the new base image. The AC-009 regression covers this.
- Packaging must actually include `docker/system-level.json` (a packaging test will check).
- Agents configured with the old tool names will fail (no aliases, by the founder's direction).
- A renamed `.env` key is seen only from the next start.
- zh nodes get the default plain image (FU-739-04).

## Expected next step

Independent architecture review of the package. On Pass, the reviewer's route goes to implementation.
- The PM asked to be told when the implementation engineer has it.
- The Solution Designer will tell the PM once that is reported.

## Route record

- 2026-12-07: sent to `/architecture_reviewer` (run `architecture_reviewer_8b7bc1f4d48b4b18b5743a157bde73a2`), delivered.

## Round 2 (SR-009), answering ARCH-REV-001

- AR-001: for a computer with AutoByteus, use also counts any signed request its node makes to this node (relayed model calls, delegated-run messages, results, state notices). One hook on the remote routes only → `ComputerManager.notePeerActivity(nodeId)`, throttled (new DS-009). The Solution Designer decided it as owner of DEC-011 under the founder's delegation; REQ-005, AC-004 and DEC-011 are updated; the founder is informed. Residual: a delegated run silent for 30 minutes counts as idle (stated).
- AR-002: Migration Plan rewritten: retryable vs final item outcomes, status mapping (retry → FAILED, final → SUCCEEDED_WITH_WARNINGS, else SUCCEEDED), Docker absent → SKIPPED, timeouts 20 s for `ps` and 60 s per `rm`, fixtures for Docker down then up, a hang, an existing target, an unparsable records file.
- AR-003: Change Sequence step 4 names the changed registry and stream tests, the unchanged route tests and the per-route log labels.
- AR-004: rename-inventory "Kept" is a complete list of meanings (K1–K8) with path patterns; step 8's gate restated.
- AR-005: citation fixed to `RightSideTabs.vue:137` / `activeContextStore.ts:153-154`.
- Also: FU-739-01 notes that `expiresAt` / `expired` are gone.
- 2026-12-07: sent to `/architecture_reviewer` for round 2.

- 2026-12-07: ARCH-REV-002 Pass (9.9/10); the reviewer handed off to `/implementation_engineer`. AR-006 citation fixed.

## Delivery constraints added by the PM (2026-12-07)

- **Merge freeze:** stable v1.5.15 is being released from `personal` (autobyteus-756). Merge nothing of 739 into
  `personal` before the v1.5.15 tag exists; then refresh against `personal` and rerun where the two sides meet.
- **Base image publish (DEC-008):** when the build is validated, tell the Solution Designer. The Solution
  Designer tells `/project_task_manager`, which asks the founder for his yes to publish browser-docker 1.5.0. The
  product pin and the merge follow that publish.
- The Task is retitled "Computers".
