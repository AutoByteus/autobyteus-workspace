# autobyteus-834: how long until a connected Mac sees another computer's change. usage: <real folder> <mounted folder>
import os, sys, time
real, mounted = sys.argv[1], sys.argv[2]
def read(p):
    try:
        with open(p) as f: return f.read()
    except FileNotFoundError: return None
def wait(p, want):
    t = time.time()
    while read(p) != want:
        if time.time() - t > 10: return 99
        time.sleep(0.02)
    return time.time() - t
out = {'replaced': [], 'written over': [], 'new': []}
for k in range(8):
    f = f's{k}'
    with open(f'{real}/{f}', 'w') as h: h.write('one')
    time.sleep(3.5); read(f'{mounted}/{f}'); read(f'{mounted}/n{k}')
    with open(f'{real}/{f}.t', 'w') as h: h.write('two')
    os.rename(f'{real}/{f}.t', f'{real}/{f}'); out['replaced'].append(wait(f'{mounted}/{f}', 'two'))
    time.sleep(0.3)
    with open(f'{real}/{f}', 'w') as h: h.write('six')
    out['written over'].append(wait(f'{mounted}/{f}', 'six'))
    with open(f'{real}/n{k}', 'w') as h: h.write('new')
    out['new'].append(wait(f'{mounted}/n{k}', 'new'))
print('  seen after, longest of 8:', ', '.join(f'{k} {max(v):.2f} s' for k, v in out.items()))
