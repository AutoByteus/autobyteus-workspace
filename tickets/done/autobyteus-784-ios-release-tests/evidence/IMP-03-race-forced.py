"""More forcings of F-2 on the binaries' sources made by race2.py: which makes the OLD server fail the client?

usage: race3.py <worktree> <folder race2.py filled> <new empty folder>
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

worktree, base, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
BODY = 'request.httpBody = Data("{}".utf8)'


def padded(finder, bytes_):
    return finder.replace(BODY, f'request.httpBody = Data("{{}}".utf8) + Data(repeating: 32, count: {bytes_})')


def held(finder, seconds, length=True):
    header = '\n            request.setValue("2", forHTTPHeaderField: "Content-Length")' if length else ""
    return finder.replace(BODY, f"""var input: InputStream?
            var output: OutputStream?
            Stream.getBoundStreams(withBufferSize: 64, inputStream: &input, outputStream: &output)
            request.httpBodyStream = input{header}
            let held = output!
            DispatchQueue.global().asyncAfter(deadline: .now() + {seconds}) {{
                held.open()
                _ = [UInt8]("{{}}".utf8).withUnsafeBufferPointer {{ held.write($0.baseAddress!, maxLength: 2) }}
                held.close()
            }}""")


finder = (base / "old" / "Finder.swift").read_text()
assert finder.count(BODY) == 1
FORCINGS = {
    "body-64KB": padded(finder, 65_536),
    "body-4MB": padded(finder, 4_194_304),
    "held-1ms": held(finder, 0.001),
    "held-20ms": held(finder, 0.02),
}


def build_and_run(case):
    server, forcing = case
    folder = out / f"{server}-{forcing}"
    folder.mkdir()
    files = [path.name for path in (base / server).glob("*.swift")]
    for name in files:
        text = FORCINGS[forcing] if name == "Finder.swift" else (base / server / name).read_text()
        (folder / name).write_text(text)
    built = subprocess.run(["swiftc", "-o", "race", *files], cwd=folder, capture_output=True, text=True)
    if built.returncode != 0:
        return case, "did not build: " + built.stderr[:300]
    return case, folder


CASES = [(server, forcing) for forcing in FORCINGS for server in ("old", "new")]
with ThreadPoolExecutor(max_workers=4) as pool:
    built = list(pool.map(build_and_run, CASES))
for (server, forcing), folder in built:
    if isinstance(folder, str):
        print(f"{server} server, {forcing:10s} -> {folder}")
        continue
    try:
        done = subprocess.run([str(folder / "race"), "200", "8"], capture_output=True, text=True, timeout=45)
        print(f"{server} server, {forcing:10s} -> {done.stdout.strip() or done.stderr.strip()[-200:]}  (exit {done.returncode})", flush=True)
    except subprocess.TimeoutExpired:
        print(f"{server} server, {forcing:10s} -> no result within 45 s", flush=True)
