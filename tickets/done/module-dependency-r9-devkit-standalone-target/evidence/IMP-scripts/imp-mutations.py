#!/usr/bin/env python3
"""IMP-08: each mutation of the resolver must be killed by its named new case, and a drift of the narrow input type
must break the devkit build at the callers. The resolver is edited (exact-once replace), the devkit rebuilt with tsc,
the five 'standalone target' cases run, then the file is restored with git and rebuilt.

Needs the scratch folder: D=<scratch> python3 imp-mutations.py   (its `lib` defines W and the iso network-namespace wrapper).
"""
import os, re, subprocess, sys

D = os.environ['D']
W = open(f'{D}/lib').read().split('W=')[1].split('\n')[0]
K = 'autobyteus-application-devkit'
F = f'{K}/src/standalone/standalone-application-target.ts'
OUT = f'{D}/IMP-08-mutations.log'
open(OUT, 'w').close()


def say(*parts):
    line = ' '.join(str(p) for p in parts)
    print(line)
    with open(OUT, 'a') as handle:
        handle.write(line + '\n')


def sh(command, check=False):
    result = subprocess.run(['bash', '-c', f'source {D}/lib; cd {W}; {command}'], capture_output=True, text=True)
    return result.returncode, result.stdout + result.stderr


def build():
    return sh(f'iso pnpm -C {K} exec tsc -p tsconfig.build.json')


def cases():
    return sh(f'iso pnpm -C {K} exec node --import ./tests/helpers/raised-minimum.mjs --test --test-name-pattern "standalone target" tests/application-devkit.test.mjs')[1]


def apply(old, new):
    path = f'{W}/{F}'
    text = open(path).read()
    if text.count(old) != 1:
        say(f'FAIL: pattern found {text.count(old)} times: {old!r}')
        sys.exit(1)
    open(path, 'w').write(text.replace(old, new))


def restore():
    sh(f'git checkout -- {F}')
    build()
    code, _ = sh("git diff --quiet -- . ':!tickets'")
    say('reverted: tracked tree clean (git diff --quiet)' if code == 0 else 'NOT CLEAN after revert')
    return code == 0


def diff_lines():
    return [l for l in sh(f'git diff -U0 -- {F}')[1].splitlines() if re.match(r'^[-+][^-+]', l)]


status = 0
say(f"# IMP-08 mutations of the standalone target resolver | HEAD {sh('git rev-parse --short=10 HEAD')[1].strip()}")
build()
base = cases()
say('baseline (no mutation):')
for l in base.splitlines():
    if re.match(r'^(ok|not ok) |^# (tests|pass|fail)', l):
        say(l)
say()

MUTATIONS = [
    ('M1', 'start default data dir renamed', "'standalone-data'", "'data'", r'start without overrides'),
    ('M2', 'start default package root ignores the state', 'input.packageRoot ?? input.state.outputPackageRoot', "input.packageRoot ?? path.join(projectRoot, 'dist')", r'start without overrides|start overrides'),
    ('M3', 'dev data dir renamed', "'.autobyteus', 'dev', 'data'", "'.autobyteus', 'dev', 'dev-data'", r'dev uses its own'),
    ('M4', 'dev refuses a package root but not a data dir', '(input.packageRoot || input.dataDir)', 'input.packageRoot', r'dev refuses'),
    ('M5', 'refusal message changed', "'--dev cannot be combined with --package-root or --data-dir.'", "'--dev cannot be combined with --package-root.'", r'dev refuses'),
    ('M6', 'start result is not frozen', "  return Object.freeze({\n    packageRoot: path.resolve(", "  return ({\n    packageRoot: path.resolve(", r'is frozen'),
    ('M7', 'dev result is not frozen', "    return Object.freeze({\n      packageRoot: path.join(", "    return ({\n      packageRoot: path.join(", r'is frozen'),
    ('M8', 'a start package override is not made absolute', 'path.resolve(input.packageRoot ?? input.state.outputPackageRoot)', '(input.packageRoot ?? input.state.outputPackageRoot)', r'start overrides'),
    ('M9', 'a start data dir override is not made absolute', "path.resolve(input.dataDir ?? path.join(projectRoot, '.autobyteus', 'standalone-data'))", "(input.dataDir ?? path.join(projectRoot, '.autobyteus', 'standalone-data'))", r'start overrides'),
    ('M10', 'dev local id is not the manifest id', "      localApplicationId: input.state.manifest.id,\n    });", "      localApplicationId: 'dev-app',\n    });", r'dev uses its own'),
    ('M11', 'start local id is not the manifest id', "    localApplicationId: input.state.manifest.id,\n  });", "    localApplicationId: 'start-app',\n  });", r'start without overrides|start overrides'),
]
for mid, desc, old, new, expect in MUTATIONS:
    say(f'=== {mid}: {desc}')
    apply(old, new)
    for l in diff_lines():
        say(l)
    build()
    out = cases()
    for l in out.splitlines():
        if re.match(r'^(not ok) |^# (tests|pass|fail)', l):
            say(l)
    failed = [l for l in out.splitlines() if l.startswith('not ok ')]
    if failed and any(re.search(expect, l) for l in failed):
        say(f'RESULT: killed ({len(failed)} case(s) failed; expected /{expect}/ among them)')
    else:
        say(f'RESULT: SURVIVED or wrong case ({len(failed)} failed)')
        status = 1
    if not restore():
        status = 1
    say()

DRIFTS = [
    ('D1', 'the narrow type renames outputPackageRoot (a drift from the project state)', '  outputPackageRoot: string;\n}>;', '  outputRoot: string;\n}>;'),
    ('D2', 'the narrow type makes the manifest id a number', 'manifest: Readonly<{ id: string }>;', 'manifest: Readonly<{ id: number }>;'),
]
for did, desc, old, new in DRIFTS:
    say(f'=== {did}: {desc}')
    apply(old, new)
    for l in diff_lines():
        say(l)
    code, out = build()
    errors = [l for l in out.splitlines() if 'error TS' in l]
    for l in errors:
        say(l.strip()[:230])
    files = sorted({l.split('(')[0].split('/')[-1] for l in errors})
    if code != 0 and any('start.ts' in f for f in files) and any('config.ts' in f for f in files) and any('standalone-development-session.ts' in f for f in files):
        say(f'RESULT: the build fails in all three callers ({", ".join(files)})')
    else:
        say(f'RESULT: PROBLEM (build exit {code}; files {files})')
        status = 1
    if not restore():
        status = 1
    say()

say('mutations and drift probes: all killed or caught, tree clean' if status == 0 else 'mutations: PROBLEM')
sys.exit(status)
