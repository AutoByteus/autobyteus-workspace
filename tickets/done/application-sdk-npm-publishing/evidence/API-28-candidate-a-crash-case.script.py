# Probe only (scratch clone), used with candidate A: the engine-crash case also waits for "ready" (which then means "watching") before it edits.
import sys
p = sys.argv[1] + '/autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs'
s = open(p, encoding='utf-8').read()
old = "  assert.equal(child.exitCode, null, 'dev is still running');\n"
assert s.count(old) == 1
s = s.replace(old, old + "  await waitUntil(() => output().includes('Standalone application ready: http://127.0.0.1:4603'), `dev ready (${output()})`);\n")
open(p, 'w', encoding='utf-8').write(s)
