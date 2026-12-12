# Base update: autobyteus-810 released first (SR-012)

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Source: `/project_task_manager`. autobyteus-810 (TypeScript for applications) is released:
  - AutoByteus `v1.5.16-beta.6`;
  - SDK `0.3.0` on npm;
  - `origin/personal` at `c76435dee5`.
- Classification: a design refinement within the approved direction. Only the integration order and the version numbers change, not behavior.

## What it means for this ticket

Recorded in `design-spec.md`, Implementation Guidance items 6 and 7, and in `solution-revision-record.md` SR-012.

1. **The next implementation round rebases onto `origin/personal` `c76435dee5` or newer before it builds.** That is the round that fixes the chat stop wording once the failure-origin review routes it.
   - `application-client.ts`: keep 810's `ApplicationClient<D>` and add this ticket's `agentCommunication` members and the agent-chat entry.
   - Add the agent-chat call to 810's `tests/typed-backend-calls.type-test.ts`.
2. **That round runs 810's Step 0 rerun plan** (810's API-09), because this ticket merges second. The list is in `tickets/done/autobyteus-810-applications-typescript/implementation-handoff.md`, under "Step 0", item 3.
   - API/E2E then reruns where the two tickets meet, including 810's typed examples and its starter against this SDK.
3. **Versions:**
   - SDK packages become `0.4.0`, the next minor above `0.3.0`.
   - The frontend SDK contract stays `7`, as designed; 810 left it at `6`.
   - New compatibility row: `0.4.0` → contract `7` → minimum AutoByteus = this ticket's release.
   - Publication only on the founder's word.

## For API/E2E now

- No change to your current round. Finish it on the present base.
- Carry this file in your round result and in the failure-origin route, so the next implementation round gets the base update.
- Please commit this file together with the updated `design-spec.md` and `solution-revision-record.md`.
