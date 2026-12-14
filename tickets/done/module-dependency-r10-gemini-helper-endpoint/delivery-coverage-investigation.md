# Delivery coverage investigation · autobyteus-98 Round 10 (autobyteus-105) · module-dependency-r10-gemini-helper-endpoint

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the base `1100d70291`). Written 2026-12-14 19:52 UTC, before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r10-gemini-helper-endpoint` |
| Ticket head | `fc8263430b22f94849922e264f3a2bfcb299c602`: API/E2E's Pass at `e029a671df` and `fc8263430b` (documents only) on the validated product commit `c99476756515eceb44732f53150971c1d4168a02` (the code review's commit), whose product tree equals the implementer's `735c89f767bc29a78e35093caf0799c92559c9ae` (`git diff --name-only 735c89f767 HEAD -- . ':!tickets'` and the same against `c99476756515` are both empty, checked on the ticket head) |
| Bootstrap base (merge-base) | `1100d70291c82896d3e051a2c9c9ba0439d86be2` |
| `origin/personal`, fetched at the start of this delivery (19:49 UTC) | `1100d70291c82896d3e051a2c9c9ba0439d86be2`: **unchanged** since bootstrap, and the same one API/E2E validated against |
| Integration | **None needed**: the ticket branch already contains the latest base, so there is no merge, no incoming set and no rerun by impact. The tracked tree is clean (the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` folders are build output, not mine and not staged) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head>`): 108 paths. 5 are product, all in `autobyteus-ts`: `src/llm/api/gemini-llm.ts` (drops the `LLMProvider` import; computes the relay address with `providerAddressThrough`), `src/utils/gemini-helper.ts` (drops the import of `../llm/llm-endpoint.js`; the transport option `endpoint?: LLMEndpoint` becomes `baseUrl?: string`), the new `tests/unit/llm/api/gemini-llm-helper-transport.test.ts` (4 cases that pin what `GeminiLLM` hands the helper), `tests/unit/llm/api/llm-endpoint-requests.test.ts` (+2 lines: a trailing-slash case) and `tests/unit/utils/gemini-helper.test.ts` (+105 lines: 12 direct cases). 103 are this ticket's folder.
- **Incoming:** none (`origin/personal` has not moved).
- **Both:** none.

## Reads that decide the groups

- No merge, so the integrated tree is exactly the tree API/E2E validated, plus API/E2E's documents.
- Guides: `RELEASE.md`, `TESTING.md`, `DESIGN.md`, `GLOSSARY.md` and `TEST-CATALOG.md` are read at the blobs on the base (`5c1795228add`, `298591eb8d7f`, `d142f0abb7b7`, `f011b1174725`, `511d94380e05`). Since the last round `TESTING.md` and `DESIGN.md` changed on the base (a build-only release run is needed only when a release path runs the changed build step or gate); that wording does not touch this ticket, which changes no build step and no gate.
- Release path: this ticket changes `autobyteus-ts`, not one of the four SDK packages. The SDK workflow's path filter (`autobyteus-application-*`, `scripts/application-sdk/**`, its own workflow file, `pnpm-lock.yaml`) matches none of the ticket's paths, so RELEASE.md's "Application SDK packages (npm) > Dry run" does **not** apply, no branch push is needed and the push to `personal` starts no SDK run. `autobyteus-ts` stays at 1.0.0 and no manifest, lockfile or workflow file is in the diff.
- The ticket adds one test file (a Vitest file under `autobyteus-ts/tests/unit`, picked up by the existing layer globs); no list that both sides extend is involved, but `pnpm check:test-catalog` is a cheap gate and runs.
- Known trap from the devkit rounds (`.tmp-tests/`) does not apply here; the module-cycle check still runs first, before any test.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates | Run on the ticket head now (it is the integrated state), and again on the final merge commit: strict `pnpm check:module-cycles` first (expect `autobyteus-ts/src` 11/30/3 to 11/29/2, 64/299/42 to 64/298/41 and 78/348/47 to 78/347/46; totals 92 / 227 / 261 to 91 / 226 / 260; `llm <-> utils` gone at all three depths; 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (the product diff against the base is the five paths: two source files, two changed tests, one new test). |
| 1, typechecks | **Not rerun.** TESTING.md asks for both for a TypeScript change; both passed on this exact product tree (API-09a server: 0 production errors, 848 test-file errors in 275 files; API-09b web: 0 and 85 in 35 files; both equal to their baselines) and nothing came in since. |
| 2 to 6 | Both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None: no incoming change. |

Everything API/E2E ran stands on `c99476756515`: API-03 (inventory and scope), API-04 and API-04b (module graph, equal to the designer's SD-01), API-05 (core build, the 12 Gemini files at 210 tests, the `ts-llm` and `ts-other` layers), API-06 (base parity, test names, emitted output), API-07 (twenty mutants), API-08 (the built `GeminiLLM` with the real helper and the real `@google/genai` over a real loopback socket, observation for observation equal to the base), API-09 (typechecks and the core `tsc` comparison), API-10 (`others`), API-11 (Secret Gate). The architecture review and code review passes stand.

Not run by anyone: the live-gated Gemini provider tests and any real Google AI Studio or relay call (they need `RUN_LIVE_PROVIDER_TESTS=1`, a Gemini key in the test vault, and a network; the sandbox has loopback only); Vertex Project without an endpoint on the wire (needs Google credentials; its constructor options were observed through the real SDK client and the unit tests); `web-probe` native-video-node (ffmpeg and a phone); any OS, CPU or Node version but Linux aarch64 and Node v22.23.5.

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the two generated `dist/` folders in the worktree (backend SDK and SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written, before the merge, and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
