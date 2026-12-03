# Probe only (scratch clone): a test-side candidate: save again until `dev` reports the change, instead of one edit at "ready".
import sys
p = sys.argv[1] + '/autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs'
s = open(p, encoding='utf-8').read()
def sub(old, new, count=1):
    global s
    assert s.count(old) == count, (old, s.count(old))
    s = s.replace(old, new)
sub("const assertNoStackTrace = (result) => {", """const editUntilNoticed = async (file, output) => {
  const deadline = Date.now() + 30_000;
  while (!output().includes('Application source changed')) {
    assert.ok(Date.now() < deadline, `dev never noticed an edit (${output()})`);
    await fs.appendFile(file, '\\n// edited\\n');
    for (let waited = 0; waited < 500 && !output().includes('Application source changed'); waited += 50) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
};

const assertNoStackTrace = (result) => {""")
sub("""  const appSource = path.join(project, 'src/frontend/app.ts');
  await fs.appendFile(appSource, '\\n// edited\\n');
""", """  await editUntilNoticed(path.join(project, 'src/frontend/app.ts'), output);
""")
sub("""  await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\\n// edited\\n');
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a new host""", """  await editUntilNoticed(path.join(project, 'src/frontend/app.ts'), output);
  await waitUntil(async () => (await readEngineLog(fake.logPath)).filter((line) => line.startsWith('start')).length === 2, `a new host""")
sub("""      await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\\n// edited\\n');
""", """      await editUntilNoticed(path.join(project, 'src/frontend/app.ts'), output);
""")
open(p, 'w', encoding='utf-8').write(s)
