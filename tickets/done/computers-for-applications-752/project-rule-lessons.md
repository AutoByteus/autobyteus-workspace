# Project-rule lessons from autobyteus-752 (proposed; the founder decides)

These come from the implementation engineer, 2026-12-08. `DESIGN.md`, `TESTING.md` and `RELEASE.md` are unchanged.
Each lesson below is applied only if the founder agrees.

| ID | Document | Lesson | Proposed rule |
| --- | --- | --- | --- |
| PRL-1 | DESIGN.md | `build-studio-server.ts` was exactly 500 effective lines, so it had to be split during implementation (`studio-application-services.ts`, `computer-inputs.ts`) | A design that adds code to a file near the 500-line limit says so in its Change Scope and plans the split |
| PRL-2 | TESTING.md | Architecture tests pin composition files by path and text. A move broke two of them, and the failure only showed near the end of a 45-minute unit run | After moving code out of a composition file, search `tests/architecture` for the file name and run `vitest run tests/architecture` at once |
| PRL-3 | TESTING.md | The contracts, frontend SDK and devkit packages list their test files by name in `node --test …` | A new test file in those packages is added to the package's test script |
| PRL-4 | TESTING.md | A noVNC fake fired close listeners in the wrong order, so the tests passed while the browser showed the wrong end reason | A fake of a library that registers its own handlers keeps the real order; wiring of that kind also gets a browser check with the real library |
| PRL-5 | TESTING.md | In a fresh worktree, `applications/*` get the `autobyteus-app` bin only from a `pnpm install` run after the devkit's `dist` exists | Fresh worktree: build the devkit, then run `pnpm install` again before building an application |
| PRL-6 | TESTING.md | `autobyteus-app dev --help` is not a help flag: it starts the engine from the installed AutoByteus.app, with a data folder inside the project | Use the package scripts (`--autobyteus ../../autobyteus-server-ts`); never call `autobyteus-app dev` bare |
| PRL-8 (done in SR-006 as design cases 5/10/22/45 in `docs/design-cases.md`, per the skill) | DESIGN.md (design case) | 752 derived a computer's application from the run lookup store; autobyteus-80's run delete, merged later, deletes those rows and left computers ownerless (IMP-13) | A design that derives ownership from another subsystem's store names every path that deletes from that store; a base refresh that adds one reopens the design |

There is no lesson for RELEASE.md. Delivery adds the SDK release row and asks DEC-006.
