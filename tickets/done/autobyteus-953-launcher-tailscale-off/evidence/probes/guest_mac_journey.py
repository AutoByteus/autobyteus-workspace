"""API-16: the launcher on macOS with a real Tailscale client on a real utun interface, real ifconfig and the system's
bash 3.2 (a throwaway VM). Only Docker is the tests' fake, refusing a missing address in Docker Desktop's words."""
import os, subprocess, sys, time
from pathlib import Path
LAB = Path.home() / "lab"
sys.path.insert(0, str(LAB / "head/scripts/tests"))
from test_public_docker_launcher_shared_workspace import fake_docker_environment, published_ports, read_run_arg_records, state_path, read_state_value  # noqa: E402

HEAD = str(LAB / "head/scripts/public/docker/autobyteus-docker.sh")
BASE = str(LAB / "base/scripts/public/docker/autobyteus-docker.sh")
ADDR = "100.64.0.1"
TAILSCALE = "/opt/homebrew/bin/tailscale"
failures = []

def check(ok, text):
    print(("PASS  " if ok else "FAIL  ") + text)
    ok or failures.append(text)

def sh(*args):
    done = subprocess.run(args, capture_output=True, text=True)
    return done.returncode, done.stdout.strip()

def interface_lines():
    return [line.strip() for line in sh("/sbin/ifconfig")[1].splitlines() if f"inet {ADDR} " in line]

def tailscale(env, on):
    if bool(interface_lines()) != on:
        subprocess.run(["sudo", TAILSCALE, "up" if on else "down"], check=True, capture_output=True)
    for _ in range(60):
        if bool(interface_lines()) == on:
            break
        time.sleep(0.25)
    code, answer = sh(TAILSCALE, "ip", "-4")
    status = sh(TAILSCALE, "status")[1].splitlines()[:1]
    print(f"--- tailscale {'up' if on else 'down'}: `tailscale ip -4` -> {answer!r} exit {code}; `status` first line: {status}; ifconfig lines with it: {interface_lines()}")
    check(code == 0 and answer == ADDR and bool(interface_lines()) == on, "the real client and interfaces are in that state")
    if on:
        env.pop("FAKE_DOCKER_MISSING_ADDRESS", None)
    else:
        env["FAKE_DOCKER_MISSING_ADDRESS"] = ADDR

def records(env):
    return read_run_arg_records(env) if (Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul").exists() else []

def launch(env, launcher, *args):
    before = len(records(env))
    done = subprocess.run([launcher, *args], env=env, capture_output=True, text=True)
    new = records(env)[before:]
    print(f"$ autobyteus-docker ({'new' if launcher == HEAD else 'base'}) {' '.join(args)}  -> exit {done.returncode}, docker run x{len(new)}")
    for run in new:
        print("    published: " + "  ".join(published_ports(run)) + "   node: " + run[run.index("--name") + 1])
    for line in (done.stdout + done.stderr).splitlines():
        if any(key in line for key in ("connects to", "error:", "retrying", "Only AutoByteus", "no container now", "does not have the address")):
            print("    | " + line)
    return done, new

def environment():
    context = fake_docker_environment(controlled_busy_ports=())
    env = context.__enter__()
    fake_bin = Path(env["PATH"].split(":", 1)[0])
    for double in ("tailscale", "ifconfig"):
        (fake_bin / double).unlink(missing_ok=True)
    env.pop("FAKE_TAILSCALE_IP", None); env.pop("FAKE_INTERFACE_ADDRESSES", None)
    return context, env

def volumes(run):
    return [run[i + 1] for i, a in enumerate(run) if a == "-v"]

NEW = ("new-container", "--image", "autobyteus/test", "--tag", "v1")
N0 = "autobyteus-server-0"

context, env = environment()
tools = subprocess.run(["bash", "-c", "command -v tailscale; command -v ifconfig; command -v ip || echo 'ip: absent'; command -v docker; bash --version | head -1"], env=env, capture_output=True, text=True).stdout.split("\n")
print("tools the launcher sees: " + " | ".join(t for t in tools if t))
check(tools[0] == TAILSCALE and tools[1] == "/sbin/ifconfig" and "autobyteus-launcher-test-" in tools[3] and "version 3.2" in tools[-2], "real tailscale and ifconfig, the fake docker, bash 3.2")

print("\n== the premise: the launcher before the fix, Tailscale off ==")
tailscale(env, False)
done, runs = launch(env, BASE, *NEW)
check(done.returncode != 0 and len(runs) >= 1 and any(p.startswith(ADDR + ":") for p in published_ports(runs[0])),
      "base launcher publishes the address the computer does not have, and fails")
context.__exit__(None, None, None)

print("\n== Tailscale on: a node the base launcher made, then the new launcher over it ==")
context, env = environment()
tailscale(env, True)
done, runs = launch(env, BASE, *NEW)
port = read_state_value(state_path(env, N0).read_text(), "BACKEND_PORT")
both = [f"127.0.0.1:{port}:8000", f"{ADDR}:{port}:8000"]
check(done.returncode == 0 and len(runs) == 1 and published_ports(runs[-1]) == both, "base, on: both addresses")
created = volumes(runs[-1])
for command in (("access-code", "--name", N0), ("upgrade", "--all"), ("workspace", "apply", "--name", N0)):
    done, runs = launch(env, HEAD, *command)
    check(done.returncode == 0 and not runs, f"new, on: {command[0]} recreates nothing")
    if command[0] == "access-code":
        check(f"It connects to {ADDR}:{port}." in done.stdout, "new, on: the code carries the Tailscale address (computer_has_address is true on utun)")

print("\n== the new launcher, off -> on, and a node made while on ==")
tailscale(env, False)
done, runs = launch(env, HEAD, "access-code", "--name", N0)
check(done.returncode == 0 and len(runs) == 1 and published_ports(runs[-1]) == both[:1], "off: access-code recreates the node on this computer only, same port, one run")
check(bool(runs) and volumes(runs[-1]) == created, "off: the same named volumes")
check(f"It connects to 127.0.0.1:{port}." in done.stdout and "Only AutoByteus on this computer can use it" in done.stdout, "off: the code connects to 127.0.0.1 and says so")
tailscale(env, True)
done, runs = launch(env, HEAD, "upgrade", "--all")
check(done.returncode == 0 and [published_ports(r) for r in runs] == [both], "on again: upgrade --all publishes both addresses, same port")
done, runs = launch(env, HEAD, *NEW)
check(done.returncode == 0 and len(runs) == 1 and len(published_ports(runs[-1])) == 2 and published_ports(runs[-1])[1].startswith(ADDR + ":"), "on: a new node is published on both addresses")
context.__exit__(None, None, None)
print("\nRESULT " + ("all checks passed" if not failures else f"{len(failures)} failed: {failures}"))
sys.exit(1 if failures else 0)
