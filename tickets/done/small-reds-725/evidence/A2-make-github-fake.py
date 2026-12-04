# autobyteus-725 A2: write a temporary copy of the credential-proxy suite whose GitHub is a local fake with a made-up
# token (219's API-219-11 probe, applied to the current suite). Never committed; the vault is not read.
# Usage: python3 -I make-github-fake.py <suite> <219 probe> <output>
import sys

suite, probe, out = sys.argv[1:4]
s = open(suite).read()
block = "".join(open(probe).readlines()[1:51])  # 219's lines 2..51: the temporary header, the mock and the fake server
lines = s.split("\n")
assert lines[0] == "/**"
s = "\n".join([lines[0], block.rstrip("\n")] + lines[1:])

def rep(old, new):
    global s
    assert s.count(old) == 1, old[:70]
    s = s.replace(old, new)

rep('    const token = await readLiveTestSecret(context, "test.github.token");',
    '    void context;\n    const token = { revealToTrustedConsumer: () => MADE_UP_GITHUB_TOKEN };')
rep('  beforeAll(async () => {\n    dataDir = ',
    '  let fakeServer: http.Server | null = null;\n  beforeAll(async () => {\n    fakeServer = await startFakeGitHub();\n    dataDir = ')
rep('    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });\n  }, 120_000);',
    '    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });\n'
    '    console.log(`FAKE-GITHUB requests ${JSON.stringify(fakeGitHub.requests)}`);\n'
    '    await new Promise<void>((r) => (fakeServer ? fakeServer.close(() => r()) : r()));\n  }, 120_000);')
open(out, "w").write(s)
print("written", out)
