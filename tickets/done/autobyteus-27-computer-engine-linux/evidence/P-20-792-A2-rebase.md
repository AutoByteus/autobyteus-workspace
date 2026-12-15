# P-20 · autobyteus-27 / Mac -800 · Mac -792 Part A2 rebase · 2026-12-13 UTC

Solution Designer, static receipt. [SR-019](../design-spec.md), [ARCH-REV-006](../design-review-report.md), [current execution gate](../handoff-execution-gate.md). No product execution, unit result, package build, parser result or VM asserted here. No conflict or changed basis for the approved design.

- Before: physical /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions, own UID 1000, worktree 2065:6946848 and .git 2065:6946849, non-shallow clone, only worktree. Clean feat/autobyteus-27-computer-engine-linux at 93885237a9f73903c4d157bf39d2ecdfb72a0612, HEAD~2 = 331725ecd9e386cb82401c234de3f1ec026bae31. W unchanged on personal 631ac539d6 plus ticket changes; no other checkout touched by the rebase.
- Fetched only origin main via https://github.com/AutoByteus/autobyteus-extensions.git with terminal prompting and credential helper off. Remote-tracking origin/main matched PTM exactly. Verified corrected A → shared fix → A2 docs ancestry. Before rebase saved backup/autobyteus-27-pre-792-A2 at old HEAD. Git reported successful 2/2 replay with no conflicts or manual changes. No change to either target branch, no push.
- After: 612257306ef6f8aa02c726c776b2fdb20ee26d0f. See checks below. E19 → new runs only through the inherited mapping in the common writer, at root after ssh and before hostResolver. Inline containerd still disables system and user. This leaves the mount comparison delimiter intact. No other runtime edit. No new import or policy, version, image, SHA pin, program, grant or readiness change.
- AC-A5 inherited at tests/computer-engine.test.mjs:222–239, scripted default Darwin build plus optional parser. Not a real Mac or Linux result, or the Linux coverage required by SR-019. No claim about Mac checks pending with Mac owner.

## Git actions (after verifying worktree, remote, HEAD and cleanliness)

```bash
GIT_TERMINAL_PROMPT=0 git -c credential.helper= fetch --no-tags --no-recurse-submodules origin refs/heads/main:refs/remotes/origin/main
git merge-base --is-ancestor c279b6aa56a791280c6424fb7d74684b047e7d0b origin/main
git merge-base --is-ancestor 331725ecd9e386cb82401c234de3f1ec026bae31 c279b6aa56a791280c6424fb7d74684b047e7d0b
git branch backup/autobyteus-27-pre-792-A2 HEAD
git -c rerere.enabled=false rebase --no-autostash --no-update-refs --onto c279b6aa56a791280c6424fb7d74684b047e7d0b 331725ecd9e386cb82401c234de3f1ec026bae31
```

## Post-rebase source checks (not executed product code)

```bash
set -e
python3 -B - <<'PY'
import subprocess
def git(*args):
    return subprocess.check_output(['git', *args])
a, a2, old, new = '331725ecd9e386cb82401c234de3f1ec026bae31', 'c279b6aa56a791280c6424fb7d74684b047e7d0b', '93885237a9f73903c4d157bf39d2ecdfb72a0612', '612257306ef6f8aa02c726c776b2fdb20ee26d0f'
assert git('rev-parse','HEAD').decode().strip()==new
assert git('status','--porcelain')==b''
def diff(x,y):
    return [l for l in git('diff','--no-color','--no-ext-diff','--unified=0',x,y).splitlines() if l.startswith((b'diff --git ',b'+',b'-'))]
assert diff(a,a2)==diff(old,new)
print('A2 file and +/- deltas identical on main and on Linux')
assert diff(a,old)==diff(a2,new)
print('Linux file and +/- deltas identical before and after rebase')
src='computer-engine/server/index.mjs'
text=git('show',new+':'+src).decode()
assert text.count('internal_netplanOptional')==1 and text.count('\nparam:\n')==1
assert text.count('vmYaml(')==3
def shared(rev):
    s=git('show',rev+':'+src).decode()
    start=s.index('\ncontainerd:',s.index('const vmYaml ='))
    return s[start:s.index('\n`',start)]
assert shared(a2)==shared(new)
assert '\nparam:\n  internal_netplanOptional: "true"\nhostResolver:' in shared(new)
print('Single literal Ubuntu setting, identical shared tail after mounts, 3 writer calls')
PY
```

```text
A2 file and +/- deltas identical on main and on Linux
Linux file and +/- deltas identical before and after rebase
Single literal Ubuntu setting, identical shared tail after mounts, 3 writer calls
```

## Git, file and line evidence

```bash
set -e
echo "E / /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions"; git status -sb; git rev-parse origin/main; git log -4 --format='%H %P %s'
git rev-parse backup/autobyteus-27-pre-792-A2
git merge-base --is-ancestor c279b6aa56a791280c6424fb7d74684b047e7d0b HEAD
test "$(git rev-parse HEAD~2)" = c279b6aa56a791280c6424fb7d74684b047e7d0b
git range-diff --no-color 331725ecd9e386cb82401c234de3f1ec026bae31..93885237a9f73903c4d157bf39d2ecdfb72a0612 c279b6aa56a791280c6424fb7d74684b047e7d0b..HEAD
git diff --stat c279b6aa56a791280c6424fb7d74684b047e7d0b..HEAD
git diff --check c279b6aa56a791280c6424fb7d74684b047e7d0b..HEAD
git diff --no-color 93885237a9f73903c4d157bf39d2ecdfb72a0612..HEAD
for r in c279b6aa56a791280c6424fb7d74684b047e7d0b 93885237a9f73903c4d157bf39d2ecdfb72a0612 HEAD; do echo "$r"; git show "$r:computer-engine/server/index.mjs" | awk 'NF{n++}END{print n, "nonempty lines"}'; done
rg -n 'vmYaml\(|^containerd:|\bparam:|internal_netplanOptional|mountsOf\(|^  loadDotSSHPubKeys|^hostResolver:|^  hosts:|^    host.docker.internal:|^  hostSocket:|^  user:|^  system:|legacyBIOS: true|^mounts:|^mountType:' computer-engine/server/index.mjs
rg -n 'containerd|AC-A5|TEST_LIMACTL|internal_netplanOptional|: false\\n  user:' tests README.md
sha256sum computer-engine/server/index.mjs tests/computer-engine.test.mjs computer-engine/extension.json
git status --porcelain
```

```text
E / /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions
## feat/autobyteus-27-computer-engine-linux
c279b6aa56a791280c6424fb7d74684b047e7d0b
612257306ef6f8aa02c726c776b2fdb20ee26d0f dd62a9139ff969c8246ea255dd88e2be39f2c1b5 fix(computer-engine): disclose Linux QEMU retention and preserve Mac install wording
dd62a9139ff969c8246ea255dd88e2be39f2c1b5 c279b6aa56a791280c6424fb7d74684b047e7d0b feat(computer-engine): add Linux x64 build and guarded KVM boots to v4 retained machines
c279b6aa56a791280c6424fb7d74684b047e7d0b 8b1482dc2be817ffb62d5efb911100964f44d036 docs(computer-engine): explain Ubuntu network boot setting and Lima validation (792 A2)
8b1482dc2be817ffb62d5efb911100964f44d036 331725ecd9e386cb82401c234de3f1ec026bae31 fix(computer-engine): use Lima’s optional NIC setting for Ubuntu 26.04
93885237a9f73903c4d157bf39d2ecdfb72a0612
1:  9b8450b ! 1:  dd62a91 feat(computer-engine): add Linux x64 build and guarded KVM boots to v4 retained machines
    @@ README.md: environment, read at each install: a folder (an `http(s)` URL or a lo
     +Install downloads about 1 GB on Mac or 0.90 GiB on Linux and uses about 4 GB of disk. The first computer of each
     +kind downloads its own image (about 1.2 GB, or 2.3 GB with AutoByteus). The machine's disk can grow to 100 GB.

    - The setup record (`engine.json`) identifies the installed programs and the machine's original image.
    - Install can clear the previous machine and set up a new one only if the record is missing or matches
    + For Ubuntu 26.04, the Mac VM description sets Lima's `param.internal_netplanOptional` to the string
    + `"true"`. This marks the network interface as optional during boot so startup does not wait for the
     @@ README.md: invalid JSON or an unrecognized format, Install, Update and Start refuse to proc
      same reason. The machine and its files stay intact. Restore a readable, valid record before retrying;
      do not delete it.
    @@ computer-engine/server/index.mjs: const sha256Of = (file) => new Promise((resolv
     -mountType: virtiofs
     +mountType: ${vm.mountType}
      mounts:${hostFolders.length ? `\n${mounts}` : ' []'}
    - containerd:
    -   system: false
    + containerd: { system: false, user: false }
    + ssh:
     @@ computer-engine/server/index.mjs: portForwards:
      /** The `mounts:` block of a lima.yaml as `vmYaml` writes it: the folders a machine shares. */
      const mountsOf = (yaml) => /^mounts:(.*?)^[a-zA-Z]\w*:/ms.exec(yaml)?.[1] ?? null
2:  9388523 = 2:  6122573 fix(computer-engine): disclose Linux QEMU retention and preserve Mac install wording
 README.md                        |  32 ++-
 computer-engine/extension.json   |   7 +-
 computer-engine/server/index.mjs | 374 ++++++++++++++++++------
 tests/computer-engine.test.mjs   | 598 +++++++++++++++++++++++++++++++++++----
 4 files changed, 859 insertions(+), 152 deletions(-)
diff --git a/README.md b/README.md
index 33f4dfa..109098b 100644
--- a/README.md
+++ b/README.md
@@ -79,6 +79,10 @@ downloads (`BUILDS[platform].pins`: URL and SHA-256).
 Install downloads about 1 GB on Mac or 0.90 GiB on Linux and uses about 4 GB of disk. The first computer of each
 kind downloads its own image (about 1.2 GB, or 2.3 GB with AutoByteus). The machine's disk can grow to 100 GB.

+For Ubuntu 26.04, the Mac VM description sets Lima's `param.internal_netplanOptional` to the string
+`"true"`. This marks the network interface as optional during boot so startup does not wait for the
+interface rename. It does not disable networking.
+
 The setup record (`engine.json`) identifies the installed programs and the machine's original image.
 Install can clear the previous machine and set up a new one only if the record is missing or matches
 the exact unreleased 770 format. That format has only one top-level field, `pins`. It contains exactly
@@ -114,6 +118,10 @@ platform's pinned file names, each still checked against its pin. `scripts/lib/e
 programs (the Computer Engine's with test pins and a scripted `limactl` and `docker`), the Your VPN
 server part and page against a stand-in for core's host network, packing, the catalog check and signing.

+The Computer Engine tests check the generated first-setup and in-place update YAML. To validate both
+files with the pinned Lima 2.3.1 parser, set `TEST_LIMACTL` to the absolute path of its verified
+`limactl` binary when running `npm test`. This extra check parses the files; it does not boot a VM.
+
 ## Releasing

 Nothing is released without the founder's word.
diff --git a/computer-engine/server/index.mjs b/computer-engine/server/index.mjs
index 3c75200..2f5e8ac 100644
--- a/computer-engine/server/index.mjs
+++ b/computer-engine/server/index.mjs
@@ -315,11 +315,11 @@ ${vm.legacyBIOS ? 'firmware:\n  legacyBIOS: true\n' : ''}images:
   digest: "sha256:${image.sha256}"
 mountType: ${vm.mountType}
 mounts:${hostFolders.length ? `\n${mounts}` : ' []'}
-containerd:
-  system: false
-  user: false
+containerd: { system: false, user: false }
 ssh:
   loadDotSSHPubKeys: false
+param:
+  internal_netplanOptional: "true"
 hostResolver:
   hosts:
     host.docker.internal: host.lima.internal
diff --git a/tests/computer-engine.test.mjs b/tests/computer-engine.test.mjs
index cb9bb3b..7518914 100644
--- a/tests/computer-engine.test.mjs
+++ b/tests/computer-engine.test.mjs
@@ -219,6 +219,25 @@ test('install: every pin downloaded and checked, the machine created and Docker
   assert.deepEqual(await engine().status(ctx), { ready: true, message: TEXT.stopped })
 })

+// TEST_LIMACTL=/absolute/path/to/limactl node --test --test-name-pattern=AC-A5 tests/computer-engine.test.mjs
+// Boot stays scripted. With the pinned Lima binary, also validate both descriptions as written to disk.
+test('792 AC-A5: Ubuntu networking is optional for first setup and in-place update boots', async (t) => {
+  const ctx = await installed()
+  const check = async (file) => {
+    const yaml = await fs.readFile(file, 'utf8')
+    assert.match(yaml, /^param:\n  internal_netplanOptional: "true"\nhostResolver:$/m)
+    if (process.env.TEST_LIMACTL) {
+      execFileSync(process.env.TEST_LIMACTL, ['validate', file], {
+        env: { PATH: process.env.PATH, HOME: root, LIMA_HOME: path.join(root, 'validate'), TMPDIR: root },
+      })
+      t.diagnostic(`limactl validate ${path.basename(file)} passed`)
+    }
+  }
+  await check(path.join(ctx.dir, 'vm.yaml'))
+  await engine({ ...PINS_A, engine: PINS_NEW.engine }).install(ctx)
+  await check(path.join(ctx.shortDir, 'c', 'lima.yaml'))
+})
+
 test('a download that does not match its pin: refused, nothing created, no partial file', async () => {
   const ctx = await newCase()
   const bad = { ...PINS_A, image: { ...PINS_A.image, sha256: '0'.repeat(64) } }
c279b6aa56a791280c6424fb7d74684b047e7d0b
586 nonempty lines
93885237a9f73903c4d157bf39d2ecdfb72a0612
776 nonempty lines
HEAD
776 nonempty lines
88:    vm: Object.freeze({ vmType: 'qemu', arch: 'x86_64', mountType: '9p', ninePCache: 'mmap', legacyBIOS: true }),
312:${vm.legacyBIOS ? 'firmware:\n  legacyBIOS: true\n' : ''}images:
316:mountType: ${vm.mountType}
317:mounts:${hostFolders.length ? `\n${mounts}` : ' []'}
318:containerd: { system: false, user: false }
320:  loadDotSSHPubKeys: false
321:param:
322:  internal_netplanOptional: "true"
323:hostResolver:
324:  hosts:
325:    host.docker.internal: host.lima.internal
328:  hostSocket: "{{.Dir}}/sock/docker.sock"
609:      await fs.writeFile(l.createYaml, vmYaml(ctx, vm, pins.image, []))
648:      await fs.writeFile(layout(ctx).instanceYaml, vmYaml(ctx, vm, stamp.image, []))
750:      const yaml = vmYaml(ctx, build.vm, stamp.image, hostFolders)
752:      if (state === 'Running' && mountsOf(await fs.readFile(layout(ctx).instanceYaml, 'utf8').catch(() => '')) !== mountsOf(yaml)) {
README.md:82:For Ubuntu 26.04, the Mac VM description sets Lima's `param.internal_netplanOptional` to the string
README.md:122:files with the pinned Lima 2.3.1 parser, set `TEST_LIMACTL` to the absolute path of its verified
tests/computer-engine.test.mjs:222:// TEST_LIMACTL=/absolute/path/to/limactl node --test --test-name-pattern=AC-A5 tests/computer-engine.test.mjs
tests/computer-engine.test.mjs:224:test('792 AC-A5: Ubuntu networking is optional for first setup and in-place update boots', async (t) => {
tests/computer-engine.test.mjs:228:    assert.match(yaml, /^param:\n  internal_netplanOptional: "true"\nhostResolver:$/m)
tests/computer-engine.test.mjs:229:    if (process.env.TEST_LIMACTL) {
tests/computer-engine.test.mjs:230:      execFileSync(process.env.TEST_LIMACTL, ['validate', file], {
tests/computer-engine.test.mjs:941:  assert.ok((await yamlOf(ctx)).includes(`mounts:\n${mounts}\ncontainerd:`))
0ebe39710e1e26993fc978fdf28a7b6a3360037ec54917d8422f2448dd3fcf53  computer-engine/server/index.mjs
bb203006eb7ada829e79821dbc8af470a8b898e79a4e37cea22b8c52580a9562  tests/computer-engine.test.mjs
d01ce093cbd00a6692030753a9035415f080200d405cb316472dd807467ff24e  computer-engine/extension.json
```

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
