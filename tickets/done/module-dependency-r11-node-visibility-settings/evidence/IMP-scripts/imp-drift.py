import subprocess, re, datetime, os, sys
D = open('/tmp/98r11-D.txt').read().strip()
W = '/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings'
V = 'autobyteus-server-ts/src/private-network/node-visibility.ts'
SET = '  setBooleanSetting(key: string, enabled: boolean): void;\n'
GET = '  getBooleanSetting(key: string): boolean | null;\n'
P = [
 ('D1', 'setBooleanSetting returns Promise<void> in the narrow type (the service returns void)', [(SET, '  setBooleanSetting(key: string, enabled: boolean): Promise<void>;\n')], 'src/compositions/private-network-composition.ts(142', False),
 ('D2', 'getBooleanSetting returns boolean (the service returns boolean | null)', [(GET, '  getBooleanSetting(key: string): boolean;\n')], 'src/compositions/private-network-composition.ts(142', False),
 ('D3', 'a third method the service does not have is added to the narrow type', [(SET, SET + '  flushSetting(key: string): void;\n')], 'src/compositions/private-network-composition.ts(142', True),
]
def sh(cmd): return subprocess.run(['bash', '-c', cmd], capture_output=True, text=True)
def tsc(config, heap=False):
    env = 'env NODE_OPTIONS=--max-old-space-size=4096 ' if heap else ''
    r = sh(f'source {D}/lib; export D={D}; cd $W; iso {env}pnpm -C autobyteus-server-ts exec tsc -p {config} --noEmit --incremental false')
    return r.returncode, [l for l in (r.stdout + r.stderr).splitlines() if 'error TS' in l]
out = []
def log(s=''): out.append(s); print(s, flush=True)
log(f'# IMP-07 type drift probes | HEAD {sh(f"git -C {W} rev-parse --short=10 HEAD").stdout.strip()} | {datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")} | env -i, private network namespace (loopback only)')
log('# each probe edits the narrow type in node-visibility.ts, runs tsc on the server src project (and, for D3, the tests project), then `git checkout --` of the file')
rc, errs = tsc('tsconfig.build.json')
log(f'## control (the shipped type): src project exit {rc}, {len(errs)} errors')
assert rc == 0
bad = []
path = f'{W}/{V}'
for pid, desc, edits, expect, tests in P:
    orig = open(path).read(); s = orig
    for old, new in edits:
        assert s.count(old) == 1, (pid, old, s.count(old))
        s = s.replace(old, new)
    open(path, 'w').write(s)
    try:
        rc, errs = tsc('tsconfig.build.json')
        hit = [e for e in errs if expect in e]
        log(f'## {pid} {desc}')
        log(f'   src project: exit {rc}, {len(errs)} errors; at the composition: {len(hit)}')
        for e in errs[:4]: log(f'   {e[:260]}')
        ok = rc != 0 and bool(hit)
        if tests:
            rc2, errs2 = tsc('tsconfig.tests.json', heap=True)
            pn = [e for e in errs2 if 'private-network' in e and e.startswith('tests/')]
            log(f'   tests project: exit {rc2}, {len(errs2)} errors (baseline 848); in tests/unit/private-network: {len(pn)}')
            for e in pn[:4]: log(f'   {e[:260]}')
            ok = ok and rc2 != 0 and bool(pn)
        log(f'   drift caught: {ok}')
        if not ok: bad.append(pid)
    finally:
        open(path, 'w').write(orig)
        r = sh(f'cd {W} && git checkout -- {V} && git diff --quiet -- . ":!tickets" && echo clean')
        log(f'   reverted: {r.stdout.strip() or r.stderr.strip()}')
log(f'## probes not caught: {bad if bad else "none"} (of {len(P)})')
open(f'{D}/IMP-07-type-drift.log', 'w').write('\n'.join(out) + '\n')
sys.exit(1 if bad else 0)
