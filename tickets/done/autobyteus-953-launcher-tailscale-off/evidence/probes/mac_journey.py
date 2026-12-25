"""API-07, API-05, API-10 on this Mac: its real Tailscale CLI (switched off by its owner; only read) and real ifconfig,
the installed launcher of the base commit and then of the ticket, Docker replaced by the tests' fake. No real address is
printed. usage: python3 mac_journey.py <worktree> <base-launcher-dir> <evidence-dir>"""
import os, shutil, subprocess, sys, time
from pathlib import Path
worktree, base_dir, evidence = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
sys.path.insert(0, str(worktree / "scripts/tests"))
from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    fake_docker_environment, published_ports, read_run_arg_records, read_state_value, set_tailscale, state_path, write_fake_ifconfig, write_fake_tailscale)

NODE = "autobyteus-server-0"
context = fake_docker_environment(controlled_busy_ports=())
env = context.__enter__()
root = Path(env["FAKE_DOCKER_ROOT"]).parent
fake_bin = root / "bin"
published, install_dir = root / "download-branch", root / "install-bin"
secrets = {}
log = None
failures = {}
case = ""

def redact(text):
    for value, name in secrets.items():
        text = text.replace(value, name)
    return text

def out(text=""):
    line = redact(str(text))
    print(line); log.write(line + "\n"); log.flush()

def check(ok, text):
    out(("PASS  " if ok else "FAIL  ") + text)
    ok or failures.setdefault(case, []).append(text)

def open_case(name, filename, title):
    global log, case
    case = name
    log = open(evidence / filename, "w")
    commit = subprocess.run(["git", "-C", str(worktree), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    out(f"# {name}: {title}")
    out(f"# this Mac (macOS {subprocess.run(['sw_vers', '-productVersion'], capture_output=True, text=True).stdout.strip()}), bash 3.2; new launcher {commit}, base 6a569d8bd7; fake Docker; script evidence/probes/mac_journey.py; {time.strftime('%Y-%m-%d %H:%M')}")
    out("# real addresses are replaced by <...>")

def records():
    return read_run_arg_records(env) if (Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul").exists() else []

def launch(command, label):
    before = len(records())
    done = subprocess.run(command, env=env, capture_output=True, text=True)
    new = records()[before:]
    out(f"$ {label}  -> exit {done.returncode}, docker run x{len(new)}")
    for run in new:
        out("    published: " + "  ".join(published_ports(run)))
    for line in (done.stdout + done.stderr).splitlines():
        if any(key in line for key in ("connects to", "error:", "retrying", "Only AutoByteus", "no container now", "does not have", "newer AutoByteus", "Installed AutoByteus")):
            out("    | " + line)
    return done, new

def doubles(on):
    """True: the tests' Tailscale and ifconfig doubles (Tailscale on). False: this Mac's own, read only."""
    if on:
        write_fake_tailscale(fake_bin / "tailscale"); write_fake_ifconfig(fake_bin / "ifconfig"); set_tailscale(env, on=True)
    else:
        for name in ("tailscale", "ifconfig"):
            (fake_bin / name).unlink(missing_ok=True)
        env.pop("FAKE_TAILSCALE_IP", None); env.pop("FAKE_INTERFACE_ADDRESSES", None)

def volumes(run):
    return [run[i + 1] for i, a in enumerate(run) if a == "-v"]

def publish(source):
    shutil.rmtree(published, ignore_errors=True)
    shutil.copytree(source, published)

# ---- API-07: this computer's real boundary ----
open_case("API-07", "API-07-this-mac-real-tailscale-off.log", "the address check on the computer where the failure happened, Tailscale switched off")
doubles(False)
shell = lambda script: subprocess.run(["bash", "-c", script], env=env, capture_output=True, text=True)
cli = shell('command -v tailscale || echo /Applications/Tailscale.app/Contents/MacOS/Tailscale').stdout.strip()
answer = subprocess.run([cli, "ip", "-4"], env=env, capture_output=True, text=True)
address = answer.stdout.split("\n")[0].strip()
if not address.startswith("100."):
    out(f"the CLI answered no address in this environment (exit {answer.returncode}); nothing to prove here"); sys.exit(3)
secrets[address] = "<this-mac-tailscale-address>"
status = subprocess.run([cli, "status"], env=env, capture_output=True, text=True)
stopped = "stopped" in (status.stdout + status.stderr).lower()
holders = subprocess.run(["ifconfig"], capture_output=True, text=True).stdout.count(f"inet {address} ")
out(f"real CLI: `tailscale status` says stopped: {stopped}; `tailscale ip -4` exit {answer.returncode}, answer {address}; interfaces holding it: {holders}")
check(stopped and answer.returncode == 0 and holders == 0, "the reported condition: Tailscale off, the CLI still names the address, no interface has it")
source = f"set -euo pipefail; source '{worktree}/scripts/public/docker/autobyteus-docker.d/bash/container-config.sh'; "
printed = shell(source + "host_tailscale_address")
check(printed.returncode == 0 and printed.stdout == "", f"the launcher's host_tailscale_address prints nothing (exit {printed.returncode})")
lan = shell("ifconfig | awk '$1==\"inet\" && $2!=\"127.0.0.1\" {print $2; exit}'").stdout.strip()
if lan:
    secrets[lan] = "<this-mac-network-address>"
    check(shell(source + f"computer_has_address {lan}").returncode == 0, "computer_has_address: an address this Mac has, in real ifconfig output -> true")
    check(shell(source + f"computer_has_address {lan[:-1] if not lan[-2] == '.' else lan + '0'}").returncode != 0, "computer_has_address: an address that only begins like it -> false")
env["FAKE_DOCKER_MISSING_ADDRESS"] = address  # Docker Desktop refuses it (P-2)

# ---- API-05 first half: the reported failure, with the installed launcher of the base ----
publish(base_dir)
env["AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE"] = published.as_uri()
env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
installed = str(install_dir / "autobyteus-docker")
install_command = f"curl -fsSL {published.as_uri()}/autobyteus-docker.sh | bash -s -- install"
open_case("API-05", "API-05-reported-journey.log", "the reported node: made with Tailscale on, fails with it off on the old launcher, starts again on the new one")
done, _ = launch(["bash", "-c", install_command], "install the launcher of the base commit")
check(done.returncode == 0, "base launcher installed")
doubles(True)
env.pop("FAKE_DOCKER_MISSING_ADDRESS")
done, runs = launch([installed, "new-container", "--image", "autobyteus/test", "--tag", "v1"], "autobyteus-docker new-container   (Tailscale on, stand-in)")
created = volumes(runs[-1]); port = read_state_value(state_path(env, NODE).read_text(), "BACKEND_PORT")
check(done.returncode == 0 and len(published_ports(runs[-1])) == 2, f"a node published on both addresses, port {port}")
doubles(False)
env["FAKE_DOCKER_MISSING_ADDRESS"] = address
container = Path(env["FAKE_DOCKER_ROOT"]) / "containers" / NODE
done, runs = launch([installed, "access-code", "--name", NODE], "autobyteus-docker access-code   (Tailscale off, this Mac's own)")
check(done.returncode != 0 and len(runs) == 5 and not container.exists(), "the reported failure: five refused runs, no container left")

# ---- API-10: the installed launcher learns of the fix and is reinstalled ----
publish(worktree / "scripts/public/docker")
open_case_log_05 = log.name
open_case("API-10", "API-10-installed-launcher-reinstall.log", "the installed launcher of the previous revision gets the notice; the printed command installs the fix")
done, _ = launch([installed, "status"], "autobyteus-docker status   (installed launcher, revision 2)")
notice = next((line for line in done.stdout.splitlines() if "newer AutoByteus" in line), "")
check("(revision 3; this one is 2)" in notice and "Reinstall it: " in notice, "the notice names revision 3 and the install command")
printed_command = notice.split("Reinstall it: ", 1)[-1]
check(printed_command == install_command, "the printed command is the install line")
done, _ = launch(["bash", "-c", printed_command], "the printed command")
modules = install_dir / "autobyteus-docker.d" / "bash"
same = all((modules / p.name).read_bytes() == p.read_bytes() for p in (worktree / "scripts/public/docker/autobyteus-docker.d/bash").glob("*.sh"))
check(done.returncode == 0 and same, "the installed modules are now the ticket's, file for file")
done, runs = launch([installed, "status"], "autobyteus-docker status   (reinstalled)")
check("newer AutoByteus" not in done.stdout, "no notice any more")
api10_log = log

# ---- API-05 second half: the same node on the reinstalled launcher ----
log = open(open_case_log_05, "a"); case = "API-05"
done, runs = launch([installed, "access-code", "--name", NODE], "autobyteus-docker access-code   (reinstalled, Tailscale still off)")
check(done.returncode == 0 and len(runs) == 1 and published_ports(runs[-1]) == [f"127.0.0.1:{port}:8000"], f"one run, on this computer only, on its saved port {port}")
check(bool(runs) and volumes(runs[-1]) == created, "with the same named volumes")
check("It connects to 127.0.0.1:" in done.stdout and container.exists(), "the node runs and the code connects to 127.0.0.1")
done, runs = launch([installed, "upgrade", "--all"], "autobyteus-docker upgrade --all   (nothing changed)")
check(done.returncode == 0 and len(runs) == 0, "a second command recreates nothing")
done, runs = launch([installed, "new-container", "--image", "autobyteus/test", "--tag", "v1"], "autobyteus-docker new-container   (Tailscale off)")
case = "API-07"; log = open(evidence / "API-07-this-mac-real-tailscale-off.log", "a")
out("$ (from the reinstalled launcher) autobyteus-docker new-container with this Mac's Tailscale off")
for run in runs:
    out("    published: " + "  ".join(published_ports(run)))
check(done.returncode == 0 and len(runs) == 1 and len(published_ports(runs[0])) == 1 and published_ports(runs[0])[0].startswith("127.0.0.1:"), "new-container: one run, published on this computer only")

context.__exit__(None, None, None)
for name, filename in (("API-07", "API-07-this-mac-real-tailscale-off.log"), ("API-05", "API-05-reported-journey.log"), ("API-10", "API-10-installed-launcher-reinstall.log")):
    log = open(evidence / filename, "a")
    out(f"RESULT {name}: " + ("all checks passed" if name not in failures else f"{len(failures[name])} failed"))
sys.exit(1 if failures else 0)
