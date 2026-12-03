# API/E2E Execution Coverage Report — autobyteus-721

Latest result: **Round 1 (API-REV-001) on 362c25e0cb: Pass**, 96%. AC-008 is proven by delivery on `personal` after the merge (the design's alternate). RELEASE.md's commit `2280db8890` merges only after the founder's yes.

## Round 1 — CRR-001 on 362c25e0cb: Pass

- Plan: `api-e2e-coverage-investigation.md`. Reused: IMP-01 (84/84), IMP-03, IMP-05 (actionlint), IMP-06 (the digests).
- Environment: macOS, Node 22. The gate CLI: `env -i PATH HOME USER TMPDIR(resolved) LANG` plus the process-only HTTPS rewrite (`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf GIT_CONFIG_VALUE_0=git@github.com-ryan:`); the real HOME only for `gh`'s login (read-only GitHub). The test suite: env -i, a scratch HOME, `TMPDIR=$(cd "$TMPDIR" && pwd -P)/`. No tag, release, push, key or Docker.
- Evidence: `evidence/api-e2e/`.

| Case ID | Criteria | Result | Command / environment | Evidence → what to look for |
| --- | --- | --- | --- | --- |
| API-721-02 | AC-002 (REQ-001, REQ-003) | **Pass** | `node scripts/desktop-package/check-release-trust.mjs` in the ticket worktree at `362c25e0cb` | `ac-002-cli-head.log`: `exit 0`; `Desktop signing code to tag: 7ad305aeb0`; witness `tag: 'v1.5.15-beta.8'`, `runId: 47051619179`, `signingCode: '7ad305aeb0'` |
| API-721-01 | AC-001 (REQ-001) | **Pass** | a scratch worktree and branch `api721-scratch-ac001` from `362c25e0cb`; one comment line appended to `.github/workflows/release-desktop.yml` and committed (`4e67522b83`, never pushed); the same CLI; then `git worktree remove` and `git branch -D` | `ac-001-cli-mutated.log`: the only output is "Signing code at the commit to tag is not the latest reviewed version: .github/workflows/release-desktop.yml. Review the change and append it to reviewedSigningCode; no tag created…", `exit 1`, before any witness read; no tag, the tree clean |
| API-721-03 | AC-006 (REQ-005) | **Pass** | in the scratch worktree at `362c25e0cb`: `printf '\n' >> scripts/desktop-package/sign-release.mjs` (uncommitted); `node --test scripts/desktop-package/*.test.mjs`; `git checkout` the file | `ac-006-drift-mutation.log`: `not ok 32 - (f) repository drift…`, error naming `scripts/desktop-package/sign-release.mjs`; `# tests 84`, `# pass 83`, `# fail 1`; reverted (status clean) |
| API-721-04 | AC-003, AC-004, AC-010 (control) | **Pass** | the same suite on the unchanged head | `desktop-package-clean-head.log`: `# tests 84`, `# pass 84`, `# fail 0` (IMP-01 reused for the case list: (a)…(g), `'different signer code'`) |
| API-721-05 | AC-008 (REQ-007) | **Not Tested before the merge** (delivery proves it on `personal`) | `gh workflow run <file> --repo AutoByteus/autobyteus-workspace --ref <ref>` for both workflows, refs the ticket branch and `personal` | `ac-008-dispatch-before-merge.log`: ticket ref → `HTTP 422: No ref found` (the branch is not on GitHub; nothing is pushed); `personal` → `HTTP 422: Workflow does not have 'workflow_dispatch' trigger`. GitHub reads `workflow_dispatch` from the ref's file, so after the merge `gh workflow run <file> --ref personal` must start a run that passes (the design's alternate) |
| API-721-06 | AC-005, AC-007, AC-009, AC-010, QR-001, QR-002 | **Pass** | reads | AC-005: investigation notes, "What the releases were really checked with" and the probe's 14 releases ALL VERIFIED. AC-007/009: `2280db8890` (27; the reviewed-versions sentence; the hand-start and close-PRs bullet). AC-010: `desktop-release.sh` unchanged, the gate at L184/L234; `generate-desktop-signing-key.mjs` still imports `check()`. QR-001: the CLI's reads are `git show`/`git remote` and `gh api` (the runs printed no secret). QR-002: both workflows' diffs are triggers only; `permissions: contents: read`; no `secrets.` |
| API-721-07 | TESTING.md's signing-file rule (API/E2E's) | **Done** | a "Choosing the path" row, commit `8fdbab7fcc` (`docs(testing): …`, on its own) | the row names the five files, the command with the resolved `TMPDIR`, the review's five points and that the gate refuses until the entry is appended |

## Acceptance

| AC | Proof |
| --- | --- |
| AC-001 | API-721-01 |
| AC-002 | API-721-02 |
| AC-003, AC-004 | IMP-01 (reused), API-721-04 |
| AC-005, AC-007, AC-009 | API-721-06 (read) |
| AC-006 | API-721-03 |
| AC-008 | **Not Tested before the merge** (GitHub refuses a dispatch before the trigger is on the ref; the ticket branch is not pushed); delivery: `gh workflow run docker-launcher-windows.yml --ref personal` and `gh workflow run private-network-windows.yml --ref personal`, each a passing run |
| AC-010 | API-721-04, API-721-06 |

## Confidence

| Category | Score | Why |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | The gate's refusal and pass with the real CLI against real GitHub; drift through the full suite; AC-008 by design after the merge |
| Changed-boundary execution directness | 97% | The real CLI, real git commits, the real suite |
| Cross-boundary integration realism | 96% | Real GitHub reads (witness search, signatures) |
| Environment, configuration, identity, fixture fidelity | 95% | The real repository and remote state; the HTTPS rewrite as the design names it |
| Failure, edge-case, lifecycle and recovery | 96% | A changed workflow refused before any witness read; an uncommitted byte caught by the drift test |
| User surface | N/A | No UI |
| Durable regression coverage | 96% | Tests (a)…(g) with the drift test; the TESTING.md rule |
| **Overall** | **96%** | |

- Broader validation: **Not Required** beyond the real CLI runs: the changed boundary (the gate against GitHub and git) was exercised directly; AC-008 is delivery's after the merge.
- Base reds: FU-721-01 (implementation's; macOS `TMPDIR`), unchanged.
- Durable test changes by API/E2E: none. Project document: TESTING.md row (`8fdbab7fcc`).
- Cleanup: the scratch worktree `/tmp/721-api/scratch` and branch `api721-scratch-ac001` removed (`git worktree list`, `git branch --list 'api721*'`: none); no dispatch run was created (all four refused).
- **Result: Pass.** Next: `/code_reviewer` (Medium / High).
