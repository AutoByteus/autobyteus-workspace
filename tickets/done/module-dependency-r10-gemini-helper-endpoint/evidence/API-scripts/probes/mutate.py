import sys
# usage: mutate.py FILE OLD NEW  : exact, single occurrence replace; prints the changed line(s); non-zero exit when it did not apply
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
if s.count(old) != 1:
    print(f"!! pattern occurs {s.count(old)} times, not 1: {old!r}")
    sys.exit(3)
open(p, 'w').write(s.replace(old, new))
