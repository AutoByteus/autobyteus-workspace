# P-19 · Linux VM description investigation · 2026-12-13 UTC

W 618d2a91d3, E 93885237a9, Node 22.23.2, verified cached Lima 2.3.1 x86_64. Model only: existing E source evaluated in memory to observe the two internal pure functions; no checkout runtime edits. Candidate is the generated Linux YAML with a single additional top-level parameter. No VM, networking, package installation, dependency build, host change or implementation test. No acceptance result.

Read only: `tar -xOzf "$F" ./share/lima/templates/_images/ubuntu-26.04.yaml` confirms digest 28e6cfe7…ab6d, kernel interface rename timing note and quoted `param.internal_netplanOptional`; inspecting the embedded limactl templates showed the conditional, NIC recovery and IPv4 wait. See L28 for upstream sources. Initial shell's Node lookup expanded to an empty command (exit 127 before Node or validation); rechecked same private scratch ID and used the listed absolute Node path. This was a tool path error, not EIO, timeout or product execution. A guessed E test file under computer-engine/tests was also a path miss; tracked file is tests/computer-engine.test.mjs. No change to the diagnostics or product.

## Receipt (shell setup then corrected command)

```text
Sun Dec 13 06:14:56 UTC 2026
963764224	/home/ryan-ai/hdd_drive/ab27
MemAvailable: 23364804608
SwapTotal: 8589930496
SwapFree: 8584859648
/home/ryan-ai/hdd_drive/ab27/sd19-8d4JYR 2065:27787265
env: '': No such file or directory
env: use -[v]S to pass options in shebang lines

empty prior: absent; candidate: quoted true; mountsOf identical
one prior: absent; candidate: quoted true; mountsOf identical
time="2026-12-13T07:15:01+01:00" level=info msg="`empty.yaml`: OK"
empty.yaml status=0
time="2026-12-13T07:15:01+01:00" level=info msg="`one.yaml`: OK"
one.yaml status=0
1001377792	/home/ryan-ai/hdd_drive/ab27
MemAvailable: 23193104384
SwapTotal: 8589930496
SwapFree: 8584859648
removed verified probe only
963764224	/home/ryan-ai/hdd_drive/ab27
Sun Dec 13 06:15:01 UTC 2026
```

## Reproduction (normalized absolute Node lookup, no retry required)

Run in E only as an isolated investigation under current limits, not as instructions to revive an old job. Input is a model of fresh and populated lists, not actual implementation output after recovery.

```bash
set -eu
umask 077
A=/home/ryan-ai/hdd_drive/ab27
test "$(realpath -e "$A")" = "$A" && test -O "$A" && test -O "$A/downloads" && test ! -L "$A/downloads" || exit 5
F="$A/downloads/lima-2.3.1-Linux-x86_64.tar.gz"
test -O "$F" && test ! -L "$F" && test "$(sha256sum "$F" | cut -d' ' -f1)" = 7689effbf7725295236084c620d8f6c53e3a5a8d262f14c92fd2e19459e51f13 || exit 6
date -u; du -s -B1 "$A"
awk '/^MemAvailable:|^SwapTotal:|^SwapFree:/{print $1,$2*1024}' /proc/meminfo
T=$(mktemp -d "$A/sd19-XXXXXX")
id=$(stat -c '%d:%i' "$T")
echo "$T" "$id"
mkdir "$T/bin" "$T/home" "$T/l" "$T/tmp" "$T/ro"
tar -xOzf "$F" ./bin/limactl > "$T/bin/limactl"
chmod 700 "$T/bin/limactl"
run() { env -i HOME="$T/home" LIMA_HOME="$T/l" TMPDIR="$T/tmp" XDG_CACHE_HOME="$T/home/cache" XDG_CONFIG_HOME="$T/home/config" USER=ryan-ai LOGNAME=ryan-ai PATH="/usr/bin:/bin:/usr/sbin:/sbin" "$@"; }
run "/home/ryan-ai/.nvm/versions/node/v22.23.2/bin/node" --input-type=module - "$T" "$A" <<'JS'
import fs from 'node:fs'
const [t,a]=process.argv.slice(2)
const src=fs.readFileSync('computer-engine/server/index.mjs','utf8')+'\nexport {vmYaml,mountsOf}'
const {vmYaml,mountsOf,BUILDS}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const b=BUILDS['linux-x64']
for (const [label,folders] of [['empty',[]],['one',[{path:t+'/ro',mountPoint:'/host/r'+t+'/ro',writable:false}]]]) {
  const prior=vmYaml({dir:a,shortDir:t+'/l'},b.vm,b.pins.image,folders)
  const model=prior.replace('disk: 100GiB\n','disk: 100GiB\nparam:\n  internal_netplanOptional: "true"\n')
  if (model===prior || prior.includes('netplanOptional') || mountsOf(model)!==mountsOf(prior)) throw Error('different mount payload or parameter')
  console.log(label, 'prior: absent; candidate: quoted true; mountsOf identical')
  fs.writeFileSync(t+'/'+label+'.yaml',model,{flag:'wx'})
}
JS
cd "$T"
for f in empty.yaml one.yaml; do run "$T/bin/limactl" validate "$f"; echo "$f status=$?"; done
du -s -B1 "$A"
awk '/^MemAvailable:|^SwapTotal:|^SwapFree:/{print $1,$2*1024}' /proc/meminfo
cd "$A"
test "$(stat -c '%d:%i' "$T")" = "$id" && test -O "$T" && test ! -L "$T" && test "$(realpath -e "$T")" = "$T" && test -z "$(find "$T" -xdev ! -uid "$(id -u)" -print -quit)" || exit 7
find "$T" -xdev -depth -delete
test ! -e "$T" && echo 'removed verified probe only'
du -s -B1 "$A"; date -u
```
