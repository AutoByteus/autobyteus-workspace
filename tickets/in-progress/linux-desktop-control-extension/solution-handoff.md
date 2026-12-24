# Handoff: Desktop Control (autobyteus-60), design revision SR-006
- Classification: **Architecture Design Complete**. Task size **Large**, architectural risk **High**. Solution revision SR-006,
  answering delivery's DR-001 (Blocked, Design Impact).
- From: Solution Designer (`solution_designer_d3747dc0655144d19969d6c3eff1a2ec`). Task: autobyteus-60, from `/project_task_manager`.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use`, branch
  `codex/autobyteus-60-linux-computer-use`. Ticket folder: `tickets/in-progress/linux-desktop-control-extension/`.
  Other worktrees beside it: `autobyteus-60-extensions` (`1b917e5`), `autobyteus-60-agents` (`f0de009`).
- State: SR-005 was reviewed, built, code-reviewed and validated (ARCH-REV-003, CRR-006, API-REV-003). Nothing is merged, pushed or released.

## What was wrong
autobyteus-834 was merged and released (beta.4, beta.5) with contract version 5, the number this ticket planned. On those betas our package
would install and show On, and no agent would have the tools (E-29). AC-011 wants "Needs a newer AutoByteus".

## Decisions
1. Desktop Control takes contract version **6** (DEC-012). If autobyteus-945, which also uses 6 on its branch, reaches
   `origin/personal` first, we take **7**: the same places change and no new design round is needed. The Project Task Manager is told.
2. The packer's rule "pack all of `server/`" moves with the number, so version 5 packages pack byte for byte as before.
3. Added in passing: `status(ctx)` gives its line in Chinese through `messageTranslations`, which version 5 brought (part of FU-006).

In `design-spec.md`: "The contract version" and the status table (Data Contract), file mapping, Rejection Log, Risks, UC-001 in the
Design Walk, Guidance. Behavior, card page, session program and tools are unchanged.

## For implementation
- Merge first: core `origin/personal` (`674938a23c`, 8 files conflict), extensions `origin/main` (`b3ec7c6`, 2 files conflict); agents'
  base is unchanged. Fetch again before merging. If 6 is taken on `origin/personal` by then, use 7.
- `release-deployment-report.md` has the conflict list, how to resolve them, every place that says 5, and the four-group rerun plan.
- Prove with the released beta.5 parser that the new package reads as not supported, and that `shared-file-system` packs as before.

## For delivery
Right before the merge into `origin/personal`, fetch and check that the number is still free, and tell the Project Task Manager.

## Please look hardest at
Whether anything besides the number clashes with what autobyteus-834 brought or autobyteus-945 will bring.

## Not proven
The merged tree: nothing was built from it yet. The user's own checks (AC-007, AC-010, his part of AC-002) come on the final build.

## Rules for everyone after this
- This is the user's real desktop. Test only in the Docker test desktop or the virtual machine; nothing may open a prompt, take a
  picture, send input or write an app file on his desktop without him present and told. Only he answers the prompt.
- The repositories are public: no picture of a real desktop, no private data.
- Releases (REQ-013: AutoByteus beta, package, catalog entry) only after every check has passed.
