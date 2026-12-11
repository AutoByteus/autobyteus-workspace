# DEC-003: which release carries the Windows start fix (autobyteus-790)

For the founder, through the PM. Facts are from git, `RELEASE.md`, the release script and workflows on
`origin/personal` `67836395f7` (2026-12-11). Nothing is requested or tagged.

## What is where

- Head (`origin/personal`) = **1.5.16-beta.4 + the fix + the SDK 0.2.0 version files** (15 commits; outside
  tickets only package versions, one docs line, the fix and its tests). So the 310 commits / 42 merges since
  v1.5.15 are already what beta users run since 1.5.16-beta.1 (2026-12-08); beta.4 since 2026-12-11 14:27.
- One new **data conversion** since 1.5.15: `sandboxes-to-computers` (in every 1.5.16 beta; no database
  schema change). Its notes say "do not go back to an older version after updating": one-way.
- The fixed file `server-process-shutdown.ts` is identical in v1.5.15 and in the base, so the fix applies
  to v1.5.15 unchanged.

## Can a release be Windows-only? **No.**

A `v*` tag starts all four workflows: Desktop (macOS ×2, Linux ×2, Windows), Android, iOS TestFlight, Server
Docker (`:latest` on stable, `:beta` on the newest tag). Desktop Release has no platform choice; its publish
job needs every build, and the updater files go up for all platforms together. Every stable desktop user,
Mac included, is offered the version.

## (A) Hotfix: v1.5.15 + the one-file fix

- **RELEASE.md does not provide it.** It has no hotfix or release-from-a-tag procedure: the release commit
  is pushed to `personal`, which is beta.4 already. A side branch from the tag works mechanically (the script
  releases any branch) but is a process deviation that needs the founder's yes.
- **Tag: `v1.5.16`.** No valid number lies between 1.5.15 and 1.5.16-beta.4 (Android needs `X.Y.Z`). The next
  real stable then becomes 1.5.17, betas restart at 1.5.17-beta.1.
- **The catch, beta testers:** 1.5.16 ranks above 1.5.16-beta.4, and beta installs take the newest release
  (`allowPrerelease`). Every beta tester, desktop and Docker `:beta`, would be moved **back to 1.5.15's
  features on data beta.4 has already converted** (sandboxes → computers), which the data-migration guideline
  calls unsupported. A desktop that updates also asks its Docker nodes for the same version. Not tested.
- Needs on top: hotfix branch and cherry-pick; a build-only run of that branch with a Windows start check (the
  ticket's diagnostic workflow, from a throwaway branch: I would say so before pushing); all checks before
  tagging (signing readiness, licensing, hygiene, Secret Gate, release smoke on 5 runtimes, extensions catalog,
  applications listing); curated notes (one fix).
- For stable Mac users: the smallest change (one file).

## (B) Stable from head

- The founder ships everything in 1.5.16-beta.4: computers (sandboxes renamed and converted, one-way), the
  VPN network provider, the Applications page always on, native compaction, any-file context files, JSON
  tool arguments, application run lifecycle, SDK 0.2.0, and more. Version `v1.5.16`.
- Gates still to do, as for 1.5.15 (autobyteus-756):
  - **Upgrade test from released 1.5.15 data** to the candidate (desktop and Docker node, made-up data, the
    computers conversion included). Not done yet; it is the gate the founder set for 1.5.15.
  - **`released-migration-order.json`**: already holds the computers step (recorded at beta.1; 78 entries);
    the script re-records it and fails if anything moved. No action expected.
  - **"No way back"**: the notes must say it and tell users to contact support instead of downgrading.
  - Checks before tagging as in (A), plus curated notes for everything since 1.5.15.
  - Rollout: iOS TestFlight, Android APK, Docker `:latest` and `:beta`, the updater for every stable desktop.
- Windows: the fix is proven on a build of `aa15f2f287`; head differs only by SDK version files and docs.

## Recommendation: (B), with the 1.5.15 gate

- **Fastest for Windows users:** the same route that shipped 1.5.15 the same day (release request → upgrade
  test → checks → tag; workflows about an hour). (A) is not faster: it adds a branch, a build-only run and a
  process the guide lacks.
- **Risk for stable Mac users:** (A) is smaller for them, but every alternative to (B) moves beta testers
  backwards across a one-way conversion. (B)'s risk is the new features and the one-way conversion. The
  upgrade test covers the conversion; beta users have run it since 2026-12-08.
- **After the tag:** start the published Windows installer once on a runner (5 minutes, the diagnostic
  workflow; I say so before pushing it) before telling the user.
- **Faster for this one user, if the founder wants it before the stable:** a beta `1.5.16-beta.5` from head
  needs no upgrade gate. The founder can send the user the installer link from that GitHub pre-release.
  Installed over 1.5.15, his data is kept (WIN-03), and with beta updates off he moves to the next stable.

## What the user who wrote the log does

He cannot update from inside the app: it does not start, and the update notice sits under the error screen.
He downloads the new installer from the website (or the link the founder sends), runs it over his 1.5.15 (same
D: folder), and starts the app. His data is kept. If it still fails, the founder asks him for
`C:\Users\<name>\.autobyteus\server-data\logs\` and `.autobyteus\logs\app.log`.
