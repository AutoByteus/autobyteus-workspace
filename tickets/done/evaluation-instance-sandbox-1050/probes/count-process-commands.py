"""Counts process commands in agents' Work Journals (read only; prints counts and option words, never whole commands).
usage: python3 -I count-process-commands.py <memory folder>"""
import collections, os, re, sys
names = ['ps', 'pgrep', 'pkill', 'killall', 'top', 'lsof', 'htop', 'fuser', 'pstree', 'pidof', 'launchctl']
word = re.compile(r'(?:^|[;&|(`\n]|\$\(|\bxargs(?: -\S+)* |\bsudo |\bwhile |\buntil |\bif |! |"|\')\s*((?:/usr)?/s?bin/)?(' + '|'.join(names) + r')((?: +-?[\w,=:./%*]+)*)')
total = collections.Counter(); full = collections.Counter(); forms = {n: collections.Counter() for n in names}; files = commands = 0
for base, _, found in os.walk(sys.argv[1]):
    if os.path.basename(base) != 'work_journal': continue
    for name in found:
        if not name.endswith('.md'): continue
        files += 1
        for line in open(os.path.join(base, name), errors='replace'):
            m = re.match(r'\[\d\d:\d\d:\d\d\] Command: "?(.*)', line)
            if not m: continue
            commands += 1
            for where, cmd, args in word.findall(m.group(1)):
                total[cmd] += 1
                if where: full[where + cmd] += 1
                forms[cmd][' '.join(a for a in args.split() if a.startswith('-') or (cmd == 'ps' and re.fullmatch('[a-zA-Z]{1,5}', a)))[:40]] += 1
print('journals', files, 'commands', commands); print(dict(total)); print('by full path', dict(full))
for n in names: print(n, forms[n].most_common(16))
