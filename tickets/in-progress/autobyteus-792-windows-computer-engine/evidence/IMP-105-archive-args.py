"""IR-009: execute the CI wrapper with only a recording Docker double on PATH."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile

if len(sys.argv) > 1:
    # Docker double, no daemon. Never execute the two container payloads.
    args = sys.argv[1:]
    with open('calls', 'a') as log:
        print(json.dumps(args), file=log)
    if args[0] == 'import':
        print('fixture-image')
    elif args[0] == 'run':
        subprocess.run(['/bin/bash', '-n'], input=sys.stdin.buffer.read(), check=True)
        if '--init' in args:
            sys.exit(int(os.environ['DESKTOP_EXIT']))
        print('32768')
    elif args != ['image', 'rm', 'fixture-image']:
        sys.exit(2)
    sys.exit(0)

script = Path('autobyteus-server-ts/docker/wsl/check-archive.sh').resolve(strict=True)
subprocess.run(['/bin/bash', '-n', script], check=True)
with tempfile.TemporaryDirectory() as work:
    root = Path(work)
    for util in ['dirname', 'grep', 'tar', 'mktemp', 'rm']:
        (root / util).symlink_to(shutil.which(util))
    double = root / 'docker'
    double.write_text('#!/bin/bash\nexec "' + sys.executable + '" "' + str(Path(__file__).resolve()) + '" "$@"\n')
    double.chmod(0o700)
    with tarfile.open(root / 'archive.tar.gz', 'w:gz') as archive:
        archive.addfile(tarfile.TarInfo('fixture'))
    for code in (0, 29):
        (root / 'calls').write_text('')
        run = subprocess.run(['/bin/bash', script, 'archive.tar.gz', '1.5.16'], cwd=root,
                             env=dict(os.environ, PATH=work, DESKTOP_EXIT=str(code)), capture_output=True, text=True)
        assert run.returncode == code, (run.returncode, run.stderr)
        assert run.stdout == '32768\n', run.stdout
        load, static, desktop, cleanup = map(json.loads, (root / 'calls').read_text().splitlines())
        assert load == ['import', 'archive.tar.gz'] and cleanup == ['image', 'rm', 'fixture-image']
        mount = 'type=bind,source=' + str(script.parent) + ',target=/archive-check,readonly'
        assert static == ['run','--rm','--network','none','--mount',mount,'-i','fixture-image','/bin/bash','-seu','--','1.5.16']
        print('Static check unchanged; simulated desktop exit', code, 'propagated; size only; image removed.', flush=True)
        print('Desktop argv:', desktop, flush=True)
        assert desktop == ['run','--rm','--init','--network','none','--mount',mount,'--shm-size=256m',
                           '--cap-add','SYS_ADMIN','--security-opt','seccomp=unconfined',
                           '--tmpfs','/home/autobyteus/server-packages:rw,exec,mode=0755,uid=1000,gid=1000',
                           '-i','fixture-image','/bin/bash','-seu'], 'unexpected desktop check profile'
print('PASS: wrapper and both payloads parse; only the networkless desktop check uses the node profile.')
