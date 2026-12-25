"""`vpn` (autobyteus-945): the VPN of a node on a computer without a window. The launcher publishes the VPN's UDP
port on the node's container, finds a taken port before it touches that container, asks the node's local control socket
"vpn-start" until the VPN runs, and prints the join code, the access code and the port to allow.

Run: python3 -m unittest scripts/tests/test_public_docker_launcher_vpn.py -v
Uses the fake Docker of test_public_docker_launcher_shared_workspace.py, and the launcher's own in-container client
with a real `node` against a real Unix socket. No Docker daemon, network or user node. The PowerShell twin runs the
main cases against the same fake Docker when `pwsh` is installed (skipped otherwise); its client is compared with the
bash launcher's in every run.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    BASH_MODULE_DIR, POWERSHELL_LAUNCHER, POWERSHELL_MODULE_DIR, assert_no_volume_or_prune_calls, fake_docker_environment, published_ports,
    read_call_records, read_call_records_or_empty, read_run_arg_records, read_state_value, run_launcher,
    run_launcher_unchecked, state_path,
)

NODE = "autobyteus-server-0"
IMAGE = ("--image", "autobyteus/test", "--tag", "v1")
TAKEN = ("UDP port {port} is already used on this computer. Quit the program that uses it and run this again, or choose "
         "another port with vpn --port <port>.")
ALLOW = "Allow UDP port {port} in your provider's firewall."
EXPIRES = "2026-11-08T10:30:00.000Z"


def state_text(env: dict, node: str = NODE) -> str:
    return state_path(env, node).read_text(encoding="utf-8")


def vpn_requests(env: dict) -> list:
    """What the launcher asked the node: (node, port, address), one per attempt."""
    path = Path(env["FAKE_DOCKER_ROOT"]) / "vpn-requests"
    return [tuple(line.split("|")) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []


def node_answers(env: dict, *lines: str) -> None:
    path = Path(env["FAKE_DOCKER_ROOT"]).parent / "vpn-answers"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    env["FAKE_VPN_ANSWERS"] = str(path)


def stop_container(env: dict, node: str = NODE) -> None:
    folder = Path(env["FAKE_DOCKER_ROOT"]) / "stopped"
    folder.mkdir(exist_ok=True)
    (folder / node).write_text("", encoding="utf-8")


def calls_that_change(env: dict) -> list:
    """Calls that create, start, stop or remove a container; the port check's throwaway `run --rm` is not one."""
    return [record for record in read_call_records_or_empty(env)
            if record[0] in ("start", "stop", "rm") or (record[0] == "run" and record[1] != "--rm")]


def port_checks(env: dict) -> list:
    return [record for record in read_call_records_or_empty(env) if record[:2] == ["run", "--rm"]]


def fake_hostname(env: dict, script: str) -> None:
    """The computer's `hostname` as the launcher finds it: first on PATH, beside the fake `docker`."""
    path = Path(env["FAKE_DOCKER_ROOT"]).parent / "bin" / "hostname"
    path.write_text(f"#!/bin/sh\n{script}\n", encoding="utf-8")
    path.chmod(0o755)


def container_names(args: list) -> list:
    return [args[i + 1] for i, arg in enumerate(args) if arg == "--hostname"]


class PublicDockerLauncherVpnTest(unittest.TestCase):
    def test_on_a_clean_computer_vpn_makes_a_node_and_prints_both_codes_and_the_port(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            result = run_launcher(env, "vpn", *IMAGE)

            lines = result.stdout.splitlines()
            join = lines.index(f"Join code for {NODE}: abvpn_fake-{NODE}")
            access = next(i for i, line in enumerate(lines) if line.startswith(f"Access code for {NODE}: abps_fake-{NODE}"))
            self.assertLess(join, access)
            self.assertEqual(ALLOW.format(port=51820), lines[-1])
            self.assertIn('paste this join code under "Join a VPN you already started"', result.stdout)
            self.assertIn(f"Valid once, until {EXPIRES}.", result.stdout)
            self.assertNotIn("Backend:", result.stdout)

            run = read_run_arg_records(env)
            self.assertEqual(1, len(run))
            self.assertEqual(["127.0.0.1:8001:8000", "51820:51820/udp"], published_ports(run[0]))
            check = ["run", "--rm", "-p", "51820:51820/udp", "--entrypoint", "true", "autobyteus/test:v1"]
            calls = read_call_records(env)
            self.assertEqual([check], port_checks(env))
            self.assertLess(calls.index(check), next(i for i, c in enumerate(calls) if c[:2] == ["run", "-d"]))
            self.assertEqual("51820", read_state_value(state_text(env), "VPN_PORT"))
            self.assertEqual([(NODE, "", "")], vpn_requests(env))  # nothing chosen: the node keeps its own
            for path in Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]).rglob("*"):
                if path.is_file():
                    self.assertNotIn("abvpn_", path.read_text(encoding="utf-8", errors="ignore"))

    def test_vpn_recreates_the_only_node_once_to_publish_the_port_and_keeps_it(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", *IMAGE)
            self.assertNotIn("VPN_PORT", state_text(env))

            run_launcher(env, "vpn")
            self.assertEqual(2, len(read_run_arg_records(env)))
            self.assertEqual("8001", read_state_value(state_text(env), "BACKEND_PORT"))
            checks = len(port_checks(env))

            again = run_launcher(env, "vpn")
            self.assertIn(f"Join code for {NODE}: ", again.stdout)
            run_launcher(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            upgraded = read_run_arg_records(env)[-1]
            self.assertIn("51820:51820/udp", published_ports(upgraded))
            self.assertIn("autobyteus/test:v2", upgraded)
            self.assertEqual(3, len(read_run_arg_records(env)))
            self.assertEqual(checks, len(port_checks(env)))  # a running container that publishes the port holds it
            assert_no_volume_or_prune_calls(self, env)

    def test_a_node_without_vpn_is_not_touched_by_the_port_check(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", *IMAGE)
            run_launcher(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            self.assertEqual([], port_checks(env))
            for record in read_run_arg_records(env):
                self.assertFalse(any(port.endswith("/udp") for port in published_ports(record)), record)
                self.assertEqual([], container_names(record))

    def test_the_vpn_server_carries_the_computers_name_and_a_rename_remakes_nothing(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            fake_hostname(env, "echo cloud-box")
            run_launcher(env, "vpn", *IMAGE)
            self.assertEqual(["cloud-box"], container_names(read_run_arg_records(env)[-1]))

            fake_hostname(env, "echo renamed-box")
            run_launcher(env, "vpn")
            self.assertEqual(1, len(read_run_arg_records(env)))  # the name is not part of the configuration

            run_launcher(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            self.assertEqual(["renamed-box"], container_names(read_run_arg_records(env)[-1]))

    def test_without_a_usable_computer_name_the_server_carries_the_nodes(self) -> None:
        for script in ("exit 1", "echo localhost", "echo"):
            with self.subTest(script=script), fake_docker_environment(controlled_busy_ports=()) as env:
                fake_hostname(env, script)
                run_launcher(env, "vpn", *IMAGE)
                self.assertEqual([NODE], container_names(read_run_arg_records(env)[-1]))

    def test_with_several_nodes_vpn_lists_them_and_stops(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", *IMAGE)
            run_launcher(env, "new-container", *IMAGE)
            before = calls_that_change(env)

            result = run_launcher_unchecked(env, "vpn")

            self.assertNotEqual(0, result.returncode)
            self.assertIn("More than one node is here. Choose one with vpn --name <node>:", result.stderr)
            self.assertIn("\n  autobyteus-server-0\n  autobyteus-server-1", result.stderr)
            self.assertEqual(before, calls_that_change(env))

            run_launcher(env, "vpn", "--name", "autobyteus-server-1")
            self.assertEqual("51820", read_state_value(state_text(env, "autobyteus-server-1"), "VPN_PORT"))
            self.assertNotIn("VPN_PORT", state_text(env, NODE))

            unknown = run_launcher_unchecked(env, "vpn", "--name", "nowhere")
            self.assertNotEqual(0, unknown.returncode)
            self.assertIn("No managed Docker node found for nowhere.", unknown.stderr)

    def test_a_taken_port_is_refused_before_anything_changes(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", *IMAGE)
            before, state = calls_that_change(env), state_text(env)
            env["FAKE_DOCKER_UDP_BUSY"] = "51820"

            result = run_launcher_unchecked(env, "vpn")

            self.assertNotEqual(0, result.returncode)
            self.assertIn(TAKEN.format(port=51820), result.stderr)
            self.assertEqual(before, calls_that_change(env))
            self.assertEqual(state, state_text(env))
            self.assertEqual([], vpn_requests(env))

            other = run_launcher(env, "vpn", "--port", "51900")
            self.assertIn(ALLOW.format(port=51900), other.stdout)

    def test_a_taken_port_is_found_before_a_stopped_node_is_started(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "vpn", *IMAGE)
            stop_container(env)
            before, state = calls_that_change(env), state_text(env)
            env["FAKE_DOCKER_UDP_BUSY"] = "51820"

            result = run_launcher_unchecked(env, "upgrade", "--all")

            self.assertNotEqual(0, result.returncode)
            self.assertIn(TAKEN.format(port=51820), result.stderr)
            self.assertEqual(before, calls_that_change(env))
            self.assertEqual(state, state_text(env))

    def test_a_port_taken_after_the_check_ends_with_the_same_sentence_and_no_new_node_port(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            env["FAKE_DOCKER_RUN_BIND_UDP"] = "51820"

            result = run_launcher_unchecked(env, "vpn", *IMAGE)

            self.assertNotEqual(0, result.returncode)
            self.assertIn(TAKEN.format(port=51820), result.stderr)
            self.assertNotIn("retrying with fresh ports", result.stdout + result.stderr)
            self.assertEqual(1, sum(1 for record in read_call_records(env) if record[:2] == ["run", "-d"]))
            assert_no_volume_or_prune_calls(self, env)

    def test_a_port_refused_when_a_stopped_node_starts_keeps_its_container(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "vpn", *IMAGE)
            stop_container(env)
            removed = [c for c in read_call_records(env) if c[0] == "rm"]
            env["FAKE_DOCKER_START_BIND_UDP"] = "51820"

            result = run_launcher_unchecked(env, "vpn")

            self.assertNotEqual(0, result.returncode)
            self.assertIn(TAKEN.format(port=51820), result.stderr)
            self.assertNotIn("recreating", result.stdout + result.stderr)
            self.assertEqual(removed, [c for c in read_call_records(env) if c[0] == "rm"])
            self.assertEqual("8001", read_state_value(state_text(env), "BACKEND_PORT"))

    def test_another_docker_failure_of_the_check_shows_its_message_and_changes_nothing(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            env["FAKE_DOCKER_PORT_CHECK_ERROR"] = "no space left on device"

            result = run_launcher_unchecked(env, "vpn", *IMAGE)

            self.assertNotEqual(0, result.returncode)
            self.assertIn("Docker could not check UDP port 51820; nothing was changed.", result.stderr)
            self.assertIn("no space left on device", result.stderr)
            self.assertEqual([], calls_that_change(env))
            self.assertFalse(state_path(env, NODE).exists())

    def test_wrong_options_are_refused_before_docker_is_asked(self) -> None:
        refused = (
            (("vpn", "--port", "80"), "--port must be a number from 1024 to 65535."),
            (("vpn", "--port", "70000"), "--port must be a number from 1024 to 65535."),
            (("vpn", "--port", "05000"), "--port must be a number from 1024 to 65535."),
            (("vpn", "--port", "abc"), "--port must be a number from 1024 to 65535."),
            (("vpn", "--port"), "--port requires a value"),
            (("vpn", "--address"), "--address requires a value"),
            (("upgrade", "--all", "--port", "5000"), "--port and --address apply only to vpn."),
            (("new-container", "--address", "example.com"), "--port and --address apply only to vpn."),
        )
        for args, message in refused:
            with self.subTest(args=args), fake_docker_environment() as env:
                result = run_launcher_unchecked(env, *args)
                self.assertNotEqual(0, result.returncode)
                self.assertIn(message, result.stderr)
                self.assertEqual([], read_call_records_or_empty(env))
        for args, message in ((("vpn", "--all"), "vpn is for one node; use --name <node>."),
                              (("vpn", "extra"), "Unknown vpn option(s): extra")):
            with self.subTest(args=args), fake_docker_environment() as env:
                result = run_launcher_unchecked(env, *args)
                self.assertNotEqual(0, result.returncode)
                self.assertIn(message, result.stderr)
                self.assertEqual([], calls_that_change(env))

    def test_a_chosen_port_and_address_reach_the_container_and_the_node(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            result = run_launcher(env, "vpn", *IMAGE, "--port", "51900", "--address", "vpn.example.com")

            self.assertIn("51900:51900/udp", published_ports(read_run_arg_records(env)[-1]))
            self.assertEqual([(NODE, "51900", "vpn.example.com")], vpn_requests(env))
            self.assertEqual("51900", read_state_value(state_text(env), "VPN_PORT"))
            self.assertEqual(ALLOW.format(port=51900), result.stdout.splitlines()[-1])

    def test_vpn_publishes_the_port_the_node_uses(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            node_answers(env, f"running 51999 {EXPIRES} abvpn_first", f"running 51999 {EXPIRES} abvpn_second")

            result = run_launcher(env, "vpn", *IMAGE)

            self.assertIn("uses UDP port 51999; publishing that one.", result.stderr)
            self.assertEqual(["51820:51820/udp", "51999:51999/udp"],
                             [published_ports(record)[-1] for record in read_run_arg_records(env)])
            self.assertEqual("51999", read_state_value(state_text(env), "VPN_PORT"))
            self.assertIn(f"Join code for {NODE}: abvpn_second", result.stdout)
            self.assertNotIn("abvpn_first", result.stdout)
            self.assertEqual(ALLOW.format(port=51999), result.stdout.splitlines()[-1])

    def test_vpn_waits_while_the_node_installs_and_starts(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            node_answers(env, "wait installing", "wait starting", f"running 51820 {EXPIRES} abvpn_ready")

            result = run_launcher(env, "vpn", *IMAGE)

            self.assertEqual(3, len(vpn_requests(env)))
            self.assertIn("Join code for autobyteus-server-0: abvpn_ready", result.stdout)
            self.assertEqual(1, result.stderr.count("Waiting for the VPN of autobyteus-server-0 to start (up to 180 seconds)..."))
            self.assertNotIn("Waiting for the VPN", result.stdout)

    def test_what_the_node_refuses_is_said_with_what_to_do(self) -> None:
        cases = (
            ("error NO_ADDRESS No public address was found.", "No public address was found. Run it again with --address <public address>."),
            ("error ADDRESS_INVALID That is not an address.", "That is not an address. Check --address."),
            ("error PROVIDER_ON Another network is on: switch it off first.", "Another network is on: switch it off first."),
            ("error FAILED ", "The VPN could not start (FAILED)."),
            ("old", "autobyteus-server-0 runs a server older than the VPN: update it (autobyteus-docker update --name autobyteus-server-0), then try again."),
        )
        for answer, message in cases:
            with self.subTest(answer=answer), fake_docker_environment(controlled_busy_ports=()) as env:
                node_answers(env, answer)
                result = run_launcher_unchecked(env, "vpn", *IMAGE)
                self.assertNotEqual(0, result.returncode)
                self.assertIn(f"error: {message}", result.stderr)
                self.assertNotIn("Join code", result.stdout)
                self.assertNotIn("Allow UDP port", result.stdout)

    def test_an_explicit_tag_moves_the_node_to_that_image(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", *IMAGE)
            run_launcher(env, "vpn")
            self.assertEqual("autobyteus/test:v1", read_state_value(state_text(env), "IMAGE_REF"))

            run_launcher(env, "vpn", "--image", "autobyteus/test", "--tag", "beta")

            self.assertIn("autobyteus/test:beta", read_run_arg_records(env)[-1])
            self.assertEqual("autobyteus/test:beta", read_state_value(state_text(env), "IMAGE_REF"))

    def test_the_wait_is_bounded_by_wall_clock_time(self) -> None:
        module = (BASH_MODULE_DIR / "vpn.sh").read_text(encoding="utf-8")
        with tempfile.TemporaryDirectory(prefix="autobyteus-vpn-unit-") as root:
            prefix = """set -euo pipefail
log() { printf '[AutoByteus Docker] %s\\n' "$*" >&2; }
fail() { printf 'error: %s\\n' "$*" >&2; exit 1; }
docker() { printf 'x\\n' >> "$HOME/attempts"; sleep 3; printf 'wait starting\\n'; }
NODE_CONTROL_SOCKET=/nowhere
"""
            suffix = "\nVPN_WAIT_SECONDS=4\nwait_for_vpn node-one node-one '' ''"
            started = time.time()
            result = subprocess.run(["/bin/bash", "-c", prefix + module + suffix], env={"HOME": root, "PATH": "/usr/bin:/bin"},
                                    capture_output=True, text=True, timeout=30)
            self.assertNotEqual(0, result.returncode)
            self.assertLess(time.time() - started, 15)
            self.assertIn("The VPN of node-one did not start within 4 seconds (last answer: wait starting).", result.stderr)
            self.assertIn("autobyteus-docker logs --name node-one", result.stderr)

    def test_the_client_sends_one_line_and_prints_each_answer(self) -> None:
        match = re.search(r"^VPN_CLIENT_JS='(.*)'$", (BASH_MODULE_DIR / "vpn.sh").read_text(encoding="utf-8"), re.M)
        self.assertIsNotNone(match)
        server_js = (
            "const fs=require('fs');require('net').createServer((c)=>{let d='';c.setEncoding('utf8');c.on('data',(x)=>{d+=x;"
            "if(d.includes('\\n')){fs.writeFileSync(process.argv[3],d);c.end(process.argv[2]+'\\n')}})}).listen(process.argv[1])"
        )
        cases = (
            ({"state": "running", "joinCode": "abvpn_ab2c", "expiresAt": EXPIRES, "port": 51820, "address": "203.0.113.7"},
             0, f"running 51820 {EXPIRES} abvpn_ab2c"),
            ({"state": "installing"}, 0, "wait installing"),
            ({"error": "NO_ADDRESS", "message": "No public address\nwas found."}, 0, "error NO_ADDRESS No public address was found."),
            ({"error": "UNKNOWN_REQUEST"}, 3, ""),
            ({}, 1, ""),
        )
        for number, (answer, status, printed) in enumerate(cases):
            with self.subTest(answer=answer):
                socket_path = f"/tmp/vpn-answer-{os.getpid()}-{number}.sock"
                received = Path(f"{socket_path}.received")
                server = subprocess.Popen(["node", "-e", server_js, socket_path, json.dumps(answer), str(received)])
                try:
                    for _ in range(50):
                        if os.path.exists(socket_path):
                            break
                        time.sleep(0.1)
                    chosen = ("port=51900", "address=vpn.example.com") if number == 0 else ("port=", "address=")
                    result = subprocess.run(["node", "-e", match.group(1), socket_path, *chosen],
                                            capture_output=True, text=True, timeout=30)
                    self.assertEqual(status, result.returncode, result.stderr)
                    self.assertEqual(printed, result.stdout.strip())
                    line = received.read_text(encoding="utf-8")
                    self.assertTrue(line.startswith("vpn-start ") and line.endswith("\n"), line)
                    request = json.loads(line[len("vpn-start "):])
                    expected = {"port": 51900, "address": "vpn.example.com"} if number == 0 else {"port": None, "address": None}
                    self.assertEqual(expected, request)
                finally:
                    server.kill()
                    server.wait(timeout=5)
                    for path in (socket_path, str(received)):
                        if os.path.exists(path):
                            os.unlink(path)

    def test_both_launchers_run_the_same_client_in_the_container(self) -> None:
        bash = re.search(r"^VPN_CLIENT_JS='(.*)'$", (BASH_MODULE_DIR / "vpn.sh").read_text(encoding="utf-8"), re.M)
        powershell = re.search(r"^\$Script:VpnClientJs = '(.*)'$", (POWERSHELL_MODULE_DIR / "Vpn.ps1").read_text(encoding="utf-8"), re.M)
        self.assertIsNotNone(bash)
        self.assertIsNotNone(powershell)
        self.assertNotIn('"', powershell.group(1))  # Windows PowerShell drops them
        self.assertEqual(bash.group(1).replace('"', "'"), powershell.group(1).replace("''", "'"))


def run_powershell(env: dict, *args: str) -> subprocess.CompletedProcess:
    """The PowerShell launcher as it runs itself; a failure's message alone goes to standard error."""
    quoted = " ".join("'" + arg.replace("'", "''") + "'" for arg in args)
    script = (f"try {{ & '{POWERSHELL_LAUNCHER}' {quoted} }} "
              "catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }")
    return subprocess.run(["pwsh", "-NoLogo", "-NoProfile", "-Command", script], capture_output=True, text=True,
                          timeout=180, env={**env, "POWERSHELL_TELEMETRY_OPTOUT": "1"})


def powershell_node(env: dict) -> str:
    """The first node of a state that is not the account's default one. On macOS .NET takes the default state's folder
    from the account, not from HOME, so a test's state is never the default and its nodes carry its identity."""
    return f"autobyteus-server-s{hashlib.sha256(env['AUTOBYTEUS_DOCKER_STATE_DIR'].encode()).hexdigest()[:10]}-0"


def powershell_state(env: dict) -> dict:
    return json.loads(state_path(env, powershell_node(env)).with_suffix(".json").read_text(encoding="utf-8-sig"))


@unittest.skipUnless(shutil.which("pwsh") and os.name != "nt", "needs pwsh and the fake Docker's bash")
class PowerShellDockerLauncherVpnTest(unittest.TestCase):
    def test_vpn_makes_a_node_prints_both_codes_and_the_port_and_keeps_the_port(self) -> None:
        with fake_docker_environment(state="temporary") as env:
            node = powershell_node(env)
            env["COMPUTERNAME"] = "CLOUD-BOX"
            result = run_powershell(env, "vpn", *IMAGE)
            self.assertEqual(0, result.returncode, result.stderr)
            self.assertEqual(["CLOUD-BOX"], container_names(read_run_arg_records(env)[-1]))
            lines = result.stdout.splitlines()
            join = lines.index(f"Join code for {node}: abvpn_fake-{node}")
            access = next(i for i, line in enumerate(lines) if line.startswith(f"Access code for {node}: abps_fake-{node}"))
            self.assertLess(join, access)
            self.assertEqual(ALLOW.format(port=51820), lines[-1])
            self.assertEqual("51820:51820/udp", published_ports(read_run_arg_records(env)[-1])[-1])
            self.assertEqual(1, len(port_checks(env)))
            self.assertEqual([(node, "", "")], vpn_requests(env))
            self.assertEqual(51820, powershell_state(env)["vpnPort"])

            upgraded = run_powershell(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            self.assertEqual(0, upgraded.returncode, upgraded.stderr)
            self.assertEqual("51820:51820/udp", published_ports(read_run_arg_records(env)[-1])[-1])
            self.assertEqual(1, len(port_checks(env)))
            assert_no_volume_or_prune_calls(self, env)

    def test_a_node_without_vpn_keeps_its_state_and_ports(self) -> None:
        with fake_docker_environment(state="temporary") as env:
            node = powershell_node(env)
            result = run_powershell(env, "new-container", *IMAGE)
            self.assertEqual(0, result.returncode, result.stderr)
            self.assertNotIn("vpnPort", powershell_state(env))
            self.assertEqual([], port_checks(env))
            self.assertFalse(any(port.endswith("/udp") for port in published_ports(read_run_arg_records(env)[-1])))
            self.assertEqual([], container_names(read_run_arg_records(env)[-1]))

    def test_a_taken_port_is_refused_before_anything_changes(self) -> None:
        with fake_docker_environment(state="temporary") as env:
            node = powershell_node(env)
            self.assertEqual(0, run_powershell(env, "new-container", *IMAGE).returncode)
            before, state = calls_that_change(env), powershell_state(env)
            env["FAKE_DOCKER_UDP_BUSY"] = "51820"

            result = run_powershell(env, "vpn")

            self.assertNotEqual(0, result.returncode)
            self.assertIn(f"error: {TAKEN.format(port=51820)}", result.stderr)
            self.assertEqual(before, calls_that_change(env))
            self.assertEqual(state, powershell_state(env))

    def test_a_port_taken_after_the_check_ends_with_the_same_sentence(self) -> None:
        with fake_docker_environment(state="temporary") as env:
            node = powershell_node(env)
            env["FAKE_DOCKER_RUN_BIND_UDP"] = "51820"
            result = run_powershell(env, "vpn", *IMAGE)
            self.assertNotEqual(0, result.returncode)
            self.assertIn(f"error: {TAKEN.format(port=51820)}", result.stderr)
            self.assertEqual(1, sum(1 for record in read_call_records(env) if record[:2] == ["run", "-d"]))

    def test_a_chosen_port_and_address_and_the_nodes_own_port(self) -> None:
        with fake_docker_environment(state="temporary") as env:
            node = powershell_node(env)
            node_answers(env, f"running 51999 {EXPIRES} abvpn_first", f"running 51999 {EXPIRES} abvpn_second")
            result = run_powershell(env, "vpn", *IMAGE, "--port", "51900", "--address", "vpn.example.com")
            self.assertEqual(0, result.returncode, result.stderr)
            self.assertEqual([(node, "51900", "vpn.example.com")] * 2, vpn_requests(env))
            self.assertEqual(["51900:51900/udp", "51999:51999/udp"],
                             [published_ports(record)[-1] for record in read_run_arg_records(env)])
            self.assertIn(f"Join code for {node}: abvpn_second", result.stdout)
            self.assertEqual(ALLOW.format(port=51999), result.stdout.splitlines()[-1])

    def test_refusals_say_what_to_do(self) -> None:
        cases = (
            (("vpn", "--port", "80"), None, "--port must be a number from 1024 to 65535."),
            (("upgrade", "--all", "--port", "5000"), None, "--port and --address apply only to vpn."),
            (("vpn", *IMAGE), "error NO_ADDRESS No public address was found.",
             "No public address was found. Run it again with --address <public address>."),
            (("vpn", *IMAGE), "old", "<node> runs a server older than the VPN: update it (autobyteus-docker update --name <node>), then try again."),
        )
        for args, answer, message in cases:
            with self.subTest(args=args, answer=answer), fake_docker_environment(state="temporary") as env:
                node = powershell_node(env)
                message = message.replace("<node>", node)
                if answer:
                    node_answers(env, answer)
                result = run_powershell(env, *args)
                self.assertNotEqual(0, result.returncode)
                self.assertIn(f"error: {message}", result.stderr)
                self.assertNotIn("Join code", result.stdout)


if __name__ == "__main__":
    unittest.main()
