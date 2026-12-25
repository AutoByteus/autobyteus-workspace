# E29 (REQ-002): a program of one account keeps looking at and reading a file in the share; the same, at the same time,
# from another account. usage: python3 -I e29.py <seconds>
import errno, json, os, sys, time, collections
F = '/Volumes/autobyteus-files/projects'
end = time.time() + float(sys.argv[1])
out = collections.Counter()
def t(label, f):
    try:
        f(); out[label + ' ok'] += 1
    except OSError as e:
        out[label + ' ' + errno.errorcode.get(e.errno, str(e.errno))] += 1
while time.time() < end:
    t('stat', lambda: os.stat(F + '/before.txt'))
    t('read', lambda: open(F + '/before.txt', 'rb').read())
    t('list', lambda: os.listdir(F))
    t('write', lambda: open(F + '/e29-by-' + str(os.getuid()), 'w').write('x'))
    time.sleep(0.005)
print(json.dumps({'uid': os.getuid(), **dict(sorted(out.items()))}))
