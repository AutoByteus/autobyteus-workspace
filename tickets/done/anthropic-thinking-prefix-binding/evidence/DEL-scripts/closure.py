#!/usr/bin/env python3
"""Import closure: which tests reach which files. Usage: closure.py <worktree> <testlist> <targetlist>
Prints each test file that reaches at least one target file, with the targets it reaches."""
import os, re, sys
root = sys.argv[1]
tests = [l.strip() for l in open(sys.argv[2]) if l.strip()]
targets = set(l.strip() for l in open(sys.argv[3]) if l.strip())
IMP = re.compile(r"""(?:import|export)\s[^;]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)""", re.S)
EXT = ['', '.ts', '.tsx', '.vue', '.js', '.mjs', '.cjs', '/index.ts', '/index.js', '/index.mjs']
def try_file(base):
    cands = [base]
    if base.endswith('.js'): cands.append(base[:-3] + '.ts'); cands.append(base[:-3] + '.tsx')
    if base.endswith('.mjs'): cands.append(base[:-4] + '.mts')
    out = []
    for c in cands:
        for e in EXT:
            p = c + e
            if os.path.isfile(os.path.join(root, p)): return p
    return None
def pkg_of(path):
    for p in ('autobyteus-server-ts', 'autobyteus-ts', 'autobyteus-web', 'autobyteus-application-devkit'):
        if path.startswith(p + '/'): return p
    return None
def resolve(frm, spec):
    pkg = pkg_of(frm)
    if spec.startswith('.'):
        base = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
        return try_file(base)
    if spec.startswith('~/') :
        if pkg == 'autobyteus-server-ts': return try_file('autobyteus-server-ts/src/' + spec[2:])
        if pkg == 'autobyteus-web': return try_file('autobyteus-web/' + spec[2:])
    if spec.startswith('@/') and pkg == 'autobyteus-web': return try_file('autobyteus-web/' + spec[2:])
    if spec == 'autobyteus-ts': return try_file('autobyteus-ts/src/index')
    if spec.startswith('autobyteus-ts/'): return try_file('autobyteus-ts/src/' + spec[len('autobyteus-ts/'):])
    return None
cache = {}
def deps(f):
    if f in cache: return cache[f]
    try: s = open(os.path.join(root, f), encoding='utf-8', errors='replace').read()
    except OSError: s = ''
    out = set()
    for m in IMP.finditer(s):
        spec = next(g for g in m.groups() if g)
        r = resolve(f, spec)
        if r: out.add(r)
    cache[f] = out
    return out
def closure(t):
    seen, stack = set(), [t]
    while stack:
        f = stack.pop()
        if f in seen: continue
        seen.add(f); stack.extend(deps(f))
    return seen
n = 0
for t in tests:
    if not os.path.isfile(os.path.join(root, t)): continue
    hit = sorted(closure(t) & targets)
    if hit:
        n += 1
        print(t, '->', len(hit), 'targets:', ', '.join(hit[:6]) + (' ...' if len(hit) > 6 else ''))
print('tests reaching a target:', n, 'of', len(tests))
