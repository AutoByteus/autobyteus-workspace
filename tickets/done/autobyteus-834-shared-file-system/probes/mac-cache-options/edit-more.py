# autobyteus-834: on a connected Mac, right after another computer's change: appending, names not found before, a deleted file, an open file.
# usage: <real folder> <mounted folder> <rounds>
import os, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
d = 'm' + str(time.time_ns()); os.mkdir(f'{real}/{d}'); R, M = f'{real}/{d}', f'{mounted}/{d}'
def read(p):
    with open(p) as h: return h.read()
def save(p, t, how='w'):
    with open(p, how) as h: h.write(t)
def late(ask, limit=8):
    t = time.time()
    while not ask() and time.time() - t < limit: time.sleep(.02)
    return time.time() - t
for k in range(rounds): save(f'{R}/a{k}', 'one\n'); save(f'{R}/g{k}', 'one\n'); save(f'{R}/o{k}', 'one\n')
time.sleep(1); os.listdir(M); time.sleep(4)
bad = 0
for k in range(rounds):
    read(f'{M}/a{k}'); time.sleep(.2); save(f'{R}/a{k}', 'theirs\n', 'a'); save(f'{M}/a{k}', 'mine\n', 'a'); time.sleep(.2)
    bad += read(f'{R}/a{k}') != 'one\ntheirs\nmine\n'
print(f'  both add a line: wrong {bad} of {rounds}')
overwritten, wait = 0, []
for k in range(rounds):
    os.path.exists(f'{M}/n{k}'); time.sleep(.2); save(f'{R}/n{k}', 'theirs\n')
    if not os.path.exists(f'{M}/n{k}'): save(f'{M}/n{k}', 'mine\n'); overwritten += 1
    time.sleep(.1)
    os.path.exists(f'{M}/w{k}'); time.sleep(.2); save(f'{R}/w{k}', 'theirs\n'); wait.append(late(lambda: os.path.exists(f'{M}/w{k}')))
print(f'  "is it there? no: write it", just after the other made it: written over {overwritten} of {rounds}; a new file is found after at most {max(wait):.2f} s')
gone = []
for k in range(rounds):
    read(f'{M}/g{k}'); time.sleep(.2); os.remove(f'{R}/g{k}'); gone.append(late(lambda: not os.path.exists(f'{M}/g{k}')))
print(f'  a deleted file is gone after at most {max(gone):.2f} s')
seen = []
for k in range(3):
    with open(f'{M}/o{k}') as h:
        h.read(); time.sleep(.2); save(f'{R}/o{k}', 'two\n', 'a'); seen.append(late(lambda: h.read() == 'two\n'))
print(f'  a file kept open shows an added line after at most {max(seen):.2f} s')
