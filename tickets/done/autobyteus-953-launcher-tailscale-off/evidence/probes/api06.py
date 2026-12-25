"""API-06 (UC-003 / AC-004): the update over an existing node with Tailscale on. The node is made by the installed
launcher of the base commit; the same three commands then run on the base launcher (the control) and on the ticket's
launcher installed over it. Docker, the Tailscale CLI and ifconfig are the tests' fakes.
usage: python3 api06.py <worktree> <base-launcher-dir> <evidence-file>"""
import shutil, subprocess, sys, time
from pathlib import Path
worktree, base_dir, evidence = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
sys.path.insert(0, str(worktree / "scripts/tests"))
from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    fake_docker_environment, published_ports, read_call_records, read_run_arg_records, read_state_value, set_tailscale,
    state_path, write_fake_ifconfig, write_fake_tailscale)

NODE = "autobyteus-server-0"
context = fake_docker_environment(controlled_busy_ports=())
env = context.__enter__()
root = Path(env["FAKE_DOCKER_ROOT"]).parent
fake_bin, published, install_dir = root / "bin", root / "download-branch", root / "install-bin"
log = evidence.open("w")
failures = []

def out(text=""):
    print(text); log.write(text + "\n")

def check(ok, text):
    out(("PASS  " if ok else "FAIL  ") + text)
    ok or failures.append(text)

def runs():
    return read_run_arg_records(env) if (Path(env["FAKE_DOCKER_ROOT"]) / "run-args.nul").exists() else []

def calls():
    return read_call_records(env) if (Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul").exists() else []

def launch(command, label):
    r, c = len(runs()), len(calls())
    done = subprocess.run(command, env=env, capture_output=True, text=True)
    new_runs, verbs = runs()[r:], [" ".join(call[:2]) if call[0] == "volume" else call[0] for call in calls()[c:] if call]
    changing = [v for v in verbs if v in ("run", "rm", "stop", "start", "create", "rename", "kill", "restart", "update") or (v.startswith("volume") and v != "volume inspect")]
    out(f"$ {label}  -> exit {done.returncode}, docker run x{len(new_runs)}, container-changing docker calls: {changing or 'none'}")
    for line in (done.stdout + done.stderr).splitlines():
        if any(key in line for key in ("connects to", "error:", "Only AutoByteus", "Installed AutoByteus")):
            out("    | " + line)
    return done, new_runs, changing

def publish(source):
    shutil.rmtree(published, ignore_errors=True)
    shutil.copytree(source, published)
    env["AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE"] = published.as_uri()

commit = subprocess.run(["git", "-C", str(worktree), "rev-parse", "--short=10", "HEAD"], capture_output=True, text=True).stdout.strip()
out("# API-06: update over a node made by the base launcher, Tailscale on (UC-003 / AC-004, preserved behaviour)")
out(f"# this Mac, bash 3.2; base 6a569d8bd7, new {commit}; fake Docker, Tailscale CLI and ifconfig; script evidence/probes/api06.py; {time.strftime('%Y-%m-%d %H:%M')}")
out("# 100.88.1.2 is the tests' stand-in address. Look for: PASS / FAIL and RESULT.")
check(str(shutil.which("docker", path=env["PATH"])).startswith(str(fake_bin)), "docker resolves to the tests' fake")
write_fake_tailscale(fake_bin / "tailscale"); write_fake_ifconfig(fake_bin / "ifconfig"); set_tailscale(env, on=True)
env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
installed = str(install_dir / "autobyteus-docker")

publish(base_dir)
done, _, _ = launch(["bash", "-c", f"curl -fsSL {published.as_uri()}/autobyteus-docker.sh | bash -s -- install"], "install the base launcher")
check(done.returncode == 0, "base launcher installed")
done, new, _ = launch([installed, "new-container", "--image", "autobyteus/test", "--tag", "v1"], "autobyteus-docker new-container   (base)")
ports = published_ports(new[-1]) if new else []
state_file = state_path(env, NODE)
port = read_state_value(state_file.read_text(), "BACKEND_PORT")
check(done.returncode == 0 and ports == [f"127.0.0.1:{port}:8000", f"100.88.1.2:{port}:8000"], f"the base makes a node on both addresses: {ports}")

def three(which):
    seen = []
    for command in (["access-code", "--name", NODE], ["upgrade", "--all"], ["workspace", "apply", "--name", NODE]):
        done, new, changing = launch([installed, *command], f"autobyteus-docker {' '.join(command)}   ({which})")
        seen.append((command[0], done.returncode, len(new), tuple(changing), [published_ports(run) for run in new],
                     [line for line in done.stdout.splitlines() if "connects to" in line]))
    return seen

base_seen = three("base launcher, the control")
state_before = state_file.read_text()
container = Path(env["FAKE_DOCKER_ROOT"]) / "containers" / NODE
container_before = container.read_bytes()

publish(worktree / "scripts/public/docker")
done, _, _ = launch(["bash", "-c", f"curl -fsSL {published.as_uri()}/autobyteus-docker.sh | bash -s -- install"], "install the ticket's launcher over it")
modules = install_dir / "autobyteus-docker.d" / "bash"
check(done.returncode == 0 and all((modules / p.name).read_bytes() == p.read_bytes() for p in (worktree / "scripts/public/docker/autobyteus-docker.d/bash").glob("*.sh")), "the installed modules are the ticket's")
new_seen = three("ticket's launcher")

check(all(item[1] == 0 for item in new_seen), "the three commands exit 0 on the ticket's launcher")
check(all(item[2] == 0 for item in new_seen), "none of them runs a container: the update recreates nothing")
check(all(not item[3] for item in new_seen), "no run, rm, stop, start call, and no volume call but `volume inspect` (a read)")
check(any("100.88.1.2" in line for line in new_seen[0][5]), "the access code carries the Tailscale address")
check([item[:5] for item in new_seen] == [item[:5] for item in base_seen], "exit codes and Docker changes are those of the base launcher")
check(new_seen[0][5] == base_seen[0][5], "the access code's address line is the base's")
check(container.read_bytes() == container_before, "the container is the same one")
saved = lambda text: [line for line in text.splitlines() if not line.startswith("UPDATED_AT=")]
check(saved(state_file.read_text()) == saved(state_before), "the saved node state is unchanged (but for its UPDATED_AT time)")
context.__exit__(None, None, None)
out("RESULT " + ("all checks passed" if not failures else f"{len(failures)} failed"))
sys.exit(1 if failures else 0)
