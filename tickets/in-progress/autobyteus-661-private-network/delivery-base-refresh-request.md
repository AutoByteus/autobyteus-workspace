# Delivery's base refresh, round 1: a Local Fix request to the implementation engineer

Author: delivery engineer. Date: 2026-12-01. Status: delivery is blocked on this merge (DR-001 will say so).

## What delivery did

- Delivery started on the Solution Designer's "WHOLE READY" (workspace `f237ef2e45`, autobyteus-network `cd8421a`, autobyteus-extensions `5c6380a`).
- Checkpoint commit `f6cfb950db` (local only): the reviewers' reports, the Solution Designer's requirements/investigation documents and the evidence folders that were untracked, so the validated candidate cannot be lost.
- `git fetch origin personal`: `origin/personal` is `fb362a7e57`, **64 commits** past the last merge (`aa6427ed70`, merge 3 `481e728729`): autobyteus-685 Rounds C, D1, D2 and autobyteus-688 Part A.
- Delivery ran `git merge --no-ff --no-commit origin/personal` to read the conflicts, then **aborted it**. The branch is back at `f6cfb950db`, clean (only untracked `*/dist/`). Nothing was resolved, committed or pushed by delivery: the resolutions below are code, a UI decision and a rewritten probe, which are not delivery's to make.

## Conflicts (3)

| File | What collides | Recommended resolution (yours to confirm) |
| --- | --- | --- |
| `autobyteus-web/components/settings/nodes/AddNodePanel.vue` | autobyteus-685 Round C (`1e65bd1989`) made the add-node form wrap by **its own width** (`.anp-form { container-type: inline-size }`, 48 rem, grid areas `address / name / collab / submit`, test id `add-node-grid`, uses `NodeCollaborationSwitch` and `draft.collaborate`). 661 rebuilt the same form (REQ-021: Address, Name, **Access code**, Add node; no switch: `NodeCollaborationSwitch.vue` no longer exists in our tree) with card-width rules (`.anp-grid`/`.anp-wide`, one column, two from 36 rem of the card, one line from 56 rem; UI-001). Both sides now add a `<style scoped>` block with a `.anp-grid`: git auto-merged the two blocks into one file. | Keep 661's form (access code, no switch, `NodeJoinFirstNotice`, `useAddWithAccessCode`). Drop 685's switch, `draft.collaborate` and 48 rem grid. Keep one `<style scoped>` block with 661's rules (36 rem / 56 rem, UI-001). Keep what 685 proved and still holds: each input shows its whole placeholder, nothing overflows, no sideways scroll, and the band wraps by its own width or its card's. Whether `.anp-form` should also be a size container (685's way) or the card stays the container (661's way) is your call; say which. Keep 685's `data-testid="add-node-grid"` on the grid (685's probe finds the grid with it). |
| `autobyteus-web/tests/e2e/remote-nodes-page-probe.mjs` | 661 **rewrote** this probe (cases `MN-01…MN-P`); the old `NP-*` cases are gone on our side. 685 added `NP-C2` (the add form's wrap case) between old cases `NP-05/NP-P` and `NP-13…NP-12`. Git shows ours empty, theirs about 280 lines. | Take ours. Do **not** bring back the old `NP-*` cases. Port 685's `NP-C2` measurement idea to the new form as one `MN-*` case: wrapped below 36 rem (and two columns from 36 rem, one line from 56 rem of the card), each input shows its whole placeholder, no overflow, no sideways scroll, English and Chinese, at Default / Large / Extra Large. Note 685's `measure()` takes the grid as `form.firstElementChild`; in our form that is the `<h4>`, use `[data-testid="add-node-grid"]`. The code field (`add-node-code`) takes the place of the switch in the checks. |
| `autobyteus-web/docs/settings.md` | The "Add" bullet: 685 rewrote it (capsule, 48 rem, container `.anp-form`); 661 rewrote it (access code, `NodeJoinFirstNotice`, the main-process route, Found lists, change dialogs). | Take ours as the base, add 685's one new fact (the band wraps by its own width, not the window's) in the new thresholds, and keep 661's text for everything else. Delivery reads this file again at docs sync and adds the card-width / UI-001 passages the code reviewer listed. |

Other files both sides changed (git auto-merged them, no conflict, but they need a look): `TESTING.md`, `autobyteus-web/generated/graphql.ts` (**regenerate it with codegen, never by hand; run `codegen:check`**), `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`, `autobyteus-server-ts/tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts`.

## The semantic check delivery asks for (overlaps in meaning, not in lines)

The 64 incoming commits touch 58 non-ticket files. These sit near 661's changes:

1. **"Owner of node <name>" labels** (autobyteus-677 S-5, autobyteus-685 Round D2): `UserMessage.vue` (`peerOwnerNode`, `peerRunNode`), `AgentConversationFeed.vue`, `agentStreamMessageProjector.ts`, `global-agent-run-message-runtime-builders.ts`, `remote-run-links.ts` `admitsOwner`. The node names come from peer data that 661 re-keyed (node keys, pairing model, `PeerStore` migration). Run the specs and e2e that exercise a run another node holds on 661's pairing model: the two-server e2e (`message-sender-built-server`, `remote-delegation-two-server` RC-35 family) and the 685 D2 probe case `MSP-685-3`, with real paired peers.
2. **autobyteus-685 Round C** (`teamRunOpenCoordinator.ts`, `teamMountedElsewhereError.ts`, `workspaceNavigationService.ts`, `delegatedRunsStore.ts`, `runHistorySelectionActions.ts`): a member tap on a live Team of another node. 661 changed how a node is reached (the desktop's private-network route). Check the Team open path on a paired remote node.
3. **autobyteus-688 Part A** (conversation order, the run list's clock, one inter-agent origin name): the web specs and the `test-support/conversation-order` layer run on our merged state.
4. The earlier notes still stand: 675's removed usage-limit names must not return (`git grep` finds nothing from our side); autobyteus-18's peer runtime switch was already merged in merge 2/3.
5. `package.json` (root) changed on their side: check that `pnpm install --frozen-lockfile` and both typechecks (web, server) pass on the merged state.

## Safety rules for every run

`env -i` with an explicit allowlist (never `DATABASE_URL`, `ENABLE_*`, `*_API_KEY`); no database or data root under `~/.autobyteus`; an isolated desktop only with `--use-mock-keychain` and a scratch `HOME` (FU-661-12).

## What delivery needs back

1. A merge commit on `codex/autobyteus-661-private-network` of `origin/personal` (`fb362a7e57` or newer) with the three conflicts resolved as above and everything regenerated with its tool.
2. The reviews of the resolution through the normal route: code review (the component, the new probe case, the docs lines), then API/E2E's rerun on the merged head (the add-node form at the widths above in the real page with screenshots; the overlaps 1 to 3; both typechecks; `codegen:check`), then the code reviewer's test-code check.
3. The new head and the review IDs. Delivery then resumes as `DR-002`: it refreshes the base once more (small), syncs the docs and finalizes.

Delivery does not edit product or test code. If the resolution turns out to change UI-001 or 685's accepted behavior (not only merge them), ask the Solution Designer.
