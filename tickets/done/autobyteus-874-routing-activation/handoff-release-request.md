# Release Requested: stable v1.5.19 (autobyteus-874)

- **Classification:** `Release Requested`. The work is already merged, and the software does not change.
- **Task:** autobyteus-874 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Requested by:** the founder.
  - In this conversation, 2026-12-17: "If user doesn't configure the router, it's still off, so no worries. So I think we can release a stable version. Please release a stable version."
  - Through `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`): "proceed with stable v1.5.19 after verification … have delivery follow RELEASE.md for stable, verify exact candidate and all gates, curated notes since v1.5.17 including permanent log removal and backup warning, routing behavior and native quota/live test limitations. Report tag, SHA, workflows, assets and verified publication. No separate deployment, App Store submission or changes to founder nodes."
- **Requirements:** `requirements-doc.md` in this folder: REQ-2, REQ-3 and AC-3…5, approved in SR-002. The founder chose D-2 (c): release as is, with no routing code change.

## What to release

- **Kind:** **stable v1.5.19** under RELEASE.md, the curated stable procedure. It becomes "latest" and replaces v1.5.17.
- **Candidate:** the current `origin/personal`, `3e6de7ad84` when this file was written. That is `v1.5.19-beta.3` (`8c71a15ec8`) plus ticket records only. Verify the exact candidate and run every RELEASE.md stable gate on it.
- **Not allowed:** a separate deployment, an App Store submission (iOS goes to TestFlight or wherever RELEASE.md's stable path ends, with no submission), changes to founder nodes, or a duplicate tag. If another release is running, stop and report.
- **Stop and report before tagging** on: a failed gate, a competing release, unexpected scope, or a credible critical token or cost regression.
- **Do not wait** for autobyteus-687's unfinished features. In the notes, name missing features as not included, never as regressions.

## Curated notes since v1.5.17 must include

1. **Permanent log removal and backup warning.** At startup the update permanently removes the legacy Model Routing logs (usage events in `run-events/`; decisions, switches and proposals). Save them before upgrading if you need them. Rollback is not supported; contact support rather than installing an older version. Run conversations and router request history are kept.
2. **How Model Routing turns on** (D-2, investigation F-1/F-2):
   - It does nothing until the Model Router's model is chosen on Settings → Model Routing.
   - Choosing that model turns Model Routing on, unless its switch was turned off.
   - **Upgrading from v1.5.17:** if you chose a router model before and never turned the switch on, Model Routing is ON after the upgrade. Turn it off on Settings → Model Routing if you do not want it.
   - Auto-approve is separate and off by default.
3. **What routing does when on:**
   - The router picks a runtime and model for delegated agents that have no usable default; a default blocked by its usage limit counts as unusable.
   - At a usage limit, the card shows the router's suggestion and you tap. In v1.5.17 the run switched automatically; now it switches by itself only with auto-approve on (F-5).
4. **Limitations:**
   - A live usage-limit switch on a really blocked model was not tested (AC-021).
   - Native AutoByteus usage limits are not yet classified (D-25; autobyteus-873).
5. The other user-visible changes since v1.5.17, curated per RELEASE.md, including the 314 and 127 items already published in the 1.5.18/1.5.19 betas.

## Expected result

Return `Delivery Completed` to the Solution Designer with:
- the tag and SHA;
- every workflow's run URL and result;
- the published assets;
- confirmation that "latest" is v1.5.19;
- the notes as published.

If it cannot go ahead, return the blocker.

## Workspace

- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-874-routing-activation`.
- **Branch:** `investigate/autobyteus-874-routing-activation`, from `origin/personal` `3e6de7ad84`. It holds this ticket's records, uncommitted.
- **Finalization target:** `personal`, under RELEASE.md.
- **Checked at handoff:** no other release is running; the latest release is v1.5.17; no `v1.5.19` tag exists.

## Route

`Release Requested` → `/delivery_engineer`.
