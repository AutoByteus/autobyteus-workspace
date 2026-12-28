"""Breaks each part of SR-015's change in turn, runs the extension's tests, and restores the file."""
import os, pathlib, signal, subprocess, sys
repo = pathlib.Path(sys.argv[1])
logs = pathlib.Path(sys.argv[2])
server = 'shared-file-system/server/index.mjs'
page = 'shared-file-system/ui/page.js'
mutations = [
    ('a folder that stays stops drop', server, ".catch((error) => ctx.log(`The empty folder stays: ${words(error)}`))", ''),
    ('not taken up again', server, 'if (c.record && !c.record.ended && live.get(key) === c) takeUp(ctx, c)', ''),
    ('taken up though turned off', server, ' && live.get(key) === c) takeUp', ') takeUp'),
    ('the stream stays at take up', server, '    c.stream?.end()\n    c.stream = null\n    void keep', '    void keep'),
    ('a refused mount not marked', server, "error.notAllowed = /Operation not permitted/.test(result.stderr)", 'error.notAllowed = false'),
    ('a refused mount not remembered', server, 'if (refused && !signal.aborted) await remember(ctx, c).catch((again) => ctx.log(words(again)))', ''),
    ('refusal forgotten at the stream', server, "if (c.refusal !== 'notAllowedHere') c.refusal = null", 'c.refusal = null'),
    ('a log line at each try', server, "if (!(refused && c.refusal === 'notAllowedHere')) ctx.log", 'ctx.log'),
    ('the old loop releases', server, 'if (c.abort.signal === signal) await release(c)', 'await release(c)'),
    ('the old loop handles its late error', server, 'if (c.abort.signal !== signal) return\n', '\n'),
    ('a record error leaves the loop', server, 'await remember(ctx, c).catch((again) => ctx.log(words(again)))', 'await remember(ctx, c)'),
    ('a mount judged by its name only', server, 'return (await mountPoints()).get(entry(name)) === source', 'return mounted(name)'),
    ('page: no button beside Connecting', page, "spinning('connecting') + (row.used && !ownConnect ? disconnect : '')", "spinning('connecting')"),
    ('page: button during own Connect', page, 'row.used && !ownConnect ? disconnect', 'row.used ? disconnect'),
]
for index, (name, file, old, new) in enumerate(mutations, 1):
    path = repo / file
    kept = path.read_text()
    assert kept.count(old) == 1, (name, kept.count(old))
    log = logs / f'mutation-{index:02}.log'
    try:
        path.write_text(kept.replace(old, new))
        with log.open('w') as out:
            run = subprocess.Popen(['node', '--test', '--test-timeout=90000', 'tests/shared-file-system.test.mjs'],
                                   cwd=repo, stdout=out, stderr=subprocess.STDOUT, start_new_session=True)
            try:
                code = run.wait(timeout=120)
            except subprocess.TimeoutExpired:
                code = 'did not exit'
            finally:
                try:
                    os.killpg(run.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                run.wait()
    finally:
        path.write_text(kept)
    failed = [line.split(' - ', 1)[1] for line in log.read_text().splitlines()
              if line.startswith('not ok ') and not line.endswith('.test.mjs')]
    verdict = 'CAUGHT' if failed or code != 0 else 'NOT CAUGHT'
    print(f'{index:2} {verdict} [{code}] {name}', flush=True)
    for test in failed:
        print(f'       - {test}', flush=True)
