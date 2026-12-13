import subprocess, sys, csv, os, re
root = sys.argv[1]; ticket = sys.argv[2]
def git(*a): return subprocess.run(['git','-C',root,*a],capture_output=True,text=True,check=True).stdout
moves = []
for name in ('move-list.tsv','helper-moves.tsv'):
    p = os.path.join(ticket,'catalog',name)
    for line in open(p):
        parts = line.rstrip('\n').split('\t')
        cells = [c for c in parts if '/' in c]
        if len(cells) >= 2: moves.append((cells[0], cells[1]))
tracked = [f for f in git('ls-files').splitlines() if not f.startswith('tickets/') and '/tickets/' not in f]
tracked_set = set(tracked)
pkgs = ('autobyteus-web/','autobyteus-server-ts/','autobyteus-ts/','autobyteus-message-gateway/')
needles = {}
for old,new in moves:
    needles[old] = old
    for p in pkgs:
        if old.startswith(p): needles[old[len(p):]] = old
hits = []
exts = ('.md','.ts','.tsx','.js','.mjs','.mts','.cjs','.json','.py','.sh','.yml','.yaml','.vue','.swift','.kt','.go')
pat = re.compile('|'.join(re.escape(n) for n in sorted(needles,key=len,reverse=True)))
for f in tracked:
    if not f.endswith(exts) or f.endswith('typecheck-baseline.json'): continue
    try: text = open(os.path.join(root,f),encoding='utf-8').read()
    except Exception: continue
    for i,line in enumerate(text.splitlines(),1):
        for m in pat.finditer(line):
            n = m.group(0)
            # a package-relative needle must not be the tail of a longer, still valid path
            start = m.start()
            while start>0 and re.match(r'[A-Za-z0-9_./-]', line[start-1]): start -= 1
            end = m.end()
            token = line[start:end].lstrip('./')
            if token in tracked_set: continue
            hits.append((f,i,token,needles[n]))
print(f'moves read: {len(moves)}; tracked files read: {len(tracked)}; hits: {len(hits)}')
for h in hits: print(f'{h[0]}:{h[1]}: {h[2]}  (moved from {h[3]})')
