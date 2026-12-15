# autobyteus-27 / Mac -800 · SR-020 evidence supplement · 2026-12-13 UTC

For the Mac -792 / 808 Solution Designer. **31/31 isolated SR-014 cases matched on exact main c279b6aa56a791280c6424fb7d74684b047e7d0b** (not the older base and not the Linux port). [Log](c279b6aa56.txt), exit 0. No gaps, skips or unexpected exceptions. All case lines identical to the corrected Part A capture after ignoring header and trailing spaces.

- Six incomplete / unknown shapes formerly destructive: **6/6 refused**, saved bytes, inert disk and kept markers intact. Includes three hashes without image and interrupted v4 with marker.
- Genuine four-hash-only 770 and absent file: **2/2 expected clears** of synthetic machine before attempted local transfer. No attempted boot. No other clear.
- Other refusals: **7/7**, both markers and bytes preserved. Includes real EACCES on synthetic data and a **mock** read throwing EIO, not a storage incident. For all 13 refusals status, start and Install agree, no cleanup/download. No-transfer retry after restoring a coherent disposable record.
- Changed-only program selection: **16/16** with no cached program archives. Both zero-change sets had no transfer. Other cases deliberately reach synthetic EISDIR before program placement; no real upgrade claimed.

The unchanged [probe](record-probe.mjs) uses a darwin-arm64 package context, Linux x64 Node v22.23.2, no network/child programs, private inert files only. Read the self-contained original main blob directly from Git into owned HDD scratch; did not rebase or change the checkout a second time. Module SHA-256 2f70509f8931a1f2c2b7632f52a1da3e6cc90729df7d412d4571b7b498b5cffc matched before and after. Both private trees verified absent, 963,764,224 pre-existing bytes before/after. One lightweight 0.125 s invocation 06:39:23 UTC inside the previously reserved SD interval. No overlap with another scratch tree at invocation. Capture SHA-256 e2c061c2f15b081375d9981c67d6f38e4cb308325b5d1934c2e614f0fe513a48 (trailing blank normalized).

Linux branch already rebased to 612257306ef6f8aa02c726c776b2fdb20ee26d0f, one common setting at :321–322 also covers x64. ARCH-REV-006 passed SR-019, not source or acceptance. Linux checks, independent source review, then real KVM under DEC-020. Owner-reported Mac API-REV-003 vz arm64 timings and skipped unit are not Linux results or a diagnosis of Mac SKL-11. No release authority.

Reproduction from /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A; evidence only:
```bash
set -euo pipefail
umask 077
A=/home/ryan-ai/hdd_drive/ab27
E=/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions
ref=c279b6aa56a791280c6424fb7d74684b047e7d0b
sha=2f70509f8931a1f2c2b7632f52a1da3e6cc90729df7d412d4571b7b498b5cffc
probe=$PWD/record-probe.mjs
test "$(realpath -e "$A")" = "$A" && test -O "$A" && test "$(stat -c '%d:%i' "$A")" = 2065:27131905 && test "$(id -u)" = 1000 || exit 3
test "$(git -C "$E" rev-parse "$ref^{commit}")" = "$ref"
test "$(sha256sum "$probe"|cut -d' ' -f1)" = 239737eb38572729d4a7f08284286a7c14e0599b998ff9f87b828f5c5d281403
test "$(ls -A "$A")" = downloads || exit 4
date -u; du -sB1 "$A"
T=$(mktemp -d "$A/sda2-XXXXXX")
id=$(stat -c '%d:%i' "$T")
echo "$T $id"
mkdir -p "$T/computer-engine/server"
p="$T/computer-engine/server/index.mjs"
git -C "$E" show "$ref:computer-engine/server/index.mjs" > "$p"
test "$(sha256sum "$p"|cut -d' ' -f1)" = "$sha"
env -i PATH=/usr/bin:/bin HOME="$T" TMPDIR="$T" /home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node --permission --allow-fs-read="$A" --allow-fs-read="$probe" --allow-fs-write="$A" "$probe" "$T" "$sha" | tee "$T/receipt"
test "$(sha256sum "$p"|cut -d' ' -f1)" = "$sha"
grep -q '^cases=31 gaps=0' "$T/receipt"
grep -q '^scratch removed: true' "$T/receipt"
dir=$(awk 'NR==1 {print $NF}' "$T/receipt")
[[ "$dir" =~ ^/home/ryan-ai/hdd_drive/ab27/p-[a-zA-Z0-9_-]+$ ]] && test ! -e "$dir" && test ! -L "$dir" || exit 5
echo 'probe-owned tree verified absent'
diff -u <(sed '1d;s/ *$//' 331725ecd9.txt) <(sed '1d;s/ *$//' "$T/receipt")
echo 'identical after header and trailing-space normalization'
test -O "$T" && test ! -L "$T" && test "$(stat -c '%d:%i' "$T")" = "$id" && test "$(realpath -e "$T")" = "$T" && test -z "$(find "$T" -xdev ! -uid "$(id -u)" -print -quit)" || exit 6
rm -- "$p" "$T/receipt"
rmdir "$T/computer-engine/server" "$T/computer-engine" "$T"
test ! -e "$T"; echo "source tree verified absent"; du -sB1 "$A"; date -u
```

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

Ticket: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/part-a2-recheck.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/c279b6aa56.txt
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/P-792A/record-probe.mjs
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/requirements-doc.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/solution-revision-record.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-spec.md

Route: get_handoff_rules 2026-12-13 — no internal route for repeat landing evidence. Return to Mac -792 / 808 SD on Embedded Node. Existing implementation assignment unchanged.
