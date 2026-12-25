# ARCH-REV-007 probe: an edit as an editing tool makes it (read the whole file, change one line, save the whole file) on a connected
# computer, <wait> seconds after another computer changed another line. Lost = the other's change is gone and nobody is told.
# looked: this computer read the file shortly before the other's save, as an agent does that works with it.
# usage: <real folder> <mounted folder, or the same for a control> <rounds>
import os, sys, time
real, mounted, rounds = sys.argv[1], sys.argv[2], int(sys.argv[3])
WAITS = [float(x) for x in os.environ.get('WAITS', '0 0.5 1 2 2.8 4').split()]
name = 'e' + str(time.time_ns()); os.mkdir(f'{real}/{name}')
def read(p):
    with open(p) as h: return h.read()
def save(p, t):
    with open(p, 'w') as h: h.write(t)
def replaced(p, t): save(p + '.tmp', t); os.rename(p + '.tmp', p)
first = 'line one\nline two\n'
for how, put, text in (('written over, longer', save, 'line one\nline two, changed by the other computer\n'),
                       ('written over, same length', save, 'line one\nline 222\n'.replace('line 222', 'line TWO')),
                       ('replaced by rename', replaced, 'line one\nline two, changed by the other computer\n')):
    if how not in os.environ.get('ONLY', how): continue
    for looked in (True,) if os.environ.get('ONLY') else (True, False):
        row = []
        for wait in WAITS:
            lost = own = old = bad = 0
            for k in range(rounds):
                f = f'{name}/{put.__name__}-{len(text)}-{looked}-{wait}-{k}'
                save(f'{real}/{f}', first); time.sleep(.3)
                if looked: read(f'{mounted}/{f}'); time.sleep(.2)
                put(f'{real}/{f}', text); time.sleep(wait)
                seen = read(f'{mounted}/{f}'); old += seen != text
                try: save(f'{mounted}/{f}', seen.replace('line one', 'line 1'))
                except OSError as e: bad += 1; print('   refused:', e.strerror); continue
                time.sleep(.1)
                end = read(f'{real}/{f}'); lost += text.split('\n')[1] not in end; own += 'line 1' not in end
            row.append(f'{wait} s: {old}/{lost}/{own}/{bad}')
        print(f'  {how}, {"looked before" if looked else "not looked before"}: of {rounds}: old text read / the other’s change lost / own change lost / save refused, by seconds after the other’s save: ' + ', '.join(row), flush=True)
