"""API-08: the launcher on a real Linux computer with a real Tailscale client. Only Docker is the tests' fake; when
Tailscale is off the fake refuses the address in the words the real Linux engine used (API-09)."""
import subprocess, sys, time
from pathlib import Path
sys.path.insert(0, "/tmp/head/scripts/tests")
from test_public_docker_launcher_shared_workspace import fake_docker_environment, published_ports, read_run_arg_records  # noqa: E402

HEAD = "/tmp/head/scripts/public/docker/autobyteus-docker.sh"
BASE = "/tmp/base/scripts/public/docker/autobyteus-docker.sh"
ADDR = "100.64.0.1"
# The engine's own words as captured in API-09 (the fake adds "docker: Error response from daemon: ").
REFUSAL = ("failed to set up container networking: driver failed programming external connectivity on endpoint "
           "autobyteus-server-0 (988ba3345b6ca229a77db6872dd7c7cc9503228ea4b5e700be359c5a58132e5f): failed to bind host "
           "port 100.64.0.1:8001/tcp: cannot assign requested address\n\nRun 'docker run --help' for more information")
failures = []

def check(ok, text):
    print(("PASS  " if ok else "FAIL  ") + text)
    ok or failures.append(text)

def sh(*args):
    done = subprocess.run(args, capture_output=True, text=True)
    return done.returncode, done.stdout.strip()

def has_address():
    return f"inet {ADDR}/" in sh("ip", "-4", "addr", "show")[1]

def tailscale(env, on):
    if has_address() != on:  # `tailscale up` while up refuses without repeating its flags
        subprocess.run(["sudo", "tailscale", "up" if on else "down"], check=True, capture_output=True)
    for _ in range(40):
        if has_address() == on:
            break
        time.sleep(0.25)
    code, answer = sh("tailscale", "ip", "-4")
    print(f"--- tailscale {'up' if on else 'down'}: `tailscale ip -4` -> {answer!r} exit {code}; an interface has it: {has_address()}")
    check(code == 0 and answer == ADDR and has_address() == on, "the real client and interfaces are in that state")
    if on:
        env.pop("FAKE_DOCKER_MISSING_ADDRESS", None)
    else:
        env["FAKE_DOCKER_MISSING_ADDRESS"] = ADDR
        env["FAKE_DOCKER_MISSING_ADDRESS_ERROR"] = REFUSAL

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

def records(env):
    return read_run_arg_records(env) if (Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul").exists() else []

def environment():
    context = fake_docker_environment()
    env = context.__enter__()
    fake_bin = Path(env["PATH"].split(":", 1)[0])
    for double in ("tailscale", "ifconfig"):
        (fake_bin / double).unlink()
    return context, env

def volumes(run):
    return [run[i + 1] for i, a in enumerate(run) if a == "-v"]

NEW = ("new-container", "--image", "autobyteus/test", "--tag", "v1")
N0, N1 = "autobyteus-server-0", "autobyteus-server-1"

print("tools: tailscale=" + sh("bash", "-c", "command -v tailscale")[1] + " ip=" + sh("bash", "-c", "command -v ip")[1]
      + " ifconfig=" + (sh("bash", "-c", "command -v ifconfig")[1] or "absent"))

print("\n== the premise: the launcher before the fix, Tailscale off ==")
context, env = environment()
tailscale(env, False)
done, runs = launch(env, BASE, *NEW)
check(done.returncode != 0 and len(runs) >= 1 and any(p.startswith(ADDR + ":") for p in published_ports(runs[0])),
      "base launcher publishes the address the computer does not have, and fails")
context.__exit__(None, None, None)

print("\n== the new launcher, on -> off -> on ==")
context, env = environment()
tailscale(env, True)
done, runs = launch(env, HEAD, *NEW)
both = published_ports(runs[-1])
check(done.returncode == 0 and len(runs) == 1 and both == ["127.0.0.1:8001:8000", f"{ADDR}:8001:8000"], "on: published on this computer and the Tailscale address")
check(f"It connects to {ADDR}:8001." in done.stdout, "on: the code carries the Tailscale address")
created = volumes(runs[-1])
functions = "set -euo pipefail; source /tmp/head/scripts/public/docker/autobyteus-docker.d/bash/container-config.sh; "
check(sh("bash", "-c", functions + f"computer_has_address {ADDR}")[0] == 0, "computer_has_address: the address on tailscale0 -> true")
check(sh("bash", "-c", functions + f"computer_has_address {ADDR}0")[0] != 0, "computer_has_address: 100.64.0.10 (begins like it) -> false")

tailscale(env, False)
done, runs = launch(env, HEAD, "access-code", "--name", N0)
check(done.returncode == 0 and len(runs) == 1 and published_ports(runs[-1]) == ["127.0.0.1:8001:8000"], "off: access-code recreates the node on this computer only, same port, one run")
check(volumes(runs[-1]) == created, "off: the same named volumes")
check("It connects to 127.0.0.1:8001." in done.stdout and "Only AutoByteus on this computer can use it" in done.stdout, "off: the code connects to 127.0.0.1 and says so")

done, runs = launch(env, HEAD, *NEW)
check(done.returncode == 0 and len(runs) == 1 and runs[-1][runs[-1].index("--name") + 1] == N1 and published_ports(runs[-1]) == ["127.0.0.1:8002:8000"], "off: a second new node, on this computer only")

tailscale(env, True)
done, runs = launch(env, HEAD, "upgrade", "--all")
check(done.returncode == 0 and [published_ports(r) for r in runs] == [["127.0.0.1:8001:8000", f"{ADDR}:8001:8000"], ["127.0.0.1:8002:8000", f"{ADDR}:8002:8000"]], "on again: upgrade --all publishes both nodes on both addresses, each on its port")

tailscale(env, False)
done, runs = launch(env, HEAD, "upgrade", "--all")
check(done.returncode == 0 and [published_ports(r) for r in runs] == [["127.0.0.1:8001:8000"], ["127.0.0.1:8002:8000"]], "off: upgrade --all recreates both nodes on this computer only")

print("\n== API-09: the check passes and Docker still refuses, in the real engine's words ==")
context, env = environment()
tailscale(env, True)
env["FAKE_DOCKER_MISSING_ADDRESS"] = ADDR
env["FAKE_DOCKER_MISSING_ADDRESS_ERROR"] = REFUSAL
done, runs = launch(env, HEAD, *NEW)
check(done.returncode != 0 and len(runs) == 1 and "retrying with fresh ports" not in done.stdout, "one docker run, no retry, exit not 0")
check("cannot assign requested address" in done.stderr
      and "This computer does not have the address the node should be published on" in done.stderr
      and done.stderr.rstrip().endswith("autobyteus-server-0 has no container now. Its named volumes are kept: run the same command again to start it."),
      "the error holds Docker's text, the cause and the kept volumes")
print("--- the whole error as printed:\n" + done.stderr.rstrip())
env.pop("FAKE_DOCKER_MISSING_ADDRESS")
done, runs = launch(env, HEAD, *NEW)
check(done.returncode == 0 and len(runs) == 1, "the same command then starts the node")
tailscale(env, True)
context.__exit__(None, None, None)
print("\nRESULT " + ("all checks passed" if not failures else f"{len(failures)} failed: {failures}"))
sys.exit(1 if failures else 0)
