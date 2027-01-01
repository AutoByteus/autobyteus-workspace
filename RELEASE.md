# Release Guide

How a verified change in this repository is finalized, released and rolled out.
Read it before merging a ticket into the target branch, tagging, publishing or
deploying. A generic delivery process covers the order of the steps. This file
holds what is specific to this repository, and for this repository it wins
where the two differ.

Read the copy on `origin/personal`, for example in the ticket worktree after
integrating the latest base, not the one in the main checkout: that checkout
is often behind and may lack newer rules.

For what each release workflow builds, signs and validates, and for the
required secrets, see [Workflow Reference](#workflow-reference) at the end of
this file.

## Desktop signing readiness (before any stable or beta tag)

From the official checkout, run `node scripts/desktop-package/check-release-trust.mjs`
with an authenticated GitHub CLI login that can inspect the repository and
environment settings. The stable/prepare and beta helpers call this read-only
check automatically, **including with `--no-push`**, before changing the
release tree or creating a tag. A missing permission or incomplete response is
not evidence of a safe configuration.

- **The login needs admin on the official repository; push access is not
  enough.** With a push-only login the check stops with "Official repo admin
  inspection required". Check with
  `gh api repos/AutoByteus/autobyteus-workspace --jq .permissions` before the
  release. On the founder's Mac, `ryan-zheng-teki` has admin and `NormyWang`
  has push only. The founder decided on 2026-12-06 that releases use
  `ryan-zheng-teki` (`gh auth switch --user ryan-zheng-teki`) for the check,
  the release script and the branch and tag pushes, and that it stays active
  afterwards.

- Builds get **only** the repository Ed25519 public variable. The matching
  private secret must exist only in the desktop signing environment with
  one custom **tag** policy `v*.*.*`, no branches, reviewer or timer.
- A secret name cannot establish that its bytes match. Require a successful
  official tag-push Desktop Release run, its exact successful signing job and
  step on that attempt, reviewed signing code at the resolved tag commit,
  and both canonical signed release records under the current public key.
  Environment and key metadata must predate job start; a changed secret,
  re-created environment or ambiguous timestamp needs a new witness. The
  checker searches up to 60 successful tag workflow candidates. To select an
  older one use `DESKTOP_RELEASE_WITNESS_RUN_ID=<official-run-id>`; this
  does not relax verification. Reviewed workflow/signer hash pins are in the
  checker. Review contract changes before updating them. Signer-side equality
  checks remain mandatory: preflight cannot prevent later admin edits.
- **No current witness:** stop. The release owner can decide whether to finish
  an already authorized existing-tag release to establish the first witness.
  Do not create a bootstrap tag, sign locally with the production key, open
  branch access, rerun on a competing node, or generate another key.

**Initial setup is not a release step.** Only the designated, authorized
custodian, in an exclusive operator window, may run
`(ulimit -c 0; node scripts/desktop-package/generate-desktop-signing-key.mjs)`.
Use a trusted local owner-controlled home outside Git/cloud/shared storage, no
debugging or tracing. Empty settings or an empty home alone do **not** prove
first use. Before claiming or generating a key the generator checks official
release assets (including legacy releases) for managed Linux sidecars and
inspects Desktop Release attempts since the protected job was introduced.
The known failed initial tag with its skipped signer and unrelated assets is
eligible; a signed sidecar, an executed signer, or unavailable, changed or
incomplete evidence requires reconciliation with the custodian. Do not
bootstrap by deleting settings. This is not the positive pre-tag witness.
After rechecking scopes, the generator acquires a create-only repository claim, creates one 0600 backup under a 0700 directory, reads back
tag-only protection and the public anchor, and sets the environment secret
through stdin. Record only nonsecret fingerprint/IDs/times and successful
submission, **not** remote content verification. Promptly relay this footprint
and separately the **local backup path only**. Do not attach, print or copy
the private key into another file. Do not inspect the founder's password manager.

Retain the sole local backup until the founder explicitly confirms it was
saved. Then use the nonsecret receipt to remove the exact owned file:
`node scripts/desktop-package/generate-desktop-signing-key.mjs --remove-saved-backup FINGERPRINT DEV:INO PATH`.
Verify absence; unlink is not a guarantee about storage snapshots. Unknown
write result, unexpected state or surviving claim: stop and reconcile with
the owner; do not clear the claim, retry an upload blindly or overwrite the
backup. The default never replaces existing trust. Only a separately authorized
coordinated rotation can use `--replace EXPECTED_OLD_SPKI_SHA256`, after a
current witness and safe client-transition plan. A rotation is **not**
authorized merely because an installation or preflight failed.

## Finalization Target

- Remote `origin`, branch `personal`. The ticket branch is the one the
  bootstrap recorded for the ticket worktree, usually `codex/<ticket-key>-<short-name>`
  (some are `task/<ticket-name>-<date>`); commands below call it `<ticket-branch>`. A release request has no ticket branch
  to merge: create `finalize/<ticket-name>` from `origin/personal` and let the
  release script add the release commit there.
- Merge the ticket branch with `--no-ff`, then push. Before every push to
  `personal`, fetch and check that `origin/personal` has not moved since you
  last integrated it.
- Do not finalize from the main checkout
  (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`; `git worktree list` shows it first). It is usually
  on `personal`, often behind `origin`, and holds other people's uncommitted
  work. Instead, in the ticket worktree:

  ```bash
  git fetch origin personal
  scripts/check_secrets.sh origin/personal..<ticket-branch>   # Secret Gate, before the first push
  git checkout -b finalize/<ticket-name> origin/personal
  git merge --no-ff <ticket-branch>
  scripts/check_secrets.sh                                        # again on the merged state
  git push origin HEAD:personal
  ```

- **Check the merge before running anything after it.** On this machine's
  shared, host-mounted workspace, git can briefly list a tracked symlink as
  modified (with an empty `git diff`), and `git merge` then prints
  `fatal: stash failed` and merges nothing. So never chain checks after
  `git merge` in the same command. After the merge, confirm that
  `git rev-parse HEAD^2` prints the ticket branch's tip. If it doesn't, run
  `git update-index --refresh` and repeat the merge. Run the Secret Gate and
  every later check only on a merge confirmed this way.
- Never commit build output: `*/dist/`, `autobyteus-web/electron-dist/` and
  other packaged app files. CI builds every release from source. The one exception
  is the tracked `dist/` of the three contract packages, which their consumers import
  ([TESTING.md, Build outputs](TESTING.md)); `pnpm check:contract-dist` keeps it equal to
  their source.
- **Before the merge, delivery audits; it does not redo.** It opens the
  ticket's evidence (the API/E2E execution report and the files it names)
  and checks that each acceptance criterion is proven. It does not rerun the
  suites, clean clones or builds that implementation and API/E2E already ran.
  It reruns something only when:
  - the evidence has a gap (send it back to API/E2E, which closes it);
  - new base commits came in when the branch was brought current (the
    merge's rerun plan, as TESTING.md's "Rerun by impact" says for a base
    refresh: the cheap gates and the cases where the two changes meet,
    recorded in the delivery report);
  - the ticket or this guide asks delivery for it by name.
  The checks this guide lists before tagging are the release's own and always
  run.

## Secret Gate

This repository is public, so a pushed commit is already exposed. That
includes the ticket branch. Before the **first push** of a ticket branch, and
again on the merged state before pushing `personal`, scan the new commits for
API keys, tokens, passwords and private keys:

```bash
scripts/check_secrets.sh origin/personal..HEAD   # the default range; any range works
```

- **How it works:** gitleaks (`brew install gitleaks`) scans only the commits
  in the range, with `.gitleaks.toml`. That config is gitleaks' default rules,
  plus rules for `*_API_KEY` / `*_TOKEN` / `*_SECRET` assignments and
  passwords in URLs, plus allowlists for confirmed false positives. Output is
  redacted (commit, file, line, rule; never the value). Nothing is sent to any
  provider.
- **Exit codes:**
  - `0`: pass.
  - `1`: findings. **Finalization is blocked; push nothing.**
  - `2`: cannot run (gitleaks missing, or a range end that does not
    resolve). Treat it as blocked too.
- **On a finding:**
  - Remove the value from the unpushed commits (amend or rebase the ticket
    branch). A key that never left the machine needs no rotation.
  - A key that was ever pushed must also be revoked or rotated at its
    provider by the user. Removing it from git does not make it safe.
  - Report the commit, file and kind of key, never the value. Never test a
    key against its provider.
- **False positives:** confirm the value by shape and context, then add the
  narrowest entry to `.gitleaks.toml`, with the reason. Shape-based
  allowlists stay scoped to the `generic-api-key` rule.
- **Not covered:** images (screenshots are not OCR-scanned) and commits
  pushed without this guide. Keep keys out of screenshots, and write evidence
  with secret IDs, never values (`TESTING.md`).

## Release Decision

The user decides at verification. There are three options:

- **No release.** Finalize only. The change ships with the next release. This
  is the default when the user does not ask for one.
- **Beta** (`vX.Y.Z-beta.N`). The tag is published as a GitHub pre-release with
  generated notes. It is offered only to desktop installs with
  **Settings > Updates > Receive beta updates** on. When a ticket in the
  release needs an action from users, the beta's notes also carry it (see
  [Beta notes with a user action](#beta-notes-with-a-user-action)).
- **Stable** (`vX.Y.Z`). The tag becomes GitHub "Latest", with curated notes
  taken from the ticket's `release-notes.md`.

## Oldest Version That Updates Directly

**v1.5.14.** A later version carries none of the app-data migrations v1.5.14
shipped. Data written by an older version is not converted, and parts of it are
then missing from the app. Someone with older data opens AutoByteus once with
v1.5.21, which runs every migration, and then updates.

Every release's notes keep this line under `## What you need to do` while it is
true:

```markdown
- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
```

Raising this version is the user's decision. The ticket that raises it retires
the migrations below it as the data migration guideline's section 4 says
(`autobyteus-server-ts/docs/design/data_migration_guideline.md`, "Retiring a
migration").

## Checks Before Tagging

For both stable and beta, the release helper also checks [desktop signing
readiness](#desktop-signing-readiness-before-any-stable-or-beta-tag) before
it changes a version or creates a tag. This applies even with `--no-push`.

Run these checks on the merged `personal` state. The release workflows run
the first two too, but by then the tag is already pushed. They do not run the
release smoke check.

```bash
python3 scripts/check_licensing.py
python3 scripts/check_repository_artifact_hygiene.py
scripts/check_secrets.sh <previous-release-tag>..HEAD   # Secret Gate over everything the release adds
# First check Grok plan headroom as described below.
python3 scripts/release_smoke.py
# Also run the separate signed-in Grok check below.
```

The hygiene check rejects these tracked paths:

- paths longer than 200 characters;
- names Windows cannot check out: `< > : " | ? * \`, a trailing dot or space,
  or device names such as `CON` or `NUL`;
- raw `.xcresult` bundles and downloaded CI artifact zips;
- tracked code that imports a file git does not track. An ignore rule can
  keep a source file out of git while it stays on your disk, so the build
  passes in your worktree and fails in a clean checkout
  (`--only tracked-imports` runs this check alone).

A `:` in a file name breaks a Windows checkout, and ticket evidence is the usual
source (logs named after a script, such as `web-audit:localization-literals.log`).
Name evidence files with `-` instead of `:`.

### Release smoke check

`python3 scripts/release_smoke.py` starts agent runs with configured skills the
way users do, on all five runtimes: Claude, Codex, Grok, Antigravity and
AutoByteus. It covers a brand-new run, a brand-new team member with no memory
folder yet, a run in a workspace whose `.claude/.codex/.grok/skills` link to
the same skill, a restored run, and a different same-named skill. It also
installs Grok 1.x and 2.x in separate disposable homes and runs them against
a local model. Both versioned tool-call rows must pass.
The signed-in skills rows use the installed CLI. They do **not** replace the
separate Grok 2.x check below.

- **When:** before every beta and stable tag, on the merged state you will
  tag, after `pnpm install` and `pnpm -C autobyteus-server-ts prebuild`.
- **Prerequisites:** `claude`, `codex` and `grok` on `PATH` and signed in on
  this machine. Use their existing logins in a clean environment (DESIGN.md
  rule 14), without API keys. No separate login or change to installed tools.
- **Before either check**, look at `grok usage` (or its plan response via
  `_x.ai/account/usage`). Use subscription quota only. Require a complete plan
  answer with a reset time, no partial failure and at most 80% used. Otherwise
  stop: an exhausted plan can spill over into pay-as-you-go. Compare on-demand
  use again after the checks; it must not increase. Record the verdict, not
  account values, responses or session IDs.
- **Cost:** about five short turns per live runtime (Claude, Codex, Grok) in
  the script and one more signed-in Grok turn below. Antigravity and AutoByteus
  run scripted, with no provider calls.
  - **Codex:** it uses the same ChatGPT account quota as your other Codex work.
  - A quota refusal, such as "usage limit" or a 429, is handled like a runtime
    that cannot run: wait for the reset, or the user waives that runtime for
    this release and the waiver is recorded.
- **Models:** each live runtime checks its own model; a model the CLI does not
  offer fails only that runtime's cases, and the others still run. xAI changes
  the Grok CLI's model list, so Grok uses `grok-4.7` when offered and otherwise
  the first model the CLI offers. The summary's models line then says, for
  example, `grok-4.5 (pinned grok-4.7 not offered)`. Setting `GROK_E2E_MODEL`
  (or `CLAUDE_E2E_MODEL`, `CODEX_E2E_MODEL`) requires exactly that model.
- **Pass:** exit 0. Put the printed summary in the delivery report.
- **Failure, or a runtime that cannot run:** no tag. The summary names the
  runtime, the scenario and the reason, and the step logs stay in the temp
  folder it prints. Find the cause first (TESTING.md Rule 9). The only
  exception is the user explicitly waiving a named runtime at the release
  decision. Record the waiver and its reason in the delivery report. A waived
  runtime's rows still print `FAIL` and the script still exits 1: the report
  shows that only the waived rows failed and that every other row passed, and
  the release notes list the waiver as a known gap.

#### Separate signed-in Grok 2.x check

For **every beta and stable release**, after the script passes, run this once
from `autobyteus-server-ts` on the same merged code. Use an already signed-in
Grok 2.x, with a new temporary directory:

```bash
dir=$(mktemp -d)
env -i HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" PATH="$PATH" TMPDIR="$dir" \
  GROK_BUILD_COMMAND="$(command -v grok)" GROK_DISABLE_AUTOUPDATER=1 \
  RUN_GROK_E2E=1 RUN_GROK_RELEASE_TURN=1 \
  node_modules/.bin/vitest run tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts \
  -t 'checks one signed-in Grok 2.x instruction and turn total' --no-watch --maxWorkers=1 --retry=0
```

Require exit 0, exactly one selected test passed and one `GROK_RELEASE_TURN`
result for 2.x: instruction marker present, one successful
`list_available_agents`, turn completed and recorded tokens equal to Grok's
turn total, without inventing a model call count. Check usage again as above.
Record the version and these results alongside the script summary. A missing,
skipped or failing check blocks the tag. Stop and report it; do not retry
automatically.

### Extensions catalog check

Voice Input (and every later extension) is installed only from AutoByteus's
signed catalog, which lives in its own repository and is released separately
([AutoByteus Extensions](#autobyteus-extensions)). An app whose catalog does not
work leaves users unable to install it, and the app's first start deletes the
old desktop-only Voice Input install once, so a tag without a working catalog
takes dictation away. Before every beta and stable tag, check both:

- the built-in public key `EXTENSIONS_CATALOG_PUBLIC_KEY_PEM` in
  `autobyteus-server-ts/src/extensions/catalog/extension-catalog-source.ts` is
  not empty and equals the extensions repository's `catalog-public-key.pem`;
- the repository's fixed release `catalog` holds `extensions-catalog.json` and
  its `.sig`, and the catalog lists `voice-input`
  (`gh release view catalog --repo AutoByteus/autobyteus-extensions --json assets`).

A failing check is a blocker, not a waiver. The key and the first releases
exist, so a failing check means something changed: fix it before the tag.

### Applications listing check

The Applications page offers applications only from AutoByteus's signed
listing, which lives in its own repository and is released separately
([AutoByteus applications listing](#autobyteus-applications-listing)). An app
whose built-in key does not match the repository's key shows every listing as
unverified. Before every beta and stable tag, check:

- the built-in public key `APPLICATIONS_LISTING_PUBLIC_KEY_PEM` in
  `autobyteus-server-ts/src/application-packages/listing/application-listing-source.ts`
  is not empty and equals `listing-public-key.pem` of
  `AutoByteus/autobyteus-applications`
  (`curl -fsS https://raw.githubusercontent.com/AutoByteus/autobyteus-applications/main/listing-public-key.pem`);
- the repository's fixed release `listing` holds `applications-listing.json` and
  its `.sig` (`gh release view listing --repo AutoByteus/autobyteus-applications --json assets`);
- a built node verifies the released listing with the built-in key, no override.
  After `pnpm -C autobyteus-server-ts build`, from the repository root:

  ```bash
  env -u AUTOBYTEUS_APPLICATIONS_LISTING_URL -u AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY \
    node tickets/done/applications-catalog/probes/api-post-release-check.mjs
  ```

  It does what the node does, with the built code, and prints `status: verified`
  and the entry ids (`--expect-entries <n>` asserts the count). `unverified` or
  `unreachable` is a failure.

A failing check is a blocker, not a waiver.

### Build-only release run

A release has no build-only run before its tag (the user's decision). The
failure class it used to catch, a build or gate that passes on a prepared machine
and fails on a fresh runner, is proven before the merge instead, by API/E2E's
[Fresh-start build](TESTING.md#fresh-start-build) for every change that touches a
build input. The change and its reasons: [`tickets/done/beta-release-v1.5.12-beta.2/release-deployment-report.md`](tickets/done/beta-release-v1.5.12-beta.2/release-deployment-report.md).

Run the build-only release run on the ticket branch, before the merge, for a
change a Mac cannot reproduce and for the build-step and gate changes
[DESIGN.md](DESIGN.md) rule 12 names:

- a release workflow (`.github/workflows/release-*.yml`);
- Windows or Linux packaging;
- a runner image or OS (for example `macos-14` → `macos-15`);
- a build step or gate.

```bash
pnpm release:test --ref <ticket-branch>   # builds all five desktop targets; publishes nothing
gh run list --workflow release-desktop.yml --limit 1
gh run watch <run-id> --exit-status       # about 25 minutes
```

`pnpm release:test` runs only the Desktop Release. A change to
`.github/workflows/release-server-docker.yml` or `autobyteus-server-ts/docker/**`
needs the Server Docker Release's own build-only run:

```bash
gh workflow run release-server-docker.yml --ref <ticket-branch> -f build_only=true
gh run list --workflow release-server-docker.yml --limit 1
gh run watch <run-id> --exit-status
gh run view <run-id> --json jobs          # job and step timings
```

It builds both architectures as a release does and pushes them untagged, by
digest; checks the multi-arch index of those two digests without pushing a
tag; and runs each extracted server package on the minimum image before
describing and signing it. It publishes
nothing: no Docker Hub tag, no `:beta` or `:latest` move, no GitHub release
change. It has its own concurrency group, so it never waits for or blocks a
release run. It refuses `release_tag`; add `-f publish_zh=true` to build the
`zh` variant (no packages).

- Local builds are never signed. A local build (TESTING.md's Fresh-start
  build, or any test build) is unsigned (`CSC_IDENTITY_AUTO_DISCOVERY=false`);
  signing and notarization need the release runners' secrets and happen only
  there. Record them as not tested locally; do not try to sign locally.
- The accepted trade-off: a local Mac proves the macOS build from a fresh
  start, but not the Windows and Linux builds, which only the runners make.
  A change that breaks only those, without touching packaging, shows up in the
  real release as a partial release, fixed forward with the next version. The
  user accepted that risk for the time every release saves.
- If it fails, nothing is published. Fix the problem on the branch and run it
  again.
- A failure in the real release is triaged first ([Recovery](#recovery)): a
  platform failure is rerun, with no version used up; ours goes back to API/E2E.

## Cutting The Release

The script records the app-data migrations this release ships: before its
release commit it runs `pnpm -C autobyteus-server-ts migrations:record-released`,
which writes the registry's order to
`autobyteus-server-ts/src/app-data-migrations/released-migration-order.json`,
and it commits that file with the version bump, so the tag holds it. The
recorder fails, writing nothing, when a released migration moved; then stop
and fix the registry before tagging. The registry-order test reads the file:
no new migration may run ahead of a released one (the data migration
guideline's "Registry order and late predecessors",
`autobyteus-server-ts/docs/design/data_migration_guideline.md`). Nobody edits
the list by hand, with one exception: raising the
[oldest version that updates directly](#oldest-version-that-updates-directly)
removes the retired IDs from it.

The release script refuses to run unless the worktree is clean, including
untracked files, so delete the untracked `*/dist/` folders first. Run it on the
finalize branch with `--no-push`, then push the branch and the tag yourself:

```bash
# Beta: the next unused vX.Y.Z-beta.N after the highest stable tag
bash scripts/desktop-release.sh beta --branch finalize/<ticket-name> --no-push

# Stable: curated notes from the archived ticket
bash scripts/desktop-release.sh release X.Y.Z \
  --release-notes tickets/done/<ticket-name>/release-notes.md \
  --branch finalize/<ticket-name> --no-push

git fetch origin personal   # it must still be the merge you pushed
git push origin HEAD:personal
git push origin vX.Y.Z[-beta.N]
```

- The script bumps `autobyteus-web/package.json` to the tag version, commits
  `chore(release): …` and creates an annotated tag. For a stable release it
  also writes `.github/release-notes/release-notes.md`; the format is in
  `.github/release-notes/template.md`.
- `python3 scripts/release_versions.py next-beta` shows the beta version
  beforehand.
- Beta numbering:
  - By default the base is the next patch after the highest stable tag. After
    `X.Y.99` it moves to the next minor (`1.4.99` → `1.5.0-beta.1`).
  - `--base X.Y.Z` picks the base yourself.
  - `N` is the next unused beta number, up to 98.
- Version limits: the Android versionCode allows major ≤ 209, minor ≤ 999 and
  patch ≤ 99. Both commands refuse any other version before committing or
  tagging. `python3 scripts/release_versions.py android-version-code <version>`
  checks a version.
- Release notes are user-facing and functional. Leave internal IDs, review
  rounds and file paths out.

### Beta notes with a user action

1. A ticket whose change needs an action from users writes it under
   `## What you need to do` in its `release-notes.md`. Otherwise it leaves the
   section out.
2. Before tagging, list the release's tickets
   (`git log --merges --first-parent <previous-tag>..HEAD`, which leaves out
   the tickets' base-refresh merges) and collect their sections under one
   `## What you need to do` heading in `/tmp/actions.md`, after the
   [oldest version](#oldest-version-that-updates-directly) line. With no ticket
   section, that line is the whole file.
3. After all four workflows have succeeded and the assets are complete (see
   [Watching The Rollout](#watching-the-rollout)), put the section above the
   generated notes:

   ```bash
   gh release view vX.Y.Z-beta.N --json body --jq .body > /tmp/generated.md
   { cat /tmp/actions.md; echo; cat /tmp/generated.md; } > /tmp/notes.md
   gh release edit vX.Y.Z-beta.N --notes-file /tmp/notes.md
   ```

   Only the notes change; the tag and the assets do not.
4. The delivery report names the tickets whose sections were used.

## Watching The Rollout

Pushing a `v*` tag starts four workflows:

| Workflow | Publishes |
| --- | --- |
| Desktop Release | macOS ARM64 and x64 (`.dmg`, `.zip`, blockmaps), Linux x64 and ARM64 AppImages and their signed release records, the Windows `.exe`, the Windows app's WSL archive (`autobyteus-wsl-<version>-x64.json` and its `.tar.gz.001`, `.002`, … parts), and the `latest*.yml` updater metadata, on the GitHub release. The updater metadata goes up last, after the server packages (below) |
| Android APK Release | The signed APK and its `.sha256`, on the same GitHub release |
| iOS App Store Connect Release | A TestFlight upload |
| Server Docker Release | `autobyteus/autobyteus-server:X.Y.Z[-beta.N]`. A stable tag also moves `:latest`; the newest tag, stable or beta, moves `:beta`. Then, on the GitHub release, the signed server package per architecture (`x64`, `arm64`): `autobyteus-server-X.Y.Z[-beta.N]-linux-<arch>.tar.gz`, `.json` and `.json.sig`. Each architecture builds natively on its own runner (`ubuntu-latest`, `ubuntu-24.04-arm`) at the same time, with no layer cache; nothing is tagged until both have built |

The four runs start independently, with one order between them on the GitHub
release. A desktop is offered a version as soon as the release has its
`latest*.yml` files, and a desktop that updates asks its Docker nodes for the
same version 2 minutes after it starts, so the nodes need the server packages
by then (autobyteus-412). So Desktop Release's publish job:

1. uploads the binaries (this creates the GitHub release when the Android APK
   Release has not yet);
2. "Wait for the server packages": waits until the six server package files
   (`x64` and `arm64`, each `.tar.gz`, `.json` and `.json.sig`) are on the
   release, checking every 30 seconds for up to 60 minutes. A ref without
   `autobyteus-server-ts/docker/system-level.json` predates server packages and
   does not wait;
3. "Publish the desktop updater files": uploads the four `latest*.yml` files.

The Server Docker Release's package job waits up to 60 minutes for the GitHub
release to exist, then uploads its files. The desktop publish job therefore
usually finishes after the Server Docker Release, and nothing waits in a
circle. After the run, the asset times show the order (AC-005 of autobyteus-412):

```bash
gh release view vX.Y.Z[-beta.N] --json assets --jq '.assets[] | [.createdAt, .name] | @tsv' | sort
```

Every `latest*.yml` is newer than all six `autobyteus-server-*` files.

A stable release also reaches the [download mirror](#download-mirror) by itself,
some hours later; it doesn't hold up the release.

A release is done only when all four have succeeded. Watch the four runs
together, not one after another, and act on the first failure. Desktop builds
can fail within minutes while Docker is still running (watching them one after
another once let a partial release go unseen: [`tickets/done/test-and-tooling-hygiene-294/release-deployment-report.md`](tickets/done/test-and-tooling-hygiene-294/release-deployment-report.md)):

```bash
gh run list --limit 4   # the four run IDs of the tag
for id in <run-id-1> <run-id-2> <run-id-3> <run-id-4>; do
  gh run watch "$id" --exit-status > "/tmp/release-watch-$id.log" 2>&1 &
done
gh run list --limit 4   # repeat every few minutes until all four have finished
gh release view vX.Y.Z[-beta.N] --json isPrerelease,assets --jq '{pre: .isPrerelease, assets: [.assets[].name]}'
```

Compare the assets with the table above: a complete release has 27 files
plus the WSL archive's, which are its `.json` and one file per part (two parts
today, so 30). Until all
four runs have succeeded and the assets are complete, the release is in
progress: report it as "tagged, workflows running", never as released. The
workflows publish independently, so a desktop failure still leaves the Android
APK, the TestFlight build and the Docker image published. A failed or late
server package job now also leaves the desktop without its updater files:
the installers are on the release, but no desktop is offered the version.
Either is a partial release. Record it as one.

## Recovery

- **Never move or delete a published tag.** Other workflows have already
  published artifacts from it.

### Triage every pipeline failure first

Before acting on a failed job, or on a failed check before tagging, read its
log and decide whose failure it is. Record each failed job's classification,
the log line that shows it, the action and the result in the delivery report.

- **The platform's** (GitHub runners, Apple notarization or stapling, an app
  store, a package CDN, the network): the same commit would pass on a rerun.
  Examples: "The job was not acquired by Runner", `NSURLErrorDomain … The
  network connection was lost` followed by "staple … failed",
  `ERR_PNPM_FETCH_503`, and on the iOS workflow's simulator tests "The test
  runner hung before establishing connection" (v1.5.15-beta.12: the rerun
  passed). Rerun only the failed jobs (below).
- **Ours** (our code, configuration, scripts, dependencies or workflow files):
  the same commit would fail again, so do not keep rerunning it.
  1. Hand it to API/E2E with the run, the job and the failing log lines.
     API/E2E reproduces it locally ([Fresh-start build](TESTING.md#fresh-start-build)),
     or shows by a real attempt why no local machine can.
  2. The failure's class becomes a local check, a TESTING.md rule or a durable
     test, so a future change of the same kind fails before it is merged.
     A pipeline step is added only for what API/E2E showed no local machine
     can reproduce.
  3. The defect is fixed through the normal route (on a release request, as a
     new change through the Solution Designer).
- **Unclear:** one rerun of the failed job decides; a second identical failure
  is ours.

An escape is fixed at the earliest stage that can reproduce it, in that stage's
document, whoever owns it, not at the stage that noticed it: a check added where
a problem was noticed catches it late and slowly. Example: the per-tag build-only
run, removed on the user's decision ([`tickets/done/beta-release-v1.5.12-beta.2/release-deployment-report.md`](tickets/done/beta-release-v1.5.12-beta.2/release-deployment-report.md)).

### Acting on it

- **The tag's content is at fault** (a checkout-hostile path, a build break): a
  manual re-dispatch checks out the same tag and fails again. Fix the problem
  on `personal` and cut the next version (the next beta, or the next patch for
  a stable release). Leave the partial release in place and say so in the
  delivery report.
- **A transient failure** (runner, network, store): re-run only the failed jobs
  with `gh run rerun <run-id> --failed`, or republish an existing tag with
  `pnpm release:manual-dispatch vX.Y.Z --ref personal`. Do not dispatch manually
  right after a fresh tag push. The push has already started the workflows.
- **One Server Docker architecture failed** ("Build Server Image (linux/amd64)"
  or "(linux/arm64)"): nothing is tagged until both architectures succeed, so
  no tag, `:beta` move or package exists yet. Triage it (above), then
  `gh run rerun <server-run-id> --failed`. That reruns only the failed
  architecture's build job, then "Publish Server Image" and the package jobs;
  the other architecture's earlier image is used as it is. Do not use "Re-run
  all jobs": it rebuilds both architectures and re-pushes the version tag with
  new images.
- **The server packages are missing** (the desktop job "Publish GitHub Release"
  failed at "Wait for the server packages", whose error names the tag and the
  missing files; no `latest*.yml` is on the release). Triage the Server Docker
  Release's failure first (above). Then:
  1. Rerun its failed jobs: `gh run rerun <server-run-id> --failed`, or fix
     and cut the next version when the failure is ours. Wait until the six
     files are on the release (`gh release view vX.Y.Z[-beta.N] --json assets`).
  2. Rerun the desktop run's failed job: `gh run rerun <desktop-run-id>
     --failed`. It re-uploads the binaries, finds the packages at once and
     publishes the updater files. The build jobs are not rerun.

  The same steps recover the combined case. When the Android APK Release
  fails, the desktop publish job creates the release with its binaries, about
  30 minutes after the tag push; the server package job waits up to 60 minutes
  for it and then uploads. Only when no release exists within that wait does the
  package job fail ("did not appear within 60 minutes"); the desktop publish job
  then fails after its own 60-minute wait. Once the release exists, rerunning
  the Server Docker Release's failed jobs uploads the packages; then rerun the
  desktop publish job. Recover the Android release on its own, as above.

## Rollback

- Revert the merge on `personal` and cut a new release. Desktop updates never
  downgrade. Turning beta updates off waits for the next newer stable.
- `:beta` and `:latest` on Docker Hub only move forward. Docker users pin an
  earlier version tag to go back.
- A release with an app-data migration converts users' existing data, so it
  normally cannot be rolled back. Code moves forward with the data: do not add
  code to make older builds read converted data. The release notes say whether
  rolling back is possible. It is possible only when the older build is checked
  and happens to work with the converted data unchanged, for example when the
  migration only added data the older build ignores. Otherwise fix problems
  forward with a newer release instead of reverting. When a release cannot be
  rolled back, its release notes say so and tell users who need to go back to
  contact support instead of installing an older version. See
  `autobyteus-server-ts/docs/design/data_migration_guideline.md`, section 4,
  "Rolling back after a migration".
- Other changes need no rollback compatibility either. A release may rename or
  drop stored fields without keeping fields, dual writes or old-format writers
  for older builds.

## Deployment

The one thing this repository runs on a server of ours is the
[download mirror](#download-mirror). A server rollout is the published
Docker image and the signed server packages on the GitHub release. Users
upgrade with the public launcher (`autobyteus-docker upgrade --all --tag
latest|beta`, a new image), update a Docker node's server in place
(`autobyteus-docker update`, the release's server package; see
`autobyteus-server-ts/docker/README.md`), or use the desktop auto-updater.

The public launcher scripts (`scripts/public/docker/`) are not part of a release.
`autobyteus-docker install` downloads them from the `personal` branch
(`https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker`),
so finalizing a change to them on `personal` publishes it at once, with no tag. An
installed launcher is a local copy: users get the change by running the install command
again, which downloads every module over the installed copy.

## Download mirror

A copy of the release files on our server in mainland China, for people there, where
GitHub is slow. It is no part of a release run: the server fetches the files itself
and nothing is pushed to it. A merge does not update it; installing a changed file
from [`scripts/release/download-mirror/`](scripts/release/download-mirror/) does.
The server's address, login and keys are never written into this repository.

**What it offers.** `https://www.niuzhirui.tech/v<version>/<file name as on the
GitHub release>`, for the newest three complete stable releases: the Windows `.exe`,
both macOS `.dmg`, both Linux `.AppImage`, the Android `-release.apk`, and the
Windows app's Linux archive (`.json` and parts). Complete means not a draft or
prerelease, with `latest.yml` and all of these files uploaded. A file is offered
only when it is whole and has GitHub's SHA-256; when GitHub's digest changes, it is
withdrawn at the next run. `HEAD` and `GET` answer 200 with `Content-Length`, a
range answers 206, and 404 means "not here, use GitHub".

**Who uses it.** The website redirects a download from a mainland China address to
the mirror when the mirror holds that file (setting `DOWNLOAD_MIRROR_URL` of
autobyteus.com). The Windows app asks `GET https://autobyteus.com/rest/download-mirror`
before each part and after every break, before it picks a source, and uses the mirror
only when the answer names it, which it does for mainland China addresses only. One
yes covers the speed test and the download from the source that wins, so a network
record shows two connections to the mirror after one question. Outside mainland China,
or without a clear answer, nothing contacts the mirror. Without a mirror, both use
GitHub by themselves.

**How it works.** A timer starts `mirror_releases.py` every 15 minutes as the user
`autobyteus-downloads`. It writes only below `/var/lib/autobyteus-downloads`, which
nginx serves as static files. One release takes about 1.3 to 4.5 hours to copy.

### Install the mirror

As root on the server, in a copy of `scripts/release/download-mirror/`. Before
installing or removing it, note the listening ports and services and how every
other site on the server, an unknown name (both ports) and every other service
behind the same nginx answer; they must be the same afterwards, and only
`www.niuzhirui.tech` answers differently. Run the commands one at a time and stop at
the first that fails or prints `STOP`. Run `nginx -t` before every reload and never
restart nginx. The site file goes into `sites-enabled/`, never `conf.d/`: the first
file nginx loads answers unknown names, so this one must sort after it (`nginx -T`
shows the order).

The bare domain's site file on the server also names `www.niuzhirui.tech`, on both
ports, and nginx reads it first. The install takes that name out of its two
`server_name` lines and the removal puts it back; nothing else in that file changes.

```bash
getent hosts www.niuzhirui.tech             # it must lead to this server

adduser --system --group --no-create-home autobyteus-downloads
install -d -m 755 /opt/autobyteus-download-mirror /var/www/autobyteus-download-mirror
install -m 644 mirror_releases.py /opt/autobyteus-download-mirror/
install -m 644 autobyteus-download-mirror.service autobyteus-download-mirror.timer /etc/systemd/system/
systemctl daemon-reload

# For two files that name one host, nginx -t only warns and succeeds. No reload then.
reload_nginx() {
  if nginx -t 2>&1 | grep 'conflicting server name "www\.niuzhirui\.tech"'; then
    echo STOP; return 1
  fi
  nginx -t && systemctl reload nginx
}

# Take www out of the bare domain's file. Edit the file itself, not the link in
# sites-enabled/ (sed -i would turn the link into a copy). The kept copy stays out of
# sites-enabled/, where nginx would load it.
bare=$(grep -lE '^[[:space:]]*server_name.*[[:space:]]www\.niuzhirui\.tech([[:space:];])' \
  /etc/nginx/sites-enabled/* | grep -v '/www\.niuzhirui\.tech\.conf$')
bare=$(readlink -f "$bare")
cp -a "$bare" /root/niuzhirui.tech.site.before-mirror
sed -i -E '/^[[:space:]]*server_name[[:space:]]/s/[[:space:]]+www\.niuzhirui\.tech([[:space:];])/\1/' "$bare"
diff /root/niuzhirui.tech.site.before-mirror "$bare" || true   # two server_name lines, without www

# Port 80 first: the certificate check needs it.
site=/etc/nginx/sites-available/www.niuzhirui.tech.conf
sed '/^# HTTPS/,$d' www.niuzhirui.tech.conf > "$site"
ln -s "$site" /etc/nginx/sites-enabled/
reload_nginx

# The deploy hook is stored with this certificate, so a renewal reloads nginx by itself.
certbot certonly --webroot -w /var/www/autobyteus-download-mirror -d www.niuzhirui.tech \
  --deploy-hook 'nginx -t && systemctl reload nginx'

cp www.niuzhirui.tech.conf "$site"          # now with HTTPS
reload_nginx

# The first copy, by hand. It can take longer than the 12 hours a run may last, so the
# timer is enabled at once: it goes on with what has arrived. Follow the log until every
# file is published.
systemctl start --no-block autobyteus-download-mirror.service
systemctl enable --now autobyteus-download-mirror.timer
journalctl -fu autobyteus-download-mirror.service
```

Then prove the renewal, and that it reloads nginx. certbot reports what `nginx -t`
prints as the hook's "error output"; those lines must say the test is successful.

```bash
certbot renew --cert-name www.niuzhirui.tech --dry-run --run-deploy-hooks
journalctl -u nginx --since '-5 min' | grep Reload   # "Reloaded nginx.service"
```

### Check the mirror

After a stable release, from any computer (`gh` and `curl`):

```bash
tag=vX.Y.Z
gh release view "$tag" --json assets --jq '.assets[] | "\(.size) \(.name)"' |
  grep -E ' (AutoByteus_personal_.*(\.exe|\.dmg|\.AppImage|-release\.apk)|autobyteus-wsl-.*-x64\.(json|tar\.gz\.[0-9]{3}))$' |
  while read -r size name; do
    got=$(curl -sfI "https://www.niuzhirui.tech/$tag/$name" | tr -d '\r' |
      awk 'tolower($1) == "content-length:" { print $2 }')
    if [ "$got" = "$size" ]; then echo "ok      $name"; else echo "MISSING $name"; fi
  done
echo | openssl s_client -connect www.niuzhirui.tech:443 -servername www.niuzhirui.tech 2>/dev/null |
  openssl x509 -noout -enddate              # the certificate is current
```

On the server, whether a run failed and why:

```bash
systemctl status autobyteus-download-mirror.service autobyteus-download-mirror.timer
journalctl -u autobyteus-download-mirror.service --since '2 days ago' | grep -E 'failed|not readable|published|removed'
```

### When something is wrong

- **A file failed, or the release list was not readable.** The next run tries again
  and keeps what has arrived; `systemctl start --no-block
  autobyteus-download-mirror.service` tries at once. GitHub allows 60 anonymous
  list requests an hour for one address.
- **"not enough disk space".** A file starts only while 10 GB stay free beside twice
  its size. Free space on the server; nothing is removed to make room.
- **The mirror must stop offering files now.** `rm
  /etc/nginx/sites-enabled/www.niuzhirui.tech.conf`, then `nginx -t &&
  systemctl reload nginx`. The first site then answers the name, as it does any
  unknown name, with no certificate for it: the app uses GitHub, and so does the
  website within 5 minutes, as long as it remembers a yes. Deleting a file in
  `public/` is not enough: the next run fetches it again.
- **A changed script or unit.** Install it as above (`systemctl daemon-reload` for a
  unit). The next run uses it.

### Remove the mirror

```bash
systemctl disable --now autobyteus-download-mirror.timer
systemctl stop autobyteus-download-mirror.service
rm -f /etc/nginx/sites-enabled/www.niuzhirui.tech.conf /etc/nginx/sites-available/www.niuzhirui.tech.conf
# Put www back into the bare domain's file.
bare=$(grep -lE '^[[:space:]]*server_name.*[[:space:]]niuzhirui\.tech([[:space:];])' /etc/nginx/sites-enabled/*)
bare=$(readlink -f "$bare")
sed -i -E '/^[[:space:]]*server_name[[:space:]]/s/([[:space:]])niuzhirui\.tech([[:space:];])/\1niuzhirui.tech www.niuzhirui.tech\2/' "$bare"
diff /root/niuzhirui.tech.site.before-mirror "$bare" && rm /root/niuzhirui.tech.site.before-mirror   # prints nothing: as before
nginx -t && systemctl reload nginx
certbot delete --non-interactive --cert-name www.niuzhirui.tech
rm -rf /var/lib/autobyteus-downloads /opt/autobyteus-download-mirror /var/www/autobyteus-download-mirror
rm /etc/systemd/system/autobyteus-download-mirror.service /etc/systemd/system/autobyteus-download-mirror.timer
systemctl daemon-reload
deluser autobyteus-downloads
```

## Application SDK packages (npm)

The five packages `@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk`,
`-devkit` and `@autobyteus/create-app` are published to npm, public, under the license `LICENSING.md` names for them. This is separate from the `v*` app releases: its
own tag prefix (`application-sdk-v*`, which no `v*` workflow matches), its own workflow
(`.github/workflows/release-application-sdk.yml`) and its own credential. The devkit contains no
server code; it runs the engine of the developer's installed AutoByteus.

- **Versioning.** The five share one semantic version and are always published together. A change
  of a contract version (manifest, frontend SDK, backend definition, backend bundle) or a break of the
  devkit's engine entry or local install request (DESIGN.md rule 9, third exception) is a breaking change: a new major, or a
  new minor while the version is `0.x`. The compatibility table (SDK version → contract versions →
  minimum AutoByteus version) is in [docs/custom-application-development.md](docs/custom-application-development.md#versions-and-compatibility);
  every release adds its row.
- **Minimum AutoByteus version.** The earliest `v*` AutoByteus release (beta or stable) that contains the
  last change to the three SDK packages' `src` (contracts, frontend SDK, backend SDK). The devkit's
  own `src` is not compared: it writes the package format only through the contracts' types and
  versions, so a format change is a contracts change. A devkit change that would alter the generated
  package without a contracts change is not allowed: change the contract types first. The release
  step writes the value into the devkit (`MINIMUM_AUTOBYTEUS_VERSION`); the devkit refuses an older
  installation. Only the tag run checks it (before an AutoByteus release carries a branch's SDK changes
  there is no minimum). Between releases the committed value is the last one written.
- **When.** The release owner decides. The minimum must be an existing `v*` release, so SDK changes
  ship after an AutoByteus release that carries them (the next beta suffices).
- **Steps.** On a finalize branch from `origin/personal` (see [Finalization Target](#finalization-target)):
  1. `pnpm application-sdk:version X.Y.Z` sets the five versions, each template's ranges (`^X.Y.Z`) and the
     minimum. It refuses, writing nothing, when no AutoByteus release carries the SDK sources
     (release AutoByteus first).
  2. Add the row to the compatibility table (contract versions from
     `autobyteus-application-sdk-contracts`, minimum from the step above); commit.
  3. Merge as the Finalization Target says, then tag that merge commit
     `application-sdk-vX.Y.Z` and push the tag (`git push origin application-sdk-vX.Y.Z`).
  4. Watch the run: `gh run list --workflow release-application-sdk.yml --limit 1`, then
     `gh run watch <id> --exit-status`. `verify` must pass before `publish` starts.
  5. From the tagged commit, `pnpm application-sdk:verify-packed --registry` installs the published
     packages in empty folders (npm and pnpm), creates each template, runs its `typecheck` and `test`, packs,
     validates and releases it; `npm view
     @autobyteus/application-devkit version` shows the version. The registry can lag behind the
     `publish` job: right after a green run `npm view` may answer `E404` for all five, and one
     package can take several minutes longer than the rest (the first publish took up to six). Retry
     `npm view <package>@<version> --prefer-online` for ten minutes before treating a missing version
     as a failure. npm puts a placeholder version `0.0.0-stage` ("Temporary package placeholder for
     staged publishing") into each new package when it is created; leave it, `latest` is the
     published version. Compare the registry's `dist.integrity` with the sha512 of the tarballs the
     `verify` job uploaded (`gh run download <run-id> -n application-sdk-tarballs`): they are the same
     files.
- **Checks before publishing** (the workflow's `verify` job, on every run): build the five packages,
  their tests, `pnpm application-sdk:verify` (equal versions, template ranges; on a tag also the tag
  name and the minimum), `pnpm application-sdk:verify-packed` (packs the five; rejects a `workspace:`
  range, a server dependency or an unexpected file; installs the tarballs with npm and with pnpm (the
  repository's, 11 and the latest; the last two are installed with npm into the script's scratch folder,
  because corepack cannot start pnpm 12 and later) in empty folders outside the repository; uses the packed create package to create each
  template, checks its `.gitignore` and `pnpm-workspace.yaml`, installs it and runs its `typecheck` and
  `test`, checks that a type error fails `build`, then runs `build` (`pack`), `validate --target package`
  and `release`), and `npm publish --dry-run` on each tarball.
  `publish` then publishes exactly the tarballs `verify` made.
- **Dry run.** Publishing happens only for a tag push. Before merging a change to the five packages,
  `scripts/application-sdk/`, the workflow or the lockfile, push the ticket branch (after the
  [Secret Gate](#secret-gate)) and confirm its `verify` run passed:
  `gh run list --workflow release-application-sdk.yml --branch <ticket-branch>`, then
  `gh run watch <id> --exit-status`. A branch run never reaches the credential. After the merge,
  `gh workflow run release-application-sdk.yml --ref personal` runs `verify` on `personal`
  before a tag.
- **Provenance.** `publish` runs `npm publish <tarball> --access public --provenance` from GitHub
  Actions, so each version carries an attestation of the workflow run. A rerun skips versions that are
  already on npm.
- **Credential.** An npm granular access token with publish rights to `@autobyteus/*` only, stored by
  the owner as the secret `NPM_TOKEN` of the GitHub environment `npm-publish` (deployment tags
  `application-sdk-v*` only). It is read by one step of the `publish` job; it is never printed, committed
  or sent to anyone, and no agent holds it. After the first publish the owner may switch the five
  packages to npm trusted publishing and delete the token (the job already has `id-token: write`).
- **Owner setup (once).** Create the npm organization `autobyteus`; create the GitHub environment
  `npm-publish` with the deployment tag rule `application-sdk-v*`; store `NPM_TOKEN` in it. Nothing
  else needs the owner.
- **Recovery.** A failed `publish` job is rerun (it skips what is published). A bad version is deprecated
  (`npm deprecate @autobyteus/<package>@<version> "<reason>"`) and fixed by a new version. Never
  unpublish.
- The Secret Gate and the licensing checks apply as for any change.

## Workflow Reference

What the release workflows build, validate and need.

- Workflow files:
  - `.github/workflows/release-desktop.yml`
  - `.github/workflows/release-android.yml`
  - `.github/workflows/release-ios.yml`
  - `.github/workflows/release-server-docker.yml`
  - `.github/workflows/release-application-sdk.yml` (npm; tag `application-sdk-v*`, not `v*`: see [Application SDK packages (npm)](#application-sdk-packages-npm))
- Triggers:
  - push tag `v*` (for example: `v1.1.8`)
  - manual run via `workflow_dispatch`
- Artifacts:
  - macOS ARM64 DMG + blockmap
  - macOS Intel x64 DMG + blockmap
  - Linux x64 AppImage + `latest-linux.yml` metadata with embedded AppImage `blockMapSize`
  - Linux ARM64 AppImage + `latest-linux-arm64.yml` metadata with embedded AppImage `blockMapSize`
  - for each Linux AppImage, the matching `.AppImage.release.json` and `.AppImage.release.json.sig` beside it on its exact version tag. Missing or incorrect files block protected installation or updates; the YAML feed is not a substitute.
  - signed Android APK on the same GitHub Release
  - iOS simulator build/test workflow artifacts, plus signed `.ipa` upload to App Store Connect/TestFlight when iOS publish secrets are configured
  - Docker Hub server image for `linux/amd64,linux/arm64`
  - signed server packages for `linux-x64` and `linux-arm64` on the same GitHub Release (archive, description, signature), taken out of the pushed image
- Windows x64 needs the **wsl-x64** artifact alongside the installer. Both the
  build-only run and publication must pass the rejoined archive check (no Docker marker,
  no sudo, private display socket, Linux x64 Computer Engine available). Verify the
  logged sizes and release assets: `autobyteus-wsl-<version>-x64.json` and every
  listed `.tar.gz.001`, `.002`, … part, each at most 1,900,000,000 bytes. Check the
  listed byte counts and SHA-256 per part and on concatenation in listed order.
  Windows no longer carries `resources/server`.
- Desktop publish order (`release-desktop.yml`, job `publish-release`; autobyteus-412):
  - the binaries go up with `softprops/action-gh-release` (curated or generated notes); its `files` lists hold no `latest*.yml`
  - "Wait for the server packages" polls `gh release view --json assets` 120 times, 30 s apart, for the six `autobyteus-server-<version>-linux-<x64|arm64>{.tar.gz,.json,.json.sig}` files, and fails naming the tag and the missing files; it is skipped for a ref without `autobyteus-server-ts/docker/system-level.json`
  - "Publish the desktop updater files" then runs `gh release upload --clobber` for `release-artifacts/latest-mac.yml` (the merged one), `linux-x64/latest-linux.yml`, `linux-arm64/latest-linux-arm64.yml` and `windows-x64/latest.yml`
  - `scripts/tests/test_desktop_release_server_package_wait.py` runs both steps with a fake `gh` and `sleep`; the order itself shows only on a real tag (Watching The Rollout)
- Release notes:
  - Stable GitHub Releases use curated user-facing notes from `.github/release-notes/release-notes.md` when that file exists in the tagged revision.
  - The release helper prepares that file from the ticket `release-notes.md`.
  - Historical tags that predate the curated file fall back to GitHub generated notes during manual republish.
  - Pre-release tags (any tag containing `-`, such as `vX.Y.Z-beta.N`) always use GitHub generated notes in both the desktop and Android jobs. A user-action section is added afterwards by hand, as [Beta notes with a user action](#beta-notes-with-a-user-action) says.
- Release channels (stable and beta):
  - Any tag containing `-` is published as a GitHub **pre-release**, including a manual dispatch of such a tag. GitHub "Latest" therefore stays on the newest stable release.
  - Desktop installs are offered pre-releases only when **Settings > Updates > Receive beta updates** is on (off by default). Turning it off never downgrades; the install waits for the next newer stable.
  - See `autobyteus-web/docs/github-actions-tag-build.md` (Release Channels) and `autobyteus-web/docs/electron_packaging.md` (Update Channel).
- Version/tag sync is mandatory:
  - `autobyteus-web/package.json` version must match the release tag version (`vX.Y.Z`).
  - The release helper synchronizes that package version before tagging.
  - The desktop and Android release workflows enforce that check and fail on mismatch.
- Desktop Electron runtime baseline validation is mandatory:
  - `autobyteus-web/package.json` pins the reviewed Electron runtime exactly, and the root `pnpm-lock.yaml` is the canonical workspace lockfile.
  - Electron baseline changes must be validated with native-module rebuild evidence, focused Electron tests, and a desktop package smoke build because Chromium, Node.js, native-module ABI, packaging, and updater behavior change together.
- Repository artifact hygiene is mandatory:
  - `scripts/check_repository_artifact_hygiene.py` rejects tracked raw `.xcresult` bundles, generated ticket artifact drops, checkout-risk path lengths, and names Windows cannot check out (`< > : " | ? * \`, trailing dot or space, reserved device names), and tracked code importing a file that is not tracked (for example one an ignore rule hides).
  - `.github/workflows/release-desktop.yml` runs this guard in `prepare-release` before platform build jobs fan out, so checkout-hostile evidence cannot break the Windows release job again.
- Licensing consistency is mandatory: `python3 scripts/check_licensing.py` verifies the `LICENSE` texts, the `package.json` license fields and the `LICENSING.md` component list, and rejects stray permissive-license claims in AGPL components (see `LICENSING.md`); the desktop, server Docker, Android and iOS release workflows run it before building.
- Desktop macOS terminal runtime validation is mandatory:
  - `.github/workflows/release-desktop.yml` validates staged and final packaged `node-pty` helpers for both Darwin ARM64 and Intel x64, and validates Linux x64/ARM64 AppImage architecture, Prisma engines, updater metadata, and packaged server startup, and that each AppImage runs in a clean `ubuntu:24.04` image without `libz.so` (`scripts/desktop-package/verify-clean-image-runtime.mjs`).
  - `scripts/tests/test_desktop_release_clean_image_step.py` runs the workflow's clean-image steps for both Linux jobs with a fake `docker`: each job runs the check unconditionally after its layout check and before upload, on its own architecture's image without network, and fails on a runtime that needs `libz.so`, on a clean image that has `libz.so`, and on a missing AppImage; the container run itself shows only on the runners (a build-only run or a tag)
  - Matching-architecture runners also execute a real `node-pty` spawn probe so a non-executable packaged `spawn-helper` cannot silently ship.
- Desktop macOS signing policy validation is mandatory:
  - `.github/workflows/release-desktop.yml` runs `scripts/verify-macos-signing-policy.mjs` for both macOS ARM64 and Intel x64 before artifact upload.
  - The verifier requires Squirrel, ShipIt, frameworks, `.dylib` files, `.node` native modules, and bundled server native binaries to have no entitlement keys while the root app and Electron helper app executables retain role-specific entitlements.
  - If an installed macOS app already has a broken updater helper signature, users may need one manual fixed-DMG install before future auto-updates can apply from the corrected source app.
- Android APK release:
  - public Android publishing uses `.github/workflows/release-android.yml`
  - release tags and publish-enabled manual runs require signing secrets and build `AutoByteus_personal_android-X.Y.Z-release.apk`
  - manual workflow-dispatch build-only runs can upload a private `android-apk` workflow artifact without publishing a GitHub Release
  - debug APKs are allowed only as manual build-only workflow artifacts and must not be uploaded to GitHub Releases
- iOS App Store Connect/TestFlight release:
  - iOS automation uses `.github/workflows/release-ios.yml`
  - release tags and publish-enabled manual runs build/test first, then require complete iOS/App Store Connect secrets before signed archive/export/upload
  - manual workflow-dispatch build-only runs use `publish_app_store_connect=false` and upload private simulator build/test artifacts without requiring Apple distribution secrets
  - simulator build/test and App Store archive/upload jobs run on GitHub's `xcode-27` runner image and select Xcode through `IOS_XCODE_APP_PATH` (default `/Applications/Xcode_27.2.app`) with `autobyteus-ios/scripts/select-release-xcode.sh`, which fails the job unless the Xcode and its iPhoneOS SDK are major version 27 or newer (App Store Connect refuses apps built with an older SDK, ITMS-90725) and logs the selected Xcode plus iPhoneOS SDK before invoking `xcodebuild`
  - publish requests with missing iOS secrets fail fast with exact missing `IOS_*` / `APP_STORE_CONNECT_*` names before keychain/profile/archive/upload
  - the `build-ios` job checks the app icon set against the product logo (`pnpm --dir autobyteus-web ios-icon:check`: every slot present, exact size, no alpha, pixels within tolerance) before building, so a set that drifts from the logo stops the release; `AutoByteusMobile/Info.plist` declares `ITSAppUsesNonExemptEncryption = false`, so uploads need no manual export-compliance answer (`autobyteus-ios/README.md`, App icon and Export compliance)
  - the `build-ios` core-test step also runs `AutoByteusMobileAppHostedTests`, a hosted unit test of ATS's decision per address (`autobyteus-ios/README.md`, Private HTTP and ATS): the four private ranges must not be refused (`-1022`) and a public address, a nearby public range and a hostname must be. It runs only on the runner, so the contract check does not replace it. `autobyteus-ios/scripts/ios-release-contract-check.py` pins the four `NSExceptionDomains` ranges in `Info.plist` and the step's wiring
  - the `build-ios` job waits until the simulator has finished booting before its core tests (`autobyteus-ios/scripts/boot-ios-simulator.sh`). Its UI smoke runs a UI test a second time, once, only when XCTest never got the app started for it and nothing else failed; the run's warnings and the job summary name the test and why. Any other failure, and any failure of the second run, keeps the job red (`autobyteus-ios/README.md`)
  - prerelease tags split metadata for App Store compatibility: `v1.2.7-rc1` builds with `MARKETING_VERSION=1.2.7`, uses numeric GitHub run number for `CURRENT_PROJECT_VERSION`, and keeps `1.2.7-rc1` only in artifact names/summaries
  - `IOS_BUNDLE_ID` and `IOS_SHARE_EXTENSION_BUNDLE_ID` drive generated Xcode target bundle IDs, simulator build/test/smoke, profile verification, archive/export mapping, and summaries
  - the workflow uploads to App Store Connect/TestFlight only; final public App Store review, listing, privacy, and release approval remain external
- Server Docker tags:
  - stable release tags publish `autobyteus/autobyteus-server:X.Y.Z` and `autobyteus/autobyteus-server:latest`
  - prerelease tags such as `v1.2.7-beta.1` publish `autobyteus/autobyteus-server:1.2.7-beta.1` and never move `:latest`
  - `autobyteus/autobyteus-server:beta` (default variant only) moves forward only: after both architectures are built and the version image is pushed, it points at that image when the tag is the newest recognized release tag, stable or beta (`scripts/release_versions.py is-newest`); re-publishing an older tag leaves it unchanged
  - public launcher users follow the beta track with `autobyteus-docker upgrade --all --tag beta` and return with `--tag latest` only once a stable release at least as new as their beta exists (see `autobyteus-server-ts/docker/README.md`)
- Required GitHub repository secrets for Android APK publish:
  - `ANDROID_KEYSTORE_B64`
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`
- Required GitHub repository secrets for iOS App Store Connect/TestFlight publish:
  - `IOS_DISTRIBUTION_CERTIFICATE_P12_BASE64`
  - `IOS_DISTRIBUTION_CERTIFICATE_P12_PASSWORD`
  - `IOS_APPSTORE_PROVISIONING_PROFILE_BASE64`
  - `IOS_SHARE_EXTENSION_APPSTORE_PROVISIONING_PROFILE_BASE64`
  - `IOS_DEVELOPMENT_TEAM`
  - `APP_STORE_CONNECT_KEY_ID`
  - `APP_STORE_CONNECT_ISSUER_ID`
  - `APP_STORE_CONNECT_API_KEY_P8_BASE64`
- Required GitHub repository secrets for Docker Hub publish:
  - `DOCKERHUB_USERNAME`
  - `DOCKERHUB_TOKEN`
- Linux desktop signing: provision the Ed25519 public PEM in the repository
  variable `DESKTOP_RELEASE_PUBLIC_KEY` before a production Linux build. Keep
  its matching `DESKTOP_RELEASE_PRIVATE_KEY` **only** in the protected
  `desktop-release-signing` environment. Native build jobs embed the public
  anchor; the isolated signing job signs the final files and verifies the
  matching metadata before publication. Never use the server key, or publish
  build-only packages, signatures or keys. Missing or mismatched trust is a
  release blocker, not a reason to generate replacement production keys.
  See [protected Ubuntu installation and repair](autobyteus-web/docs/linux-managed-desktop.md).
- Required GitHub repository secret for server package publish:
  - `SERVER_PACKAGE_SIGNING_KEY`: the Ed25519 private key that signs server packages. Created once with `node scripts/server-package/generate-signing-key.mjs`, which sets the secret through `gh` and writes the matching public key to `autobyteus-server-ts/docker/server-package-signing-key.pem`. The package job checks each signature against that public key and fails when they do not match. A new key pair (`--replace`) makes every older image refuse newer packages.
- Server Docker system level:
  - Before the build, `node scripts/server-package/check-system-level.mjs` checks `autobyteus-server-ts/docker/system-level.json`. When the pinned base images or the Dockerfile runtime stage through the end-of-system-part marker change, raise the provided `level` (now 4) and set the hash the check prints.
  - Raise `serverPackage.needsLevel` (now 3, the package's `systemLevel`) only when the server requires the newer system part. Pin `serverPackage.checkedOn` to the first stable image of that level by digest. A minimum above 3 is blocked until Windows can replace the Linux installed at first setup.
  - Before signing, each native runner starts the extracted package on that image (1.5.16 for level 3). If this check fails, the image tags are already published, but no desktop is offered the version and the failed architecture has no package. The other architecture can still publish its package independently. If the package itself did not run, fix the cause and release the next version. If the image could not be downloaded, rerun the failed job (see Recovery).
- Optional GitHub repository variable:
  - `DOCKERHUB_IMAGE_NAME`
  - use this if the image repo should not be `autobyteus/autobyteus-server`
- Optional GitHub repository variables for iOS publish defaults:
  - `IOS_BUNDLE_ID`
  - `IOS_SHARE_EXTENSION_BUNDLE_ID`
  - `IOS_APP_SCHEME`
  - `IOS_ARTIFACT_PREFIX`
  - `IOS_XCODE_APP_PATH`
- No git submodules are required in this workspace.

### AutoByteus Extensions

The extensions and the catalog AutoByteus trusts are maintained in the
independent `AutoByteus/autobyteus-extensions` repository, with its own tags and
two release workflows (*Release an extension*, tag `<id>-v<version>`; *Release
the catalog*, the fixed release `catalog`) and *Check the signing key*, which
signs and verifies with the secret and publishes nothing. Its README holds the
order: package first, then the catalog. Desktop publication does not publish
them, and their versions are independent of the app's. Nothing in it is
released without the founder's word.

- The catalog is signed with the Ed25519 private key kept only as that
  repository's secret `EXTENSIONS_CATALOG_SIGNING_KEY`; the matching public key
  is `catalog-public-key.pem` there and is built into the app
  (`EXTENSIONS_CATALOG_PUBLIC_KEY_PEM`, see the
  [Extensions catalog check](#extensions-catalog-check)). The key pair is
  created on the founder's Mac by the setup script he approved, run on his
  word, possibly by an agent. The script writes the private key straight into a
  protected local file and into the repository secret
  `EXTENSIONS_CATALOG_SIGNING_KEY`, and never prints it. No agent opens, reads,
  copies or commits it. The private key exists only as that secret and in the
  founder's own backup; he deletes the local file once it is backed up.
- Changing the key (or its built-in copy) makes every installed app refuse the
  other catalog: treat it like the server package key and the desktop signing
  key, a coordinated change, never a fix for a failed run.
- Verify each extensions release from its public URLs, not only from the
  workflow's own success: the package's SHA-256 equals its `.sha256` and its
  packed files equal the tagged source; the catalog's `.sig` verifies with
  `catalog-public-key.pem` and with the latest app's built-in key; the new
  catalog's other entries equal the previous catalog's. GitHub's edge keeps
  serving the previous catalog for up to about two minutes after the upload
  (`tickets/done/autobyteus-801-computer-engine-publication/evidence/phase-a/public-url-propagation.txt`),
  so poll a bounded number of times and never judge from the first answer.
- The extension contract and the node's side are documented in
  `autobyteus-server-ts/docs/modules/extensions.md`.

### AutoByteus applications listing

The list of applications AutoByteus offers on the Applications page is
maintained in the independent `AutoByteus/autobyteus-applications` repository
(public), with its own workflows and versions: *Release the listing* (run by
hand; it checks every entry and its package, signs `applications-listing.json`
and replaces the two assets of the fixed release `listing`; a merge alone
releases nothing) and *Check the signing key*, which signs and verifies with the
secret and publishes nothing. Each application is released from its
publisher's own repository; the listing only points at the released package
file (its URL and SHA-256). Desktop publication does not publish the listing, and
the listing's releases are independent of the app's. Nothing in it is released
without the founder's word, and an entry (a pull request) is merged before the
release run, never by it.

- **Order for an entry:** the application's package file is released first
  (`tar -C dist/importable-package -czf <id>-<version>.tar.gz .`, public URL);
  the pull request adds its entry with the file's SHA-256, and its checks
  download the file and prove the checksum, the layout and the `requires`
  values; a maintainer merges it; *Release the listing* runs on the founder's word.
  An update is a new package file and an entry with a higher `version`. An entry
  that must go is removed by a pull request and a new release run.
- **The signing key:** an Ed25519 private key kept only as the repository
  secret `APPLICATIONS_LISTING_SIGNING_KEY`, and in the founder's own backup. Its
  public half is `listing-public-key.pem` there and is built into the app
  (`APPLICATIONS_LISTING_PUBLIC_KEY_PEM`; see the
  [Applications listing check](#applications-listing-check)). The pair was
  created on 2026-12-03 (autobyteus-46) with the setup script
  (`tickets/done/applications-catalog/founder-setup-applications-repository.sh`),
  which writes the private key straight into a protected local file and into the
  secret and never prints it. No agent opens, reads, copies or commits it. It is
  a key of its own, not the Extensions' key. Changing the key (or its built-in
  copy) makes every installed app refuse the other listing: a coordinated
  change, never a fix for a failed run.
- **The first release** was an empty list, `{ "applications": [] }`, run on the
  founder's word when the listing was delivered (autobyteus-46, DEC-014): "Release
  the listing", run 47138167442 on 2026-12-03, both jobs green; the post-release
  check printed `status: verified entries: 0`. A node whose repository has no
  `listing` release shows the list as "cannot be reached".
- **Rollback:** run *Release the listing* again from the earlier
  `applications-listing.json` (a revert pull request), or delete the release
  `listing` (nodes show "cannot be reached" and keep every installed
  application, its data and configuration; Install from a folder and from a
  file still work). The list never changes what is already installed: Update
  and Remove are the user's actions.
- The listing contract (frozen across versions, DESIGN.md rule 9, fourth
  exception) and the node's side are documented in
  `autobyteus-server-ts/docs/modules/application_listing.md`.

### AutoByteus Tailscale program

The program the Tailscale extension (id `private-network-tailscale`) runs (a Tailscale
`tsnet` build that joins the owner's tailnet in userspace) is maintained in the
independent `AutoByteus/autobyteus-tailscale` repository (named
`AutoByteus/autobyteus-network` until its first release under the new name;
never give a new repository the old name, or GitHub's redirect of the old
download links breaks), with its own workflows
(`ci.yml` on every push; `release.yml`, run by hand, builds the five platforms
from one commit and publishes only with `publish`) and its own versions. The
app does not ship it: the extension downloads the release its package pins.
Nothing in that repository is released without the founder's word.

- **Order, each step on the founder's word:** release the program
  (`v<version>`) → fill each platform's archive SHA-256 (`PROGRAM_SHA256`, from
  that release's `SHA256SUMS`) into the extension package, whose test then
  asserts a SHA-256 per platform (its placeholder-refusal test keeps its own
  placeholder fixture) → release the package
  (`private-network-tailscale-v<version>`) → its catalog entry and the catalog → the
  AutoByteus app that uses it. A package whose `PROGRAM_SHA256` still holds
  placeholders is never released, and until the catalog lists
  `private-network-tailscale` the Tailscale extension is not offered under
  Settings → Extensions → Network providers.
- **When a package changes its id and the app carries the migration for it**
  (autobyteus-737), the app is released before the catalog, and the catalog
  follows in the same session; the app's release notes tell users on an older
  app not to install the second entry.
- **Before the program release:** its CI is green on the release commit on all
  three operating systems; the binary is built with
  `-tags ts_omit_logtail,ts_omit_peerapiserver` (`go version -m` shows both)
  and refuses to start without them, so it uploads no logs and opens no port on
  the computer's interfaces; every archive holds `THIRD_PARTY_NOTICES.txt`.
- **No licence file.** The founder keeps the repository's rights reserved for
  now: add no `LICENSE`. `scripts/check_licensing.py` covers this repository
  only.

### AutoByteus VPN program

The program the AutoByteus VPN extension (id `private-network-autobyteus`) runs,
`autobyteus-vpn`, is a second command in the same
`AutoByteus/autobyteus-tailscale` repository, with its own versions and tags
(`vpn-v<version>`). `release.yml` builds either program (its `program` input); a
VPN release is not marked "Latest", which stays the Tailscale program's.
Nothing is released without the founder's word.

- **Finalize the program first.** Its `main` has a linear history: with `main`
  unmoved since the tested branch left it, push that branch to `main` as a
  fast-forward, so the released commit is the tested one, and wait for CI on all
  three operating systems.
- **Release:** `gh workflow run release.yml --repo AutoByteus/autobyteus-tailscale
  --ref main -f program=autobyteus-vpn -f version=<x.y.z> -f publish=true`.
  Then check that the release holds five archives and `SHA256SUMS`, that each
  archive holds `THIRD_PARTY_NOTICES.txt`, and that the repository's "Latest" is
  still a `v…` release.
- **Order, each step on the founder's word:** the program → its `SHA256SUMS`
  into `PROGRAM_SHA256` of `private-network-autobyteus/server/index.mjs` in the
  extensions repository (its test asserts all five) → the AutoByteus app that
  reads the package's extension contract version → the package
  (`private-network-autobyteus-v<version>`) → its catalog entry (`ownerRun`
  included) and the catalog. A package whose `PROGRAM_SHA256` still holds
  placeholders is never released. When the new app needs a newer extension than
  the catalog lists, release the package and the catalog right after the app:
  until then it asks the owner to update the extension and no update is offered.
- **The launcher's `vpn` command** is published by the merge into `personal`
  ([Deployment](#deployment)) and needs a node image that has the VPN, so tag in
  the same session as the merge. Until a stable release has the VPN, a server
  needs `vpn --tag beta`.

### AutoByteus file server

The program the Shared File System extension (`shared-file-system`) runs is maintained in the independent
`AutoByteus/autobyteus-file-server` repository (named `AutoByteus/autobyteus-nfs` until its first release under the new
name; never give a new repository the old name, or GitHub's redirect of the old download links breaks), with its own
workflow and versions (`RELEASE.md` there). `v0.2.1` and earlier are the previous NFS tool; their releases stay as they
are. The app does not ship the program: the extension downloads the release its package pins. Nothing in that
repository is released, and it is not renamed, without the founder's word.

- **Order, each step on the founder's word:** the AutoByteus app that reads extension contract version 5 → the file
  server (`v<version>`; the repository rename goes with its first release) → fill each platform's archive SHA-256 from
  its `SHA256SUMS` into the extension package (`PROGRAM_SHA256`) → release the package (`shared-file-system-v<version>`)
  → its catalog entry and the catalog. A package whose `PROGRAM_SHA256` still holds placeholders is never released, and
  until the catalog lists `shared-file-system` it is not offered under Settings → Extensions.
- **Before the first release:** what macOS asks, and when, must have been seen with the signed app and the extension on
  a Mac (two sentences of the extension's page depend on it).
