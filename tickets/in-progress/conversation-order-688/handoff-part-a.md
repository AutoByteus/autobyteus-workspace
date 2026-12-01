# Handoff — autobyteus-688 Part A: Architecture Design Complete (direct implementation)

- Package: autobyteus-688; SR-002.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688`, branch `codex/conversation-order-688`, base `origin/personal` `88ac6f7057`. Finalization target `personal`; **no release**.
- Classification: **Architecture Design Complete**, Part A only. `task_size` **Medium**, `architectural_risk` **Low** (design-spec.md, Part A). Route: direct implementation.

## Original request and goals

The founder asked why conversation order bugs keep coming back. He chose:
- **A:** an invariant test that plays the same synthetic history through every entry point and requires the same rows in the same order; 631's run-list clock item; a doc fix.
- **B:** a cleaner architecture, designed first.

This handoff is A only. B is a design awaiting his approval: **build nothing of Part B.**

## What to build (design-spec.md, Part A)

- **A-1:** the workspace integration test `test-support/conversation-order/`:
  - histories H-long, H-handover, H-toolheavy and H-mixed;
  - entry points E1 to E6;
  - the root script `test:conversation-order`;
  - a `TESTING.md` layer row (its own `docs(testing)` commit);
  - the phone case `MSP-688-1`;
  - one recorded run of the H-handover E4 case against `v1.5.15-beta.5`, which must fail.
- **A-2:** `occurredAt` becomes required in `conversationMutationEffects`, and the two callers pass the frame's `occurred_at`; plus its unit spec.
- **A-3:** one sentence in `autobyteus-web/docs/agent_execution_architecture.md`.

## Constraints

- **Synthesized data only.** Never the founder's runs, nodes or settings.
- **Test servers.** Start every test server under `env -i` with an allowlist. An inherited `DATABASE_URL` once pointed a build at his live database.
- **His app and data.** Never touch his running AutoByteus or `~/.autobyteus`.
- **No production hook** only for the test (DESIGN.md rule 11). If an entry point cannot be driven without one, return a Design Impact.
- **Fresh-start build.** The root `package.json` change triggers TESTING.md "Fresh-start build"; follow it.
- **Failures.** A case that fails for a reason other than the documented window difference is a product finding. Send it to the Solution Designer with its cause; do not skip it.
- **Phone case.** If no existing mobile-shell fixture can produce the H-handover shape, ask the Solution Designer for an evidence decision before building one.
- **Merging.** Do not merge into `personal`. The regression spec `f998bd9af0` and this work merge only after the PM says beta.6 is out (REQ-A4).

## Documents

- `requirements-doc.md`
- `investigation-notes.md`
- `design-spec.md`
- `solution-revision-record.md`
- `assessment.md`

All are in `tickets/in-progress/conversation-order-688/`.
