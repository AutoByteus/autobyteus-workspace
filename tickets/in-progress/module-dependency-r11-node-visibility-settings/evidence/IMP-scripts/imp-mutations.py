import subprocess, sys, re, datetime, os
D = open('/tmp/98r11-D.txt').read().strip()
W = '/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings'
V = 'autobyteus-server-ts/src/private-network/node-visibility.ts'
FILES = ['tests/unit/private-network/node-info.test.ts', 'tests/unit/private-network/local-network.test.ts']
PRIV_WRITE = '    if (typeof change.privateNetwork === "boolean") this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, change.privateNetwork);\n'
CHECK = '    if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {\n'
M = [
 ('M1', 'a null or undefined private switch is written (guard typeof boolean -> !== undefined)', [('typeof change.privateNetwork === "boolean"', 'change.privateNetwork !== undefined')], r'given as null or left out'),
 ('M2', 'a null or undefined local switch is written', [('typeof change.localNetwork === "boolean"', 'change.localNetwork !== undefined')], r'given as null or left out'),
 ('M3', 'state(): a null private switch reads as on (=== true -> !== false)', [('getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true', 'getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) !== false')], r'stored value is null reads as off|off by default'),
 ('M4', 'state(): a null local switch reads as on', [('getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING) === true', 'getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING) !== false')], r'stored value is null reads as off|off by default'),
 ('M5', 'state() is no longer frozen', [('return Object.freeze({', 'return ({')], r'and the state is frozen'),
 ('M6', 'the private switch is written before the local network check', [(PRIV_WRITE, ''), (CHECK, PRIV_WRITE + CHECK)], r'refused local switch writes nothing'),
 ('M7', 'a refusal announces the unchanged state before it throws', [('      throw new NodeVisibilityError(', '      this.dependencies.changed?.(this.state());\n      throw new NodeVisibilityError(')], r'refused local switch writes nothing'),
 ('M8', 'no announcement when nothing was written', [('    this.dependencies.changed?.(state);', '    if (typeof change.privateNetwork === "boolean" || typeof change.localNetwork === "boolean") this.dependencies.changed?.(state);')], r'given as null or left out'),
 ('M9', 'the local network check is asked first, for every change', [('change.localNetwork === true && !await this.dependencies.localNetworkAllowed()', '!await this.dependencies.localNetworkAllowed() && change.localNetwork === true')], r'check is asked only when the local switch is being turned on'),
 ('M10', 'the check is asked for anything but an explicit off', [('change.localNetwork === true &&', 'change.localNetwork !== false &&')], r'check is asked only when the local switch is being turned on'),
 ('M11', 'the local network refusal is dropped', [('!await this.dependencies.localNetworkAllowed()', 'false')], r'refused local switch writes nothing|turns on only while this node accepts'),
]
ONLY = os.environ.get('ONLY')
if ONLY: M = [m for m in M if m[0] == ONLY]
OUT = os.environ.get('OUT', 'IMP-06-mutations.log')
def sh(cmd): return subprocess.run(['bash', '-c', cmd], capture_output=True, text=True)
def vitest():
    r = sh(f'source {D}/lib; export D={D}; cd $W; iso pnpm -C autobyteus-server-ts exec vitest run {" ".join(FILES)} --no-watch --reporter=verbose')
    return r.returncode, r.stdout + r.stderr
out = []
def log(s=''): out.append(s); print(s, flush=True)
log(f'# IMP-06 mutations | HEAD {sh(f"git -C {W} rev-parse --short=10 HEAD").stdout.strip()} | {datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")} | env -i, private network namespace (loopback only)')
log('# each mutant: one source edit of node-visibility.ts (exact-once replace), node-info.test.ts + local-network.test.ts, the failing tests, then `git checkout --` of the file')
rc, txt = vitest()
summ = [l.strip() for l in txt.splitlines() if re.match(r'\s*(Test Files|Tests)\s', l)]
log(f'## control (unmutated): exit {rc}; ' + ' / '.join(summ))
assert rc == 0, 'control must pass'
survivors = []
path = f'{W}/{V}'
for mid, desc, edits, expect in M:
    orig = open(path).read(); s = orig
    for old, new in edits:
        assert s.count(old) == 1, (mid, old, s.count(old))
        s = s.replace(old, new)
    open(path, 'w').write(s)
    try:
        rc, txt = vitest()
        summ = [l.strip() for l in txt.splitlines() if re.match(r'\s*(Test Files|Tests)\s', l)]
        assert summ, (mid, 'no vitest summary')
        failing = sorted({re.sub(r'\s+\d+ms$', '', l.strip()) for l in txt.splitlines() if l.strip().startswith('×')})
        caught = rc != 0 and any(re.search(expect, x) for x in failing)
        log(f'## {mid} {desc}')
        log(f'   exit {rc}; ' + ' / '.join(summ))
        for x in failing[:6]: log(f'   FAILED {x[:200]}')
        if len(failing) > 6: log(f'   … and {len(failing) - 6} more failing tests')
        log(f'   expected case caught: {caught}')
        if not caught: survivors.append(mid)
    finally:
        open(path, 'w').write(orig)
        r = sh(f'cd {W} && git checkout -- {V} && git diff --quiet -- . ":!tickets" && echo clean')
        log(f'   reverted: {r.stdout.strip() or r.stderr.strip()}')
log(f'## survivors: {survivors if survivors else "none"} (of {len(M)} mutants)')
open(f'{D}/{OUT}', 'w').write('\n'.join(out) + '\n')
sys.exit(1 if survivors else 0)
