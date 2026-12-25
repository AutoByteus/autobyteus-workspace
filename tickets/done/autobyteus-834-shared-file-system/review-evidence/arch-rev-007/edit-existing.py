# ARCH-REV-007 probe, the usual case: files that have been there for a while. This computer reads a file, <a> s later another
# computer changes line two, <b> s later this computer edits line one as an editing tool does (read all, change, save all).
# usage: <real folder> <mounted folder, or the same for a control> <rounds>
import os, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
def read(p):
    with open(p) as h: return h.read()
def save(p, t):
    with open(p, 'w') as h: h.write(t)
def replaced(p, t): save(p + '.tmp', t); os.rename(p + '.tmp', p)
first, text = 'line one\nline two\n', 'line one\nline two, changed by the other computer\n'
for how, put in (('written over', save), ('replaced by rename', replaced)):
    for a, b in ((.2, 0), (.2, 1), (1, 1), (.2, 2), (2, 2), (4, 0)):
        d = 'x' + str(time.time_ns()); os.mkdir(f'{real}/{d}')
        for k in range(rounds): save(f'{real}/{d}/{k}', first)
        time.sleep(1); os.listdir(f'{mounted}/{d}'); time.sleep(4)
        old = lost = own = bad = again = 0
        for k in range(rounds):
            f = f'{d}/{k}'; read(f'{mounted}/{f}'); time.sleep(a); put(f'{real}/{f}', text); time.sleep(b)
            seen = read(f'{mounted}/{f}'); old += seen != text
            try: save(f'{mounted}/{f}', seen.replace('line one', 'line 1'))
            except OSError as e:
                bad += 1
                try: save(f'{mounted}/{f}', read(f'{mounted}/{f}').replace('line one', 'line 1'))
                except OSError: again += 1
            time.sleep(.1); end = read(f'{real}/{f}'); lost += 'changed by' not in end; own += 'line 1' not in end
        print(f'  {how}; read, {a} s, the other saves, {b} s, edit: of {rounds}: old text read {old}, the other’s change lost {lost}, own change lost {own}, save refused {bad} (again at once: {again})', flush=True)
