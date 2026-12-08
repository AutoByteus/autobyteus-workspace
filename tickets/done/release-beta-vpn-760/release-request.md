# Release Request: next beta, then the "Your VPN" extension (autobyteus-760)

- Classification: `Release Requested`. The software is already merged; this request changes nothing in it.
- Task: autobyteus-760, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta-vpn-760`. Branch `codex/autobyteus-760-release-beta-vpn`, base `origin/personal` @ `91bbf0131f`, fetched 2026-12-08. Finalization target `origin/personal`.
- Extension repository: `AutoByteus/autobyteus-extensions`, `main` @ `ad34684` (the PM's check). `private-network-own-vpn/extension.json` is 1.0.0, contractVersion 2, networkKind routed, needsHostNetwork true. It has no tag and is not in `catalog.json`.

## The founder's words (2026-12-08)

- "how to make it available to be able to be used by Alex"
- "its not even published yet? then plan the tasks please"
- To the PM: "Let's do the tickets on 760 please". This covers all three public steps below; do not ask him again for them.

## Scope, in this order

1. **The next beta** from the latest `origin/personal`, per `RELEASE.md`. Unreleased since v1.5.15:
   - `3100da2628` (736, Your VPN);
   - `c1e41c79a4` (739, Computers);
   - `5a694e322c` (101, any file type as a context file).

   The notes carry the users' actions from `tickets/done/computers-739/release-notes.md` and `tickets/done/autobyteus-736-own-vpn/release-notes.md`:
   - new tool and skill names instead of the sandbox ones;
   - Docker nodes need the new image;
   - no going back to an older version;
   - update the nodes together with the app.
2. **After the app beta is published and verified:** tag `private-network-own-vpn-v1.0.0` and check the published package.
3. **The catalog:** add the extension's entry and publish the signed catalog. Follow the extension repository's README for the order and the steps. An older AutoByteus shows "Needs a newer AutoByteus" for it.

## Not in this release

autobyteus-708 Round 2 (old attachment links): the founder calls it very low priority. Do not merge it.

## Constraints

- No keys or access codes in chat or logs.
- No change to the founder's running nodes or his three Docker nodes. Never quit, restart or update his running AutoByteus.
- Never touch Alex's computer, its WireGuard configuration or the home router.
- Test setups only for the checks (isolated instances, test data).

## Done when

- The beta is published and verified, and the founder's checkout is up to date.
- In a test setup:
  - the released beta lists "Your VPN" and installs it;
  - the Voice Input and Tailscale entries are unchanged;
  - what 1.5.15 shows for the new entry is checked.
- **Short steps for Alex**, for the founder:
  - which build to use on each of Alex's computers;
  - how to get it;
  - where to press.

  Every label is checked in the released app. The steps also say what is still untested: the official WireGuard app on macOS, Windows with all traffic through the VPN, and phones over a VPN. They say that a node in Docker cannot use it.
- Follow-ups are recorded in one list (`follow-ups.md` in this folder); the PM files them.

## Route

Handoff rule "Release Requested" → `/delivery_engineer`.

- Sent 2026-12-08 with `send_message_to` to `/delivery_engineer` (run `delivery_engineer_92b33494b4ba4d00838f4a46b758a40b`): delivered.
