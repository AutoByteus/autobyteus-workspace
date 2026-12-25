# E27 (AC-009 on a Mac): another computer saves a file; the Mac, which had read it, only looked at it, or listed its
# folder just before, then edits it (read all, add a line, save all) after a chosen time.
# usage: python3 -I e27.py <writer|editor|verify> <folder> <run> [delays]
# writer and editor run on two computers and meet at the barrier on the bridge; verify runs on the storage computer
# against its real folder, which is the judge.
import json, os, sys, time, urllib.request

role, folder, run = sys.argv[1], sys.argv[2], sys.argv[3]
DELAYS = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else [0, 0.02, 0.05, 0.1, 0.5, 1.0, 2.0, 2.9]
SAVES = ['inplace', 'rename', 'recreate', 'append']   # how the other computer saves
PRIORS = ['read', 'looked', 'listed']                  # what the Mac did shortly before that save
EDITS = ['inplace', 'rename']                          # how the Mac saves its edit
ROUNDS = [(s, p, e, d) for s in SAVES for p in PRIORS for e in EDITS for d in DELAYS]
BASE = ''.join(f'line {i:03d} of the file as it was\n' for i in range(120)).encode()


def barrier(key):
    url = f'http://192.168.64.1:18900/b/{run}-{key}?n=2'
    urllib.request.urlopen(urllib.request.Request(url, method='POST'), timeout=600).read()


def put(path, data, mode='wb'):
    with open(path, mode) as f:
        f.write(data)


def get(path):
    with open(path, 'rb') as f:
        return f.read()


def replace(path, data):
    put(path + '.tmp', data)
    os.replace(path + '.tmp', path)


where = f'{folder}/e27-{run}'
if role == 'writer':
    os.makedirs(where, exist_ok=True)
    errors = []
    for r, (save, prior, edit, delay) in enumerate(ROUNDS):
        p, line = f'{where}/r{r:03d}.txt', f'saved by the other computer, round {r}\n'.encode()
        put(p, BASE)
        barrier(f'{r}-made')
        barrier(f'{r}-looked')
        try:
            if save == 'inplace':
                put(p, BASE + line)
            elif save == 'rename':
                replace(p, BASE + line)
            elif save == 'recreate':
                os.remove(p)
                put(p, BASE + line)
            else:
                put(p, line, 'ab')
        except OSError as x:
            errors.append(f'{r}:{x.errno}')
        barrier(f'{r}-saved')
        barrier(f'{r}-edited')
    print(json.dumps({'role': 'writer', 'rounds': len(ROUNDS), 'errors': errors[:5]}))
elif role == 'editor':
    seen = []
    for r, (save, prior, edit, delay) in enumerate(ROUNDS):
        p, line = f'{where}/r{r:03d}.txt', f'saved by the other computer, round {r}\n'.encode()
        mine = f'edited on the Mac, round {r}\n'.encode()
        barrier(f'{r}-made')
        if prior == 'read':
            get(p)
        elif prior == 'looked':
            os.stat(p)
        else:
            os.listdir(where)
        barrier(f'{r}-looked')
        barrier(f'{r}-saved')
        began = time.monotonic()
        time.sleep(delay)
        wait = round(time.monotonic() - began, 4)
        row = {'r': r, 'save': save, 'prior': prior, 'edit': edit, 'delay': delay, 'waited': wait}
        try:
            text = get(p)
            row['read'] = 'current' if text == BASE + line else 'old' if text == BASE else 'other'
            if row['read'] == 'other':
                row['nul'], row['len'] = b'\x00' in text, len(text)
            (put if edit == 'inplace' else replace)(p, text + mine)
            row['again'] = 'as written' if get(p) == text + mine else 'differs'
        except OSError as x:
            row['error'] = x.errno
        seen.append(row)
        barrier(f'{r}-edited')
    print(json.dumps(seen))
else:  # verify: <storage folder> <run> with the editor's rows on stdin
    rows = json.load(sys.stdin)
    lost, mine_missing, damaged = [], [], []
    for row in rows:
        r = row['r']
        line = f'saved by the other computer, round {r}\n'.encode()
        mine = f'edited on the Mac, round {r}\n'.encode()
        text = get(f'{where}/r{r:03d}.txt')
        if line not in text:
            lost.append(row)
        if mine not in text:
            mine_missing.append(row)
        if text not in (BASE + line + mine, BASE + mine) or b'\x00' in text:
            damaged.append({**row, 'bytes': len(text)})
    def by_delay(items):
        return {str(d): sum(1 for i in items if i['delay'] == d) for d in DELAYS}
    reads = [i for i in rows if i.get('read') != 'current']
    print(f'rounds {len(rows)}; waits asked {DELAYS}')
    print(f"other computer's line removed: {len(lost)}  by wait: {by_delay(lost)}")
    print(f"Mac read something else than the current text: {len(reads)}  by wait: {by_delay(reads)}")
    print(f"errors on the Mac: {sum(1 for i in rows if 'error' in i)}; Mac's own line missing: {len(mine_missing)}; "
          f"next read differs from what was written: {sum(1 for i in rows if i.get('again') == 'differs')}; "
          f"files that are neither both lines nor the Mac's alone: {len(damaged)}")
    for i in (reads + lost + damaged)[:12]:
        print('  ', json.dumps(i))
