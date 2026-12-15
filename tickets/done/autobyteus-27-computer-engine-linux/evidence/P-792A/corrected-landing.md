# autobyteus-27 / Mac -800 · independent check of Mac -792 Part A · 2026-12-13

**Cleared for the two reported findings only. 31/31 cases matched; exit 0. No skips or unexpected exceptions.** Exact unmodified extensions origin/main and Linux feature branch HEAD: `331725ecd9e386cb82401c234de3f1ec026bae31`. This is not clearance to port, build, run acceptance or publish.

| SR-014 group | Result on corrected base | Log lines |
| --- | --- | --- |
| Six prior destructive cases | **6/6 refused**, bytes and both markers preserved. Empty pins, three hashes without image, three pins with engine replacing and no image, wrong fourth key, null image pin, extra pin. | 11–16 |
| Expected fresh setup | **2/2 cleared** the disposable machine before the first transfer attempt: ENOENT and the genuine 770 record with exactly four hashes including pins.image. No other case cleared. | 2–3 |
| Original refusals | **7/7 refused**, bytes and both markers preserved. Real EACCES as non-root, injected EIO on engine.json only, invalid JSON, null, null image, missing program with image, array pins. | 4–10 |
| Changed-only, program archives all missing | **16/16 correct**: eight subsets of differing hashes and eight subsets of replacing markers. No unchanged program or candidate image transferred. | 17–32 |

For all 13 refusals the public status, start and shared Install/Update hook agreed on the unreadable-record reason. Status was not ready. No cleanup or transfer occurred. The original ASCII record bytes and the contents of both inert files (diffdisk, kept-marker) matched. Restoring a coherent record allowed a no-transfer retry. The two fresh controls intentionally used an empty local source; their observation ends at first attempted transfer, not provisioning.

The selection check starts each time with only the original image in cache. It compares logged requests and actual resulting filenames. Image-only and no-op succeeded with zero requests. The other 14 cases intentionally stop on EISDIR at engine.json.tmp after local transfers and before replacement. The A2 result lines were identical to the first run. Comparing both captures, only the header, six former gaps and total changed.

## Provenance and cleanup

- Clean E branch feat/autobyteus-27-computer-engine-linux in /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions. Verified remote with git ls-remote, fetched origin/main without tags and checked the three-commit ancestry from d46741823d: b6c7c1d558 correction, 5b097d97b5 tests, 331725ecd9 docs. Rebased with git rebase --no-update-refs --no-autostash 331725ecd9e386cb82401c234de3f1ec026bae31. No conflict, Linux patch or package edit. Backup 4230519 retained. HEAD and origin/main matched, clean before and after the probe.
- Read the diff: computer-engine/server/index.mjs:223–238 now rebuilds only on absence or exactly one top-level field pins with exactly lima, image, engine, cli and four lowercase 64-hex hashes. Missing top-level image by itself is insufficient. Module SHA-256 matched both Git blob contents and working file before and after: 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91.
- Unchanged SR-014 probe from W ffca42a06c, SHA-256 239737eb38572729d4a7f08284286a7c14e0599b998ff9f87b828f5c5d281403. One run with only the expected source digest changed. Node v22.23.2, Linux x64 uid 1000, darwin-arm64 package context. Public hooks on synthetic data, fetch disabled, no external process or live credentials. No package suite, dependency install, user data, real VM, Docker, platform build or guest swap.
- Dedicated HDD /dev/sdb1 scratch /home/ryan-ai/hdd_drive/ab27/p-4iApYQ removed in finally; verified absent both in the log and by separate filesystem check. No real AC-012 fixture or second-disk acceptance claim.
- [Log](331725ecd9.txt) SHA-256 a57d03c6013a32ddf20757f3d80b24452ba097d1eacda571b4a9f9643f4cf88d. Only the logger's extra trailing space after gaps=0 was trimmed (original capture SHA-256 11bea17e5bd2fbfdf26640784e749fc106c2f68968b156f208579ae29390d30e).

Exact invocation from /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A:

```sh
env -i PATH=/usr/bin:/bin HOME=/home/ryan-ai/hdd_drive/ab27 TMPDIR=/home/ryan-ai/hdd_drive/ab27 /home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node --permission --allow-fs-read='*' --allow-fs-write=/home/ryan-ai/hdd_drive/ab27 record-probe.mjs /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91
```

## Handoff and limits

Linux ticket autobyteus-27-computer-engine-linux · SR-015 evidence only · Project project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda. /project_task_manager run project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805 requested one result on the corrected landing. Return to PTM for Mac reconciliation and explicit clearance. X64 approved SR-012, design SR-013 ARCH-REV-005 Pass (Medium / High), IR-002 open. UC-001/005/009 evidence does not establish real kept-volume retention or Linux VM behavior. All dependent work remains held. No parallel fix, merge, tag, publication, catalog change or release. Founder/Mac gates unchanged.

W: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux · design/autobyteus-27-computer-engine-linux · 705124b87a before receipt · target origin/personal 631ac539d6. E target origin/main above.
Ticket: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux

- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/corrected-landing.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/331725ecd9.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/record-probe.mjs
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/finding.md (superseded d46741823d reproduction)
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md

DEC-013 remains unchanged:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

Route: get_handoff_rules 2026-12-13 — no internal route for a requested investigation receipt. Return one result to the calling PTM. No downstream instruction.
