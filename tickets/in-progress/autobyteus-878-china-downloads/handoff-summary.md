# Handoff Summary: autobyteus-878

State: **waiting, not merged, not released** (2026-12-30).

## What this delivers

- Website: a download from a mainland China address comes from our download server when it holds that exact file,
  from GitHub otherwise.
- Windows app: in mainland China it takes its Linux system from the faster of the two; elsewhere GitHub only, with no
  contact with the download server. A broken download goes on where it stopped.
- Server: a script and timer copy the newest three stable releases from GitHub and check each file.

## Classification and route

- `task_size` Medium, `architectural_risk` High, reviewed route.
- Requirements SR-004, decisions to DEC-007; source review CRR-001 `Pass` 9.95; API/E2E API-REV-001 `Pass` 95.3%;
  test-code review CRR-002 `Not Applicable`.

## Where it stands

- Done: base merged and checked; evidence judged; documentation synced; the server's script, user, service and timer
  installed; first copy running; comparison of the server before and after that step identical.
- Waiting: the user chose not to wait for a DNS record; the address becomes `www.niuzhirui.tech` (DEC-008). The site
  file, `RELEASE.md` and the website's default go through review and validation again before the web server part.
- Still to do before the merge (DEC-006): web server part and certificate; renewal test (AC-015); first copy complete
  with GitHub's sizes and SHA-256 and one large file over HTTPS (AC-004); speed (AC-011); ten `HEAD` requests from the
  website's host; the comparison again (AC-012). A failed check stops the merge.

## Not proven, to say in the result

- Speed at a home connection in China (ASM-001).
- The mirror path inside the packaged app (the website's route is not live).
- macOS builds on GitHub (no runner was available; arm64 built locally, x64 not built).
- Sleep during the download on a real PC: accepted unverified (DEC-007), checked before the app's release (FU-878-03).

## After the merge

- Release the website before the app: until `/rest/download-mirror` is live the app uses GitHub only.
- Before the app's next release: the first start on a real Windows PC outside China, once asleep during the download,
  with a network record (FU-878-03).
- No release is part of this ticket; both need the user's word.

## For the Solution Designer

- `follow-ups.md` has two rows numbered FU-878-03. The one about `PortOwnerInspectorFaults.spec.ts` should become
  FU-878-05 before the follow-ups are sent.
