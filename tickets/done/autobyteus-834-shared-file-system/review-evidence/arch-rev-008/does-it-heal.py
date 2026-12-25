# ARCH-REV-008 probe on a connected Mac: after a read within the door's 50 ms, does the right text come back by itself?
# usage: <real folder> <mounted folder> <rounds>
import os, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
def read(p):
    with open(p, 'rb') as h: return h.read()
def save(p, t):
    with open(p, 'wb') as h: h.write(t)
old, new = b'a' * 40 + b'\n', b'b' * 400 + b'\n'
def in_place(p):
    h = os.open(p, os.O_WRONLY); os.pwrite(h, new, 0); os.close(h)
def kind(t):
    if t in (old, new): return 'old' if t == old else 'new'
    parts = []
    for c in t:
        n = 'NUL' if c == 0 else chr(c) if c != 10 else 'end'
        if parts and parts[-1][0] == n: parts[-1][1] += 1
        else: parts.append([n, 1])
    return 'WRONG ' + ' '.join(f'{c}x{n}' for c, n in parts[:5])
for how, put in (('written over in one step', in_place), ('saved as programs do (emptied, then written)', lambda p: save(p, new))):
    for before, look in (('looked at (stat)', os.stat), ('read', read)):
        for wait in (0, .01, .02, .03, .04):
            d = 'h' + str(time.time_ns()); os.mkdir(f'{real}/{d}')
            for k in range(rounds): save(f'{real}/{d}/{k}', old)
            time.sleep(1); os.listdir(f'{mounted}/{d}'); time.sleep(3.2); seen = {}
            for k in range(rounds):
                f = f'{mounted}/{d}/{k}'; look(f); put(f'{real}/{d}/{k}'); time.sleep(wait)
                row = [kind(read(f))]
                for more in (.03, .1, 1, 4) if k < 6 else (.03, .1): time.sleep(more); row.append(kind(read(f)))
                while len(row) > 1 and row[-1] == row[-2]: row.pop()
                row = ' -> '.join(row); seen[row] = seen.get(row, 0) + 1
            print(f'  {before}; {how}; read {wait} s after, then again and again: {seen}', flush=True)
