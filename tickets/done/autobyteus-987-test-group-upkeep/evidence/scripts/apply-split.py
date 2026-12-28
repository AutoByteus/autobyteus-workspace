"""Applies the split of `runtime-management` (design-spec.md "The Split", SR-003) in the current worktree.

usage: apply-split.py <worktree> <try-split.txt>
Moves the files with `git mv`, then rewrites only path literals: relative specifiers in the moved files, specifiers in
other files that pointed at a moved file, and repository paths written out in tests, documents and package files.
Prints every changed line. The catalog's texts are edited separately.
"""
import os, re, subprocess, sys

wt, moves_file = sys.argv[1], os.path.abspath(sys.argv[2])
os.chdir(wt)
sh = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
moves = dict(l.rstrip('\n').split(' -> ') for l in open(moves_file, encoding='utf-8') if ' -> ' in l)
assert len(moves) == 38
back = {b: a for a, b in moves.items()}
LITERAL = re.compile(r"""(?P<q>['"])(?P<p>\.{1,2}/[^'"\n]+)(?P=q)""")


def target(path):
    """The repository file a specifier names (`x.js` can name `x.ts`), or None."""
    for c in (path, re.sub(r'\.js$', '.ts', path), path + '.ts'):
        if os.path.isfile(c):
            return c, path[len(os.path.splitext(path)[0]):]
    return None


tracked = [f for f in sh('git', 'ls-files', 'autobyteus-server-ts/tests', 'autobyteus-web', 'test-support').splitlines()
           if re.search(r'\.(ts|mjs|js|vue)$', f)]
# Resolve every specifier against the old tree first.
plans = {}
for f in tracked:
    if not os.path.isfile(f):
        continue
    text = open(f, encoding='utf-8').read()
    edits = {}
    for m in LITERAL.finditer(text):
        spec = m['p']
        found = target(os.path.normpath(os.path.join(os.path.dirname(f), spec)))
        if not found or not (f in moves or found[0] in moves):
            continue
        new_file, new_target = moves.get(f, f), moves.get(found[0], found[0])
        rel = os.path.relpath(new_target, os.path.dirname(new_file))
        rel = rel if rel.startswith('.') else './' + rel
        if spec.endswith('.js') and rel.endswith('.ts'):
            rel = rel[:-3] + '.js'
        elif not os.path.splitext(spec)[1] or not spec.endswith(os.path.splitext(rel)[1]):
            rel = os.path.splitext(rel)[0]
        if rel != spec:
            edits[spec] = rel
    if edits:
        plans[f] = edits
for a, b in moves.items():
    os.makedirs(os.path.dirname(b), exist_ok=True)
    sh('git', 'mv', a, b)
print(len(moves), 'files moved')
for f, edits in sorted(plans.items()):
    g = moves.get(f, f)
    text = open(g, encoding='utf-8').read()
    text = LITERAL.sub(lambda m: m['q'] + edits.get(m['p'], m['p']) + m['q'], text)
    open(g, 'w', encoding='utf-8').write(text)
    for old, new in sorted(edits.items()):
        print(f'import {g}: {old} -> {new}')
# Written-out paths, with or without the package folder in front.
names = {}
for a, b in moves.items():
    names[a] = b
    for package in ('autobyteus-server-ts/', 'autobyteus-web/'):
        if a.startswith(package):
            names[a[len(package):]] = b[len(package):]
pattern = re.compile('|'.join(re.escape(n) for n in sorted(names, key=len, reverse=True)))
for f in sh('git', 'ls-files').splitlines():
    if f.startswith(('tickets/', 'test-results/', 'frontend-execution-evidence/')) or '/tickets/' in f or not os.path.isfile(f) or os.path.islink(f):
        continue
    try:
        text = open(f, encoding='utf-8').read()
    except UnicodeDecodeError:
        continue
    new = pattern.sub(lambda m: names[m[0]], text)
    if new != text:
        open(f, 'w', encoding='utf-8').write(new)
        for m in pattern.finditer(text):
            print(f'path {f}: {m[0]} -> {names[m[0]]}')
