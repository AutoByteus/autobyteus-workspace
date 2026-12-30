# Handoff: Architecture Review, part 1 of autobyteus-927, round 4

- **Result:** `Architecture Design Complete`. Task size `Medium`, architectural risk `High`
- **Package:** `agent-evaluation-place-927`, SR-051, 2026-12-30. Answers CR-004 (High, `Design Impact`), found by API-22
- **From:** Solution Designer. **Route:** `/architecture_reviewer` (risk is High)
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, not pushed.
  Base and finalization target: `origin/personal`
- **Ticket folder:** `tickets/in-progress/agent-evaluation-place-927/` in that worktree

## Where The Ticket Is

The user wants a page where he creates, evaluates and improves agents by talking to a builder. Part 1 is the two tools that start and remove a temporary
second AutoByteus for a test. You passed its design in round 3 (SR-049). It is built and passed source review. In API/E2E everything passed but one case:
after a test, a Grok agent's long output stayed in the user's home. The review's reading: the code does what the design says, the design is wrong. I agree.

**Only the rule for test chats is new.** Tools, start, keys, lifecycle and ownership of the rest are as you reviewed them.

## The New Rule

1. A runtime writes into the instance's folder wherever the vendor lets us name the place without touching the sign-in: Grok's whole home (`GROK_HOME`, with the
   sign-in file still the user's through `GROK_AUTH_PATH`), and Claude's saved command output (`CLAUDE_CODE_TMPDIR`). It goes with the folder.
2. The rest is deleted by complete chat ID, as before: Claude's chats, Codex through its own delete, Antigravity.
3. What carries no ID is never deleted, only named as a limit.

All deleting and rewriting in the user's Grok home leaves the code, `prompt_history.jsonl` included.

| Read in `design-spec.md` | What changed |
| --- | --- |
| Narratives, "The test chats" | the rule, per runtime with the reason, and the list of Grok settings that are linked |
| "The instance's environment" | new steps 5 and 6; the later steps only moved |
| Stored; Ownership Map; Dependencies; File Mapping | `grok/` and `claude-output/`; one new import (`linkSettings`); what leaves `vendor-chat-removal.ts` |
| Refusals; File Mapping | CR-001 (the refusal names its reason), CR-002 (one document) |
| Limits; Risks; Design Walk; Guidance 5 | CR-003, what stays; how to prove it |

## Where To Look Hardest

1. **The sign-in.** Two Grok homes share one sign-in file. I rely on Grok's lock lying beside that file, so that both renew it in turn.
2. **The list of linked Grok settings.** It is written by hand from Grok's guide. Left out on purpose: its memory, sign-ins of its MCP servers, trusted folders.
3. **Claude, Codex, Antigravity** keep a rule that depends on the vendor's places. The reason why each can't be private is in the table.

## Proven And Not Proven

- **Tried** (E-53, E-54; `probes/revision/long-and-background.mjs`, the user's Mac): a long output and a background command on Claude, Codex, Antigravity and Grok, then a search of the vendors' folders,
  caches and temporary folders for the text. With the private folders all 21 checks passed. It also showed a second gap that nobody had seen: Claude's background output stayed in the computer's temporary folder.
- **How the trial differs from the product:** the folders were set for the whole node from outside. The product does not set them yet. Codex answered from a scripted model.
- **Not a proof:** the comparison run without private folders broke off at the stop.
- **Not tried:** the private Grok home on Linux, with an added account, with a real renewal of the sign-in, and when nobody is signed in; Grok 1.x. The full list of links was not tried either, only
  `config.toml`, `hooks`, `skills`, `plugins`, `installed-plugins`, `agents`, `rules` and `sandbox.toml`, those that exist here. No test suite was run.

## Open For The User

DEC-039 (a force quit of the desktop app, AC-013) and DEC-040 (what stays in Antigravity's list, AC-012) narrow the words of two approved criteria. I have asked him.
The design does not depend on the answers; the delivery waits for them.

## Expected Next

Round 4 of the independent review, on the changed rule. A pass goes on to implementation (CR-001 to CR-004), then source review and API-22 again. Findings come back to the Solution Designer.
