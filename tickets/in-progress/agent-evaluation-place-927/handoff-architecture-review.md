# Handoff: Architecture Review, part 1 of autobyteus-927, round 6

- **Result:** `Architecture Design Complete`. Task size `Medium`, architectural risk `High` (keys go to a second server, processes are started and ended)
- **Package:** `agent-evaluation-place-927`, SR-054, 2026-12-30
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (risk is High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed.
  Base and finalization target: `origin/personal`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## What Changed Since You Passed SR-053

Part 1 is the two tools that start and remove a temporary second AutoByteus for testing agents. SR-053 still deleted a test's chats in the folders of Claude, Codex, Grok and Antigravity.
The user decided that this goes too: old test data does not influence the product, and the app deletes a runtime's chat nowhere else (E-58). His words: "Yeah, clean it up."

**So this revision only takes out.** The removal of an instance is now: end its process, delete its folder.

| Leaves the design and the code | Why nothing else needs it |
| --- | --- |
| `VendorChats` (`vendor-chat-removal.ts`) with the Codex client | only deleted chats |
| `RunRecords.chats` with the readers of run metadata and team trees | only fed it. `newestChange` stays for the 60-minute rule |
| `vendorFolders` in `instance.json` | only told the start sweep where chats lie. `pid` stays |
| `antigravityHome` in the answer of `ModelAccess` | only filled `vendorFolders`. The `agy` file stays |

Compare: `git diff 4556f7bcd2 HEAD -- tickets/in-progress/agent-evaluation-place-927/design-spec.md`

## Approval

AC-012 (the chats stay) and AC-013 (the limit of a force quit) are decided by the user, DEC-040 and DEC-039, 2026-12-30. For DEC-039 his "Yeah" answered a message with both questions; I read it as a yes to both and told him so.
No question for part 1 is open. AR-017 no longer applies: the text on Grok's list is gone.

## Where The Work Stands

SR-053 is built (`6a9c931d61`, `562f897c63`). If it is already in source review, this revision makes that review incomplete: the part under review for chats goes.

## Not Tried

The code without these parts. No test suite was run. Everything else of the design is unchanged.

## Expected Next

Round 6, on the parts that go. A pass goes on to implementation, then source review and API/E2E without API-22. Findings come back to the Solution Designer.
