#!/usr/bin/env python3
"""Which address the Docker launcher publishes a node on, and what it says when Docker refuses one (autobyteus-953).

The Tailscale CLI names this computer's address while Tailscale is off too, so the address counts only while a network
interface has it. A refusal for an address Docker does not have is not a taken port: one attempt, and the error says
that the node's volumes are kept. The bash launcher runs against the fake Docker, Tailscale and `ifconfig` of
test_public_docker_launcher_shared_workspace.py; the PowerShell launcher's cases run on the Windows runner
(scripts/tests/windows/).

Run: python3 -m unittest scripts/tests/test_public_docker_launcher_published_address.py -v
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    assert_no_volume_or_prune_calls, fake_docker_environment, published_ports, read_run_arg_records, read_state_value, run_launcher, run_launcher_unchecked, set_tailscale, state_path,
)

NODE = "autobyteus-server-0"
NEW_CONTAINER = ("new-container", "--image", "autobyteus/test", "--tag", "v1")
ACCESS_CODE = ("access-code", "--name", NODE)
TAILSCALE_ADDRESS = "100.88.1.2"
LOCAL_NETWORK_ADDRESS = "192.0.2.10"
LOCAL_ONLY = ["127.0.0.1:8001:8000"]
WITH_TAILSCALE = ["127.0.0.1:8001:8000", f"{TAILSCALE_ADDRESS}:8001:8000"]
ONLY_THIS_COMPUTER_NOTE = "Only AutoByteus on this computer can use it"
MISSING_ADDRESS_HINT = (
    "This computer does not have the address the node should be published on, so another port cannot help. "
    "This is usually Tailscale being switched on or off right now; if it comes back, switch Tailscale off first."
)
KEPT_VOLUMES = f"{NODE} has no container now. Its named volumes are kept: run the same command again to start it."
REFUSALS = {
    "macOS": "ports are not available: exposing port TCP 100.88.1.2:8001 -> 127.0.0.1:0: listen tcp4 100.88.1.2:8001: "
             "bind: can't assign requested address",
    "Linux": "driver failed programming external connectivity on endpoint autobyteus-server-0: Error starting userland "
             "proxy: listen tcp4 100.88.1.2:8001: bind: cannot assign requested address",
    "Windows": "Ports are not available: exposing port TCP 100.88.1.2:8001 -> 0.0.0.0:0: listen tcp4 100.88.1.2:8001: "
               "bind: The requested address is not valid in its context.",
}


def tailscale_off(env: dict[str, str]) -> None:
    """Off as on a real computer: the CLI still names the address, no interface has it, and Docker refuses to publish
    on it."""
    set_tailscale(env, on=False)
    env["FAKE_DOCKER_MISSING_ADDRESS"] = TAILSCALE_ADDRESS


def tailscale_on(env: dict[str, str]) -> None:
    set_tailscale(env, on=True)
    env.pop("FAKE_DOCKER_MISSING_ADDRESS", None)


def write_fake_ip(env: dict[str, str], *, addresses: tuple[str, ...] = (), default_route_source: str = "") -> None:
    """An `ip` double for one case, beside the `ifconfig` double: `ip -4 addr show` lists the addresses as Linux does,
    `ip -4 route get` names the default route's source address."""
    lines = "".join(f"2: tailscale0: <POINTOPOINT,UP> mtu 1280\\n    inet {address}/32 scope global tailscale0\\n"
                    for address in addresses)
    route = f"1.1.1.1 via 192.0.2.1 dev eth0 src {default_route_source} uid 1000\\n" if default_route_source else ""
    fake_bin = Path(env["PATH"].split(":", 1)[0])
    path = fake_bin / "ip"
    path.write_text(f'#!/usr/bin/env bash\nif [[ "$2 $3" == "route get" ]]; then printf "{route}"; else printf "{lines}"; fi\n',
                    encoding="utf-8")
    path.chmod(0o755)


def volume_arguments(run_args: list[str]) -> list[str]:
    return [run_args[index + 1] for index, arg in enumerate(run_args) if arg == "-v"]


def node_ports(run_args: list[str]) -> list[str]:
    """The published mappings of the node's port; the VPN's UDP port has its own."""
    return [mapping for mapping in published_ports(run_args) if not mapping.endswith("/udp")]


def container_path(env: dict[str, str]) -> Path:
    return Path(env["FAKE_DOCKER_ROOT"]) / "containers" / NODE


class PublicDockerLauncherPublishedAddressTest(unittest.TestCase):
    def test_tailscale_off_publishes_on_this_computer_only_in_one_run(self) -> None:
        # AC-001. The launcher before autobyteus-953 ran five times on the dead address and left no container.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            tailscale_off(env)
            result = run_launcher_unchecked(env, *NEW_CONTAINER)

            self.assertEqual(0, result.returncode, result.stdout + result.stderr)
            records = read_run_arg_records(env)
            self.assertEqual(1, len(records))
            self.assertEqual(LOCAL_ONLY, published_ports(records[0]))
            self.assertIn("It connects to 127.0.0.1:8001.", result.stdout)
            self.assertIn(ONLY_THIS_COMPUTER_NOTE, result.stdout)
            self.assertTrue(container_path(env).exists())

    def test_every_command_that_recreates_a_node_works_after_tailscale_is_switched_off_and_on_again(self) -> None:
        # AC-002: the node keeps its port and named volumes, both ways.
        commands = (
            ACCESS_CODE,
            ("upgrade", "--all"),
            ("workspace", "apply", "--name", NODE),
            ("vpn", "--name", NODE, "--address", "vpn.example.com"),
            ("reset",),
        )
        for command in commands:
            with self.subTest(command=command[0]), fake_docker_environment(controlled_busy_ports=()) as env:
                tailscale_on(env)
                run_launcher(env, *NEW_CONTAINER)
                created = read_run_arg_records(env)
                self.assertEqual(WITH_TAILSCALE, node_ports(created[-1]))

                tailscale_off(env)
                off = run_launcher(env, *command)
                records = read_run_arg_records(env)
                self.assertEqual(len(created) + 1, len(records), off.stdout + off.stderr)
                self.assertEqual(LOCAL_ONLY, node_ports(records[-1]))
                self.assertEqual(volume_arguments(created[-1]), volume_arguments(records[-1]))
                self.assertTrue(container_path(env).exists())

                tailscale_on(env)
                run_launcher(env, *command)
                again = read_run_arg_records(env)
                self.assertEqual(len(records) + 1, len(again))
                self.assertEqual(WITH_TAILSCALE, node_ports(again[-1]))
                self.assertEqual(volume_arguments(created[-1]), volume_arguments(again[-1]))
                assert_no_volume_or_prune_calls(self, env)

    def test_a_node_left_without_a_container_starts_again_on_its_saved_port_with_its_volumes(self) -> None:
        # AC-003: the state the failure before autobyteus-953 left behind.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            tailscale_on(env)
            run_launcher(env, *NEW_CONTAINER)
            created = read_run_arg_records(env)[-1]
            container_path(env).unlink()

            tailscale_off(env)
            result = run_launcher(env, *ACCESS_CODE)

            records = read_run_arg_records(env)
            self.assertEqual(2, len(records))
            self.assertEqual(LOCAL_ONLY, published_ports(records[-1]))
            self.assertEqual(volume_arguments(created), volume_arguments(records[-1]))
            self.assertIn("It connects to 127.0.0.1:8001.", result.stdout)
            self.assertTrue(container_path(env).exists())

    def test_the_tailscale_address_is_published_when_ip_or_ifconfig_shows_it_on_an_interface(self) -> None:
        # AC-004, the `ip` form and the two `ifconfig` forms (macOS is the shared double; older net-tools write `addr:`).
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=False)
            write_fake_ip(env, addresses=(TAILSCALE_ADDRESS,))
            result = run_launcher(env, *NEW_CONTAINER)
            self.assertEqual(WITH_TAILSCALE, published_ports(read_run_arg_records(env)[-1]))
            self.assertIn(f"It connects to {TAILSCALE_ADDRESS}:8001.", result.stdout)
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=False)
            ifconfig = Path(env["PATH"].split(":", 1)[0]) / "ifconfig"
            ifconfig.write_text(f'#!/bin/sh\necho "          inet addr:{TAILSCALE_ADDRESS}  P-t-P:{TAILSCALE_ADDRESS}"\n', encoding="utf-8")
            run_launcher(env, *NEW_CONTAINER)
            self.assertEqual(WITH_TAILSCALE, published_ports(read_run_arg_records(env)[-1]))

    def test_an_address_that_only_begins_like_one_the_computer_has_is_not_published(self) -> None:
        # AC-004: 100.88.1.2 is not 100.88.1.20, in either tool's output.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=False)
            env["FAKE_INTERFACE_ADDRESSES"] = "100.88.1.20"
            write_fake_ip(env, addresses=("100.88.1.21",))
            result = run_launcher(env, *NEW_CONTAINER)
            self.assertEqual(LOCAL_ONLY, published_ports(read_run_arg_records(env)[-1]))
            self.assertIn("It connects to 127.0.0.1:8001.", result.stdout)

    def test_allow_local_network_with_tailscale_off_puts_the_local_network_address_in_the_code(self) -> None:
        # AC-005: before, the code carried the Tailscale address the computer did not have.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=False)
            write_fake_ip(env, default_route_source=LOCAL_NETWORK_ADDRESS)
            result = run_launcher(env, "new-container", "--allow-local-network", "--image", "autobyteus/test", "--tag", "v1")
            self.assertEqual(["8001:8000"], published_ports(read_run_arg_records(env)[-1]))
            self.assertIn(f"It connects to {LOCAL_NETWORK_ADDRESS}:8001.", result.stdout)
            self.assertNotIn(ONLY_THIS_COMPUTER_NOTE, result.stdout)

    def test_a_missing_address_gets_one_attempt_and_an_error_that_names_the_cause_and_the_kept_volumes(self) -> None:
        # AC-006: the interface check passes and Docker still refuses (Tailscale switched off meanwhile, or Docker runs
        # in a virtual machine without the address). Then the same command starts the node, as the error says.
        for system, refusal in REFUSALS.items():
            with self.subTest(system=system), fake_docker_environment(controlled_busy_ports=()) as env:
                tailscale_on(env)
                env["FAKE_DOCKER_MISSING_ADDRESS"] = TAILSCALE_ADDRESS
                env["FAKE_DOCKER_MISSING_ADDRESS_ERROR"] = refusal

                result = run_launcher_unchecked(env, *NEW_CONTAINER)

                self.assertNotEqual(0, result.returncode)
                self.assertEqual(1, len(read_run_arg_records(env)))
                self.assertNotIn("retrying with fresh ports", result.stdout)
                self.assertIn("error: docker run failed: ", result.stderr)
                self.assertIn(refusal, result.stderr)
                self.assertTrue(result.stderr.endswith(f"\n{MISSING_ADDRESS_HINT}\n{KEPT_VOLUMES}\n"), result.stderr)
                self.assertFalse(container_path(env).exists())

                env.pop("FAKE_DOCKER_MISSING_ADDRESS")
                run_launcher(env, *NEW_CONTAINER)
                self.assertEqual(WITH_TAILSCALE, published_ports(read_run_arg_records(env)[-1]))
                self.assertTrue(container_path(env).exists())

    def test_the_command_that_failed_on_a_missing_address_starts_the_node_when_run_again(self) -> None:
        # REQ-004: the error says "run the same command again". Every command that recreates an existing node can print
        # it (the first new-container is covered above): run again, the node starts with its named volumes.
        commands = (
            ACCESS_CODE,
            ("upgrade", "--all"),
            ("workspace", "apply", "--name", NODE),
            ("vpn", "--name", NODE, "--address", "vpn.example.com"),
            ("reset",),
        )
        for command in commands:
            with self.subTest(command=command[0]), fake_docker_environment(controlled_busy_ports=()) as env:
                tailscale_off(env)
                run_launcher(env, *NEW_CONTAINER)
                created = read_run_arg_records(env)[-1]
                # The computer has the address again, so the node is recreated for it, and Docker refuses it.
                set_tailscale(env, on=True)

                refused = run_launcher_unchecked(env, *command)

                self.assertNotEqual(0, refused.returncode, refused.stdout + refused.stderr)
                self.assertTrue(refused.stderr.endswith(f"\n{MISSING_ADDRESS_HINT}\n{KEPT_VOLUMES}\n"), refused.stderr)
                self.assertEqual(2, len(read_run_arg_records(env)))
                self.assertFalse(container_path(env).exists())

                env.pop("FAKE_DOCKER_MISSING_ADDRESS")
                run_launcher(env, *command)

                records = read_run_arg_records(env)
                self.assertEqual(3, len(records))
                self.assertEqual(WITH_TAILSCALE, node_ports(records[-1]))
                self.assertEqual(volume_arguments(created), volume_arguments(records[-1]))
                self.assertTrue(container_path(env).exists())
                assert_no_volume_or_prune_calls(self, env)

    def test_a_taken_port_is_retried_and_the_last_error_says_the_volumes_are_kept(self) -> None:
        # AC-007: an existing node, recreated while every port is refused; its saved state stays for the next run.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, *NEW_CONTAINER)
            saved = state_path(env, NODE).read_text(encoding="utf-8")
            env["FAKE_DOCKER_FAIL_EVERY_RUN_BIND"] = "1"

            result = run_launcher_unchecked(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")

            self.assertNotEqual(0, result.returncode)
            self.assertEqual(6, len(read_run_arg_records(env)))  # one to create, five to recreate
            self.assertIn("retrying with fresh ports (attempt 5/5)", result.stdout)
            self.assertIn("address already in use", result.stderr)
            self.assertEqual(KEPT_VOLUMES, result.stderr.splitlines()[-1], result.stderr)
            self.assertNotIn("does not have the address", result.stderr)
            self.assertEqual(saved, state_path(env, NODE).read_text(encoding="utf-8"))

            # And the same command starts the node on its saved port once a port can be published again.
            created = read_run_arg_records(env)[0]
            env.pop("FAKE_DOCKER_FAIL_EVERY_RUN_BIND")
            run_launcher(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            last = read_run_arg_records(env)[-1]
            self.assertEqual(LOCAL_ONLY, published_ports(last))
            self.assertEqual(volume_arguments(created), volume_arguments(last))
            self.assertTrue(container_path(env).exists())

    def test_a_refused_docker_start_for_a_missing_address_keeps_the_container_and_tries_no_other_port(self) -> None:
        # REQ-003 on `docker start`: Tailscale goes off between the interface check and the start of a stopped node.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            tailscale_on(env)
            run_launcher(env, *NEW_CONTAINER)
            stopped = Path(env["FAKE_DOCKER_ROOT"]) / "stopped"
            stopped.mkdir(exist_ok=True)
            (stopped / NODE).touch()
            env["FAKE_DOCKER_START_MISSING_ADDRESS"] = TAILSCALE_ADDRESS

            result = run_launcher_unchecked(env, *ACCESS_CODE)

            self.assertNotEqual(0, result.returncode)
            self.assertIn("error: docker start failed: ", result.stderr)
            self.assertIn("can't assign requested address", result.stderr)
            self.assertNotIn("fresh ports", result.stdout + result.stderr)
            self.assertEqual(1, len(read_run_arg_records(env)))
            self.assertTrue(container_path(env).exists())
            self.assertEqual("8001", read_state_value(state_path(env, NODE).read_text(encoding="utf-8"), "BACKEND_PORT"))


if __name__ == "__main__":
    unittest.main()
