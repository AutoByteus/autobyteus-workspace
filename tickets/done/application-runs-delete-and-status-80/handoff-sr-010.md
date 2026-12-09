# Handoff SR-010: Architecture Design Complete, revised after ARCH-REV-007 (autobyteus-80)

- From: Solution Designer, 2026-12-09.
- To: Architecture Reviewer (Large / High).
- Supersedes: `handoff-sr-009.md`.
- Answers: ARCH-REV-007 AR-017.
- Scope: graph rows and a test assertion only. No runtime path changes.

## Changes

- **Leaf statement corrected.** SR-009 said `application-orchestration/domain/**` is a leaf. That was false: my `^import` grep missed multi-line imports.
- **Option 1 taken.**
  - `run-history/**` may import only `application-orchestration/domain/application-execution-producer-projector.ts`.
  - Every other `run-history/**` → `application-orchestration/**` edge is forbidden.
  - The boundary test asserts that the projector imports only `@autobyteus/application-sdk-contracts`.
  - Where: `design-spec.md` Dependency Rules; `use-case-spines.md` §14.
- **Parser check.** A whole-file specifier regex, multi-line imports included, shows two things:
  - the projector imports only the contracts package;
  - after SR-009's moves, it is `run-history`'s only import from orchestration. Today there are three others: the ownership port and two `models.js` re-exports, which SR-009 moves.
- **Option 2 not taken.** Moving the projector would touch three readers and sits beside a frozen migration copy that must not change. It brings no runtime gain, and the file-level allow states the same boundary.
