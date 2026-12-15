set -u
# API-06: unreadable-package-root.test.ts, once AS THE TIP HAS IT (the base) and once at HEAD, in the environment this script runs in
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0='*'
BASE=21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019
HEADSHA=$(git rev-parse HEAD)
F=tests/unit/agent-package-definitions/unreadable-package-root.test.ts
trap 'git checkout -q --detach '"$HEADSHA"'; echo "returned to $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
echo "=== environment: uid $(id -u), $(grep CapEff /proc/self/status), CAP_DAC_OVERRIDE in effective set: $(( (0x$(grep CapEff /proc/self/status | awk '{print $2}') >> 1) & 1 ))"
echo "=== what the kernel answers for a 0o000 folder in this environment (the fact the file's probe tests)"
node -e '
const fs=require("fs"),os=require("os"),path=require("path");
const d=fs.mkdtempSync(path.join(os.tmpdir(),"api-probe-"));const f=path.join(d,"locked");fs.mkdirSync(f);fs.writeFileSync(path.join(f,"x"),"x");fs.chmodSync(f,0o000);
try{const r=fs.readdirSync(f);console.log("readdirSync of a 0o000 folder SUCCEEDED:",JSON.stringify(r),"=> permissions are ignored here");}catch(e){console.log("readdirSync of a 0o000 folder failed:",e.code,e.errno,e.syscall,"=> permissions are enforced here");}
fs.chmodSync(f,0o755);fs.rmSync(d,{recursive:true});'
run() { pnpm -C autobyteus-server-ts exec vitest run $F --no-watch --reporter=verbose 2>&1; }
echo; echo "######## A: the file AS THE TIP HAS IT ($BASE)"
git checkout -q --detach $BASE; echo "HEAD now $(git rev-parse HEAD); file lines: $(wc -l < autobyteus-server-ts/$F); ignoresPermissions mentions: $(grep -c ignoresPermissions autobyteus-server-ts/$F)"
run > $TMPDIR/base.out; echo "vitest exit: $?"; grep -a -E "Test Files|Tests " $TMPDIR/base.out
echo; echo "######## B: the file AT HEAD $HEADSHA"
git checkout -q --detach $HEADSHA; echo "HEAD now $(git rev-parse HEAD); file lines: $(wc -l < autobyteus-server-ts/$F); ignoresPermissions mentions: $(grep -c ignoresPermissions autobyteus-server-ts/$F)"
run > $TMPDIR/head.out; echo "vitest exit: $?"; grep -a -E "Test Files|Tests " $TMPDIR/head.out
echo; echo "######## comparison by case"
for w in base head; do echo "--- $w"; grep -a -E "^\s*(✓|×|↓)" $TMPDIR/$w.out | sed -E 's/^\s+//; s#tests/unit/agent-package-definitions/##; s/ [0-9]+ms$//' | cut -c1-230; done
echo "--- failure message at the base (first assertion lines):"
grep -a -m4 -E "AssertionError|expected .* to (equal|be|deeply)|^\s+[-+] " $TMPDIR/base.out | cut -c1-230
echo "--- status per case: base failing $(grep -a -c -E '^\s*×' $TMPDIR/base.out), HEAD failing $(grep -a -c -E '^\s*×' $TMPDIR/head.out)"
