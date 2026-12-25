# ARCH-REV-007 probe: usual ways to commit and edit on a connected computer just after another computer's work.
# "Other computer" = the real folder on the storage disk. usage: <real folder> <mounted folder, or the same for a control> <rounds>
import os, subprocess, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
G = ['git', '-c', 'safe.directory=*', '-c', 'user.name=x', '-c', 'user.email=e@e', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false']
name = None
def git(where, *a):
    p = subprocess.run([*G, '-C', f'{where}/{name}', *a], capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr).strip()
def write(where, f, text, mode='w'):
    with open(f'{where}/{name}/{f}', mode) as h: h.write(text)
def other(k, all_):
    write(real, f'other-{k}', 'x\n'); git(real, 'add', f'other-{k}')
    c, o = git(real, 'commit', '-qm', f'other-{k}', *([] if all_ else ['--', f'other-{k}']))
    if c: print('   other computer failed:', o[:80])
def shape(title, before, after, retry, all_=False):
    global name
    name = 'r' + str(time.time_ns()); os.mkdir(f'{real}/{name}'); git(real, 'init', '-q'); write(real, 'tracked', 'base\n'); git(real, 'add', '-A'); git(real, 'commit', '-qm', 'base')
    time.sleep(4); refused = again = out_first = out_retry = never = 0; example = ''
    for k in range(rounds):
        git(mounted, 'status', '--porcelain'); before(k); other(k, all_)
        c, o = after(k); ref = c and 'cannot lock ref' in o
        missing = lambda: f'other-{k}' not in git(real, 'ls-tree', '--name-only', 'HEAD')[1].split()
        if c == 0 and missing(): out_first += 1; example = example or 'first try: ' + git(real, 'show', '--stat', '--format=%s', 'HEAD')[1].replace('\n', ' ')
        if ref:
            refused += 1
            c2, o2 = retry(k)
            if missing(): out_retry += 1; example = example or 'retry: ' + git(real, 'show', '--stat', '--format=%s', 'HEAD')[1].replace('\n', ' ')
            if c2 and 'nothing' not in o2: again += 1
        time.sleep(3.2); git(real, 'add', '-A'); git(real, 'commit', '-qm', 'heal')
    print(f'{title}: refused {refused}/{rounds}, refused again {again}; the other’s file taken out of HEAD: by the first try {out_first}, by the retry {out_retry} {("| " + example[:150]) if example else ""}', flush=True)
nothing = lambda k: None
def stage(k): write(mounted, f'mine-{k}', 'x\n'); git(mounted, 'add', f'mine-{k}')
def stage_commit(k): stage(k); return git(mounted, 'commit', '-qm', f'mine-{k}')
commit = lambda k: git(mounted, 'commit', '-qm', f'mine-{k}')
def tracked(k): write(mounted, 'tracked', f'{k}\n', 'a'); return git(mounted, 'commit', '-qam', f'mine-{k}')
shape('A add after the other’s commit, commit; retry: commit', nothing, stage_commit, commit)
shape('B add, the other commits its own file, commit; retry: commit', stage, commit, commit)
shape('C add, the other commits all that is staged, commit; retry: commit', stage, commit, commit, True)
shape('D commit -a; retry: commit -a', nothing, tracked, lambda k: git(mounted, 'commit', '-qam', f'mine-{k}'))
shape('E add, the other commits its own file, commit; retry: add and commit', stage, commit, stage_commit)
# An edit as an editing tool makes it: read the file, change a line, save the whole file.
name = 'e' + str(time.time_ns()); os.mkdir(f'{real}/{name}')
for wait in (0, 1, 2, 4):
    lost = 0
    for k in range(rounds):
        f = f'doc-{wait}-{k}'; write(real, f, 'one\n'); time.sleep(.05); open(f'{mounted}/{name}/{f}').read()
        write(real, f, 'one\nadded by the other computer\n'); time.sleep(wait)
        with open(f'{mounted}/{name}/{f}') as h: text = h.read()
        write(mounted, f, text.replace('one', 'ONE')); time.sleep(.1)
        with open(f'{real}/{name}/{f}') as h: lost += 'added by' not in h.read()
    print(f'F edit (read, change, save) {wait} s after the other’s save, looked at just before it: the other’s line lost {lost}/{rounds}', flush=True)
