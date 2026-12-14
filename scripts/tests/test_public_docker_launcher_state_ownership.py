"""The public Docker launcher manages only its own state directory's nodes (autobyteus-623 REQ-013, REQ-014).

Run: python3 -m unittest scripts/tests/test_public_docker_launcher_state_ownership.py -v

Every launcher run here uses the fake Docker of test_public_docker_launcher_shared_workspace.py; its environment cannot
reach a real Docker daemon (AC-011). No test reads or writes the real ~/.autobyteus/docker-server: the default state of
case (c) is the scratch home's, through a fake `id` that names an account without an OS record; case (b) uses the real
`id` only to show that a scratch HOME is not the default state.
"""
import hashlib
import os
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from test_public_docker_launcher_shared_workspace import (  # noqa: E402
    fake_docker_environment, fake_volume_names, launcher_state_root, read_call_records_or_empty, read_fake_container,
    read_state_value, run_launcher, run_launcher_unchecked, state_path, write_fake_container, write_fake_volume,
    write_node_state,
)

FOREIGN_NODES = ("autobyteus-server-0", "autobyteus-server-1", "autobyteus-server-2")
VOLUME_SUFFIXES = ("workspace", "data", "root-home", "chromium-profile", "server-packages")
IMAGE = ("--image", "autobyteus/test", "--tag", "v1")
# Every command a test state directory may run while the default state's nodes are on the daemon (AC-012 (a)).
COMMANDS_FROM_ANOTHER_STATE = (
    ("upgrade", "--all"),
    ("destroy", "--all"),
    ("stop", "--all"),
    ("update", "--all"),
    ("workspace", "apply", "--all"),
    ("reset", *IMAGE),
    ("destroy", "--name", "autobyteus-server-0"),
    ("stop", "--name", "autobyteus-server-0"),
    ("update", "--name", "autobyteus-server-0"),
    ("workspace", "apply", "--name", "autobyteus-server-0"),
    ("access-code", "--name", "autobyteus-server-0"),
    ("logs", "--name", "autobyteus-server-0"),
    ("new-container", *IMAGE),
)
CHANGING_DOCKER_COMMANDS = {"rm", "stop", "start", "run", "exec", "update", "restart", "kill", "rename"}


def write_default_state_nodes(env: dict[str, str]) -> None:
    """Three nodes as every launcher before the state label left them: launcher-labelled, no state label, own volumes."""
    for name in FOREIGN_NODES:
        write_fake_container(env, name, name)
        for suffix in VOLUME_SUFFIXES:
            write_fake_volume(env, f"{name}-{suffix}")


def expected_identity(state_root: Path) -> str:
    return "s" + hashlib.sha256(os.path.realpath(state_root).encode("utf-8")).hexdigest()[:10]


def changing_calls_naming(env: dict[str, str], names: tuple[str, ...]) -> list[list[str]]:
    """Docker calls that change something and name one of the containers or their volumes."""
    return [
        record for record in read_call_records_or_empty(env)
        if record[:1] and record[0] in CHANGING_DOCKER_COMMANDS
        and any(arg == name or arg.startswith(f"{name}-") for arg in record for name in names)
    ]


class PublicDockerLauncherStateOwnershipTest(unittest.TestCase):
    def test_ac011_the_helper_environment_cannot_reach_a_real_docker_daemon(self) -> None:
        real_docker = shutil.which("docker")
        with fake_docker_environment() as env:
            temp_root = Path(env["FAKE_DOCKER_ROOT"]).parent
            self.assertEqual(str(temp_root / "bin" / "docker"), shutil.which("docker", path=env["PATH"]))
            self.assertEqual(f"unix://{temp_root / 'no-docker.sock'}", env["DOCKER_HOST"])
            self.assertFalse((temp_root / "no-docker.sock").exists())
            self.assertNotIn("DOCKER_CONTEXT", env)
            self.assertEqual(str(temp_root / "docker-config"), env["DOCKER_CONFIG"])
            if not real_docker:
                self.skipTest("no docker CLI is installed: nothing that could reach a daemon")
            # The real CLI, run with the helper's environment, finds no daemon: `version` shows no server and `ps` lists
            # nothing. (Where the test folder's socket path is longer than the system allows, the CLI fails even earlier.)
            version = subprocess.run([real_docker, "version"], env=env, text=True, capture_output=True, timeout=60,
                                     check=False)
            self.assertNotEqual(0, version.returncode, version.stdout)
            self.assertNotRegex(version.stdout, r"(?m)^Server:")
            listing = subprocess.run([real_docker, "ps", "-a"], env=env, text=True, capture_output=True, timeout=60,
                                     check=False)
            self.assertNotEqual(0, listing.returncode, listing.stdout)
            self.assertNotIn("CONTAINER ID", listing.stdout)

    def assert_default_state_nodes_untouched(self, env: dict[str, str], state: str) -> None:
        before = {name: read_fake_container(env, name) for name in FOREIGN_NODES}
        volumes_before = fake_volume_names(env)
        for args in COMMANDS_FROM_ANOTHER_STATE:
            with self.subTest(state=state, args=args):
                run_launcher_unchecked(env, *args)
                self.assertEqual(before, {name: read_fake_container(env, name) for name in FOREIGN_NODES})
                self.assertEqual([], changing_calls_naming(env, FOREIGN_NODES))
                self.assertTrue(volumes_before <= fake_volume_names(env))

    def assert_new_nodes_carry_the_identity(self, env: dict[str, str], identity: str) -> None:
        # `reset` (above) created the state's first node, `new-container` its second.
        for index in (0, 1):
            name = f"autobyteus-server-{identity}-{index}"
            meta = read_fake_container(env, name)
            self.assertEqual(identity, meta["state_label"])
            self.assertEqual(name, read_state_value(state_path(env, name).read_text(encoding="utf-8"), "VOLUME_PREFIX"))
            for suffix in VOLUME_SUFFIXES:
                if suffix == "workspace":  # a new node no longer gets the old workspace volume (autobyteus-344 FU-004)
                    self.assertNotIn(f"{name}-{suffix}", fake_volume_names(env))
                else:
                    self.assertIn(f"{name}-{suffix}", fake_volume_names(env))

    def test_ac012a_a_temporary_state_never_touches_the_default_state_nodes(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(), state="temporary") as env:
            write_default_state_nodes(env)
            self.assert_default_state_nodes_untouched(env, "temporary")
            self.assert_new_nodes_carry_the_identity(env, expected_identity(launcher_state_root(env)))
            refused = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-0")
            self.assertNotEqual(0, refused.returncode)
            self.assertIn("belongs to another launcher state directory", refused.stderr)

    def test_ac012b_a_scratch_home_without_override_is_not_the_default_state(self) -> None:
        # The real `id`: the account home comes from the OS record, not from the scratch HOME. The real default root is
        # only compared with (its path stated), never read or written.
        with fake_docker_environment(controlled_busy_ports=(), state="scratch-home") as env:
            self.assertNotIn("AUTOBYTEUS_DOCKER_STATE_DIR", env)
            write_default_state_nodes(env)
            self.assert_default_state_nodes_untouched(env, "scratch-home")
            state_root = Path(env["HOME"]) / ".autobyteus" / "docker-server"
            self.assert_new_nodes_carry_the_identity(env, expected_identity(state_root))

    def test_ac012c_the_default_state_upgrades_its_nodes_as_before_and_labels_them(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(), state="default") as env:
            write_default_state_nodes(env)
            run_launcher(env, "upgrade", "--all", *IMAGE)
            for name in FOREIGN_NODES:
                meta = read_fake_container(env, name)
                self.assertEqual("default", meta["state_label"])
                self.assertEqual(name, meta["node_name"])
                self.assertEqual(name, read_state_value(state_path(env, name).read_text(encoding="utf-8"), "VOLUME_PREFIX"))
            run_args = [record for record in read_call_records_or_empty(env) if record[:1] == ["run"]]
            self.assertEqual(3, len(run_args))
            for name, record in zip(sorted(FOREIGN_NODES), sorted(run_args, key=lambda r: r[r.index("--name") + 1])):
                self.assertEqual(name, record[record.index("--name") + 1])
                self.assertIn(f"{name}-data:/home/autobyteus/data", record)
                self.assertIn("com.autobyteus.launcher.state=default", record)
            # The default state's next node keeps today's names.
            run_launcher(env, "new-container", *IMAGE)
            self.assertEqual("default", read_fake_container(env, "autobyteus-server-3")["state_label"])

    def test_ac012d_an_existing_node_of_another_state_keeps_its_name_and_volumes(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(), state="temporary") as env:
            identity = expected_identity(launcher_state_root(env))
            write_fake_container(env, "autobyteus-server-0", "autobyteus-server-0", config_hash="old")
            for suffix in VOLUME_SUFFIXES:
                write_fake_volume(env, f"autobyteus-server-0-{suffix}")
            write_node_state(env, "autobyteus-server-0", "autobyteus-server-0")

            run_launcher(env, "upgrade", "--all")
            meta = read_fake_container(env, "autobyteus-server-0")
            self.assertEqual(identity, meta["state_label"])
            record = [r for r in read_call_records_or_empty(env) if r[:1] == ["run"]][-1]
            self.assertEqual("autobyteus-server-0", record[record.index("--name") + 1])
            self.assertIn("autobyteus-server-0-data:/home/autobyteus/data", record)
            state_text = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            self.assertEqual("autobyteus-server-0", read_state_value(state_text, "VOLUME_PREFIX"))
            # The state's default node (no --name) is still its existing autobyteus-server-0.
            self.assertIn("Access code for autobyteus-server-0:", run_launcher(env, "access-code").stdout)

            # Labelled now, the node is no longer the default state's (rule 3 is for unlabelled nodes only).
            default_env = dict(env, AUTOBYTEUS_DOCKER_STATE_DIR=str(Path(env["HOME"]) / ".autobyteus" / "docker-server"))
            calls_before = len(read_call_records_or_empty(env))
            self.assertIn("No managed Docker nodes found", run_launcher(default_env, "upgrade", "--all").stdout)
            self.assertNotEqual(0, run_launcher_unchecked(default_env, "destroy", "--name", "autobyteus-server-0").returncode)
            self.assertEqual([], [r for r in read_call_records_or_empty(env)[calls_before:] if r[:1] in (["rm"], ["run"])])

            destroyed = run_launcher(env, "destroy", "--name", "autobyteus-server-0")
            self.assertIn("Removed managed container autobyteus-server-0", destroyed.stdout)
            self.assertFalse(state_path(env, "autobyteus-server-0").exists())
            self.assertIn("autobyteus-server-0-data", fake_volume_names(env))

    def test_a_node_never_mounts_volumes_another_state_owns(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(), state="temporary") as env:
            identity = expected_identity(launcher_state_root(env))
            # This state's container, under a node name outside its names and without a node file; the volumes of that
            # name exist and are not this state's.
            write_fake_container(env, "own-container", "legacy-node", state_label=identity)
            write_fake_volume(env, "legacy-node-data")
            result = run_launcher_unchecked(env, "upgrade", "--all")
            self.assertNotEqual(0, result.returncode)
            self.assertIn("Volume legacy-node-data exists and is not this launcher state's", result.stderr)
            self.assertEqual([], [r for r in read_call_records_or_empty(env) if r[:1] == ["run"]])

    def test_a_container_of_another_state_with_this_state_s_node_name_is_refused(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(), state="default") as env:
            write_fake_container(env, "autobyteus-server-0", "autobyteus-server-0", state_label="s0123456789")
            result = run_launcher_unchecked(env, "reset", *IMAGE)
            self.assertNotEqual(0, result.returncode)
            self.assertIn("Container autobyteus-server-0 belongs to another launcher state directory", result.stderr)
            self.assertEqual("s0123456789", read_fake_container(env, "autobyteus-server-0")["state_label"])


if __name__ == "__main__":
    unittest.main()
