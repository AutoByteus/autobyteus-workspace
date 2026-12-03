# API-32 (QR-003): writes tests/zz-mutant-<n>.test.mjs, a copy of autobyteus-cli-engine.test.mjs with ONE watcherIsUp wait removed.
import sys, re
n = int(sys.argv[1]); base = sys.argv[2]
s = open(f'{base}/tests/autobyteus-cli-engine.test.mjs', encoding='utf-8').read()
calls = [m for m in re.finditer(r"^[ \t]*await watcherIsUp\([^\n]*\);\n", s, re.M)]
assert len(calls) == 3, len(calls)
m = calls[n - 1]
open(f'{base}/tests/zz-mutant-{n}.test.mjs', 'w', encoding='utf-8').write(s[:m.start()] + s[m.end():])
print('removed:', m.group(0).strip())
