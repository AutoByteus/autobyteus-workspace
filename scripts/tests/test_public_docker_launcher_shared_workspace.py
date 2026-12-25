"""Fake-Docker launcher regressions (repository-root unittest invocation).

Run: python3 -m unittest scripts/tests/test_public_docker_launcher_shared_workspace.py -v
Python 3.9+; PowerShell parsing requires pwsh. Preferred-port policy cases own a
scoped bind-query double, not host listeners; random allocation and launcher
policy remain real. The native collision case can skip on an occupied host.
The macOS system-Bash apostrophe regression is retained after its baseline fix.
"""
import json
import os
import shutil
import shlex
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Optional


REPO_ROOT = Path(__file__).resolve().parents[2]
BASH_LAUNCHER = REPO_ROOT / "scripts/public/docker/autobyteus-docker.sh"
POWERSHELL_LAUNCHER = REPO_ROOT / "scripts/public/docker/autobyteus-docker.ps1"
BASH_MODULE_DIR = REPO_ROOT / "scripts/public/docker/autobyteus-docker.d/bash"
POWERSHELL_MODULE_DIR = REPO_ROOT / "scripts/public/docker/autobyteus-docker.d/powershell"
BASH_LAUNCHER_SOURCES = [
    BASH_LAUNCHER,
    BASH_MODULE_DIR / "core.sh",
    BASH_MODULE_DIR / "state-ownership.sh",
    BASH_MODULE_DIR / "container-config.sh",
    BASH_MODULE_DIR / "docker-runtime.sh",
    BASH_MODULE_DIR / "node-update.sh",
    BASH_MODULE_DIR / "vpn.sh",
    BASH_MODULE_DIR / "commands.sh",
]
POWERSHELL_LAUNCHER_SOURCES = [
    POWERSHELL_LAUNCHER,
    POWERSHELL_MODULE_DIR / "Core.ps1",
    POWERSHELL_MODULE_DIR / "StateOwnership.ps1",
    POWERSHELL_MODULE_DIR / "ContainerConfig.ps1",
    POWERSHELL_MODULE_DIR / "DockerRuntime.ps1",
    POWERSHELL_MODULE_DIR / "NodeUpdate.ps1",
    POWERSHELL_MODULE_DIR / "Vpn.ps1",
    POWERSHELL_MODULE_DIR / "Commands.ps1",
]
PUBLIC_LAUNCHER_SOURCES = BASH_LAUNCHER_SOURCES + POWERSHELL_LAUNCHER_SOURCES
REMOVED_NODE_PROFILE_ENV = "AUTOBYTEUS" + "_NODE_PROFILE"
REMOVED_PROFILE_LABEL = "com.autobyteus." + "profile"
REMOVED_STATE_FIELD = "PROFILE" + "="
MAX_PUBLIC_LAUNCHER_SOURCE_LINES = 500


class PublicDockerLauncherSharedWorkspaceTest(unittest.TestCase):
    def test_targeted_destroy_removes_only_selected_node_and_keeps_workspaces(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            shared_root = Path(env["AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR"])
            selected_container = Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-1"
            selected_state = state_path(env, "autobyteus-server-1")
            selected_workspace = shared_root / "nodes" / "autobyteus-server-1"

            result = run_launcher(env, "destroy", "--name", "AUTOBYTEUS_server_1")

            self.assertIn("Removed managed container autobyteus-server-1", result.stdout)
            self.assertIn("Named volumes and host workspaces were kept", result.stdout)
            self.assertFalse(selected_container.exists())
            self.assertFalse(selected_state.exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-0").exists())
            self.assertTrue(state_path(env, "autobyteus-server-0").exists())
            self.assertTrue(selected_workspace.is_dir())

            status = run_launcher(env, "status").stdout
            self.assertIn("autobyteus-server-0", status)
            self.assertNotIn("autobyteus-server-1", status)
            self.assertNotIn("missing", status)
            assert_no_volume_or_prune_calls(self, env)
            rm_calls = [record for record in read_call_records(env) if record[:1] == ["rm"]]
            self.assertIn(["rm", "-f", "autobyteus-server-1"], rm_calls)
            self.assertNotIn(["rm", "-f", "autobyteus-server-0"], rm_calls)

    def test_stale_targeted_destroy_forgets_state_and_reuses_lowest_free_slot(self) -> None:
        with fake_docker_environment() as env:
            for _ in range(5):
                run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            write_node_state(env, "autobyteus-server-5", "autobyteus-server-5")

            before = run_launcher(env, "status").stdout
            self.assertIn("autobyteus-server-5", before)
            self.assertIn("missing", before)

            result = run_launcher(env, "destroy", "--name", "autobyteus-server-5")

            self.assertIn("already absent; forgetting its stale launcher state", result.stdout)
            self.assertFalse(state_path(env, "autobyteus-server-5").exists())
            after = run_launcher(env, "status").stdout
            self.assertNotIn("autobyteus-server-5", after)
            self.assertNotIn("missing", after)

            recreated = run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            self.assertIn("Started autobyteus-server-5", recreated.stdout)
            self.assertTrue(state_path(env, "autobyteus-server-5").exists())

    def test_label_only_targeted_destroy_allows_one_exact_managed_candidate(self) -> None:
        with fake_docker_environment() as env:
            write_fake_container(env, "container-for-label-only", "autobyteus-server-9")

            result = run_launcher(env, "destroy", "--name", "autobyteus-server-9")

            self.assertIn("Removed managed container container-for-label-only", result.stdout)
            self.assertFalse((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "container-for-label-only").exists())
            self.assertFalse(state_path(env, "autobyteus-server-9").exists())

    def test_targeted_destroy_refuses_unknown_buildx_and_unmanaged_name_collisions(self) -> None:
        with fake_docker_environment() as env:
            write_fake_container(
                env,
                "buildx_buildkit_multi-platform-builder0",
                "buildx_buildkit_multi-platform-builder0",
                launcher_label="",
            )
            write_node_state(env, "autobyteus-server-7", "autobyteus-server-7")
            write_fake_container(env, "autobyteus-server-7", "autobyteus-server-7", launcher_label="")

            for node_name in ("buildx_buildkit_multi-platform-builder0", "unknown-node"):
                with self.subTest(node_name=node_name):
                    result = run_launcher_unchecked(env, "destroy", "--name", node_name)
                    self.assertNotEqual(0, result.returncode)
                    self.assertIn("only managed server nodes can be destroyed", result.stderr)

            collision = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-7")
            self.assertNotEqual(0, collision.returncode)
            self.assertIn("not proven to be launcher-managed", collision.stderr)
            self.assertTrue(state_path(env, "autobyteus-server-7").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-7").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "buildx_buildkit_multi-platform-builder0").exists())
            assert_no_rm_calls(self, env)

    def test_targeted_destroy_refuses_duplicate_candidates_and_state_label_disagreement(self) -> None:
        with fake_docker_environment() as env:
            write_fake_container(env, "duplicate-a", "autobyteus-server-8")
            write_fake_container(env, "duplicate-b", "autobyteus-server-8")

            duplicate = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-8")
            self.assertNotEqual(0, duplicate.returncode)
            self.assertIn("multiple managed containers carry the exact launcher and node labels", duplicate.stderr)
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "duplicate-a").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "duplicate-b").exists())
            assert_no_rm_calls(self, env)

            write_node_state(env, "autobyteus-server-10", "state-container")
            write_fake_container(env, "state-container", "different-node")
            write_fake_container(env, "label-container", "autobyteus-server-10")

            disagreement = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-10")
            self.assertNotEqual(0, disagreement.returncode)
            self.assertIn("state and Docker labels disagree", disagreement.stderr)
            self.assertTrue(state_path(env, "autobyteus-server-10").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "state-container").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "label-container").exists())
            assert_no_rm_calls(self, env)

    def test_targeted_destroy_refuses_malformed_and_mismatched_state(self) -> None:
        with fake_docker_environment() as env:
            malformed = state_path(env, "autobyteus-server-11")
            malformed.parent.mkdir(parents=True)
            malformed.write_text("NODE_NAME='unclosed\n", encoding="utf-8")
            malformed_result = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-11")
            self.assertNotEqual(0, malformed_result.returncode)
            self.assertIn("launcher state is malformed", malformed_result.stderr)
            self.assertTrue(malformed.exists())

            write_node_state(env, "autobyteus-server-12", "container-12", node_name_field="other-node")
            mismatched_result = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-12")
            self.assertNotEqual(0, mismatched_result.returncode)
            self.assertIn("state does not identify that node", mismatched_result.stderr)
            self.assertTrue(state_path(env, "autobyteus-server-12").exists())
            assert_no_rm_calls(self, env)

    def test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            nodes_dir = state_path(env, "autobyteus-server-0").parent
            nodes_dir.chmod(0o500)
            try:
                result = run_launcher_unchecked(env, "destroy", "--name", "autobyteus-server-0")
            finally:
                nodes_dir.chmod(0o700)

            self.assertNotEqual(0, result.returncode)
            self.assertIn("Partial cleanup for autobyteus-server-0", result.stderr)
            self.assertIn("No rollback was attempted", result.stderr)
            self.assertTrue(state_path(env, "autobyteus-server-0").exists())
            self.assertFalse((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-0").exists())
            self.assertFalse(any(record[:2] == ["image", "rm"] for record in read_call_records(env)))

    def test_destroy_all_remains_explicit_and_volume_safe(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            write_fake_container(env, "unrelated-container", "unrelated-node", launcher_label="")

            result = run_launcher(env, "destroy", "--all")

            self.assertIn("Removed managed container autobyteus-server-0", result.stdout)
            self.assertIn("Removed managed container autobyteus-server-1", result.stdout)
            self.assertFalse((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-0").exists())
            self.assertFalse((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "autobyteus-server-1").exists())
            self.assertTrue((Path(env["FAKE_DOCKER_ROOT"]) / "containers" / "unrelated-container").exists())
            self.assertFalse(any(state_path(env, node).exists() for node in ("autobyteus-server-0", "autobyteus-server-1")))
            assert_no_volume_or_prune_calls(self, env)

    def test_destroy_selector_preflight_happens_before_state_or_docker_setup(self) -> None:
        invalid_forms = (
            ("destroy",),
            ("destroy", "--all", "--name", "autobyteus-server-0"),
            ("destroy", "--name"),
            ("destroy", "--name", "autobyteus-server-0", "extra"),
            ("destroy", "--name", "!!!"),
        )
        for args in invalid_forms:
            with self.subTest(args=args), fake_docker_environment() as env:
                result = run_launcher_unchecked(env, *args)
                self.assertNotEqual(0, result.returncode)
                self.assertFalse(Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]).exists())
                self.assertEqual([], read_call_records_or_empty(env))

    def test_new_container_adds_bind_mounts_without_removing_named_volumes(self) -> None:
        with fake_docker_environment() as env:
            shared_root = Path(env["AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR"])

            result = run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            self.assertIn("Started autobyteus-server-0", result.stdout)
            self.assertIn("/home/autobyteus/workspace", result.stdout)
            self.assertIn("/home/autobyteus/shared", result.stdout)
            run_args = read_last_run_args(env)
            # FU-004 (autobyteus-344): a new node gets no `<node>-workspace` volume.
            self.assertFalse(any(arg.endswith(":/app/autobyteus-server-ts/workspace") for arg in run_args), run_args)
            self.assertNotIn("autobyteus-server-0-workspace", fake_volume_names(env))
            self.assertIn("autobyteus-server-0-data:/home/autobyteus/data", run_args)
            self.assertIn("autobyteus-server-0-root-home:/root", run_args)
            self.assertIn("autobyteus-server-0-chromium-profile:/home/vncuser/.config/chromium", run_args)
            self.assertIn("autobyteus-server-0-server-packages:/home/autobyteus/server-packages", run_args)
            self.assertIn("AUTOBYTEUS_TEMP_WORKSPACE_DIR=/home/autobyteus/workspace", run_args)
            self.assertIn("--cap-add", run_args)
            self.assertIn("SYS_ADMIN", run_args)
            self.assertIn("--security-opt", run_args)
            self.assertIn("seccomp=unconfined", run_args)
            assert_publishes_only_backend(self, run_args)
            assert_no_database_env(self, run_args)
            self.assertFalse(any(arg.startswith(f"{REMOVED_NODE_PROFILE_ENV}=") for arg in run_args), run_args)
            self.assertFalse(any(arg.startswith(f"{REMOVED_PROFILE_LABEL}=") for arg in run_args), run_args)
            self.assertIn(
                f"type=bind,source={shared_root / 'nodes' / 'autobyteus-server-0'},target=/home/autobyteus/workspace",
                run_args,
            )
            self.assertIn(
                f"type=bind,source={shared_root / 'shared'},target=/home/autobyteus/shared",
                run_args,
            )
            self.assertTrue((shared_root / "nodes" / "autobyteus-server-0").is_dir())
            self.assertTrue((shared_root / "shared").is_dir())

            state_file = Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]) / "nodes" / "autobyteus-server-0.env"
            state_text = state_file.read_text(encoding="utf-8")
            self.assertIn("IMAGE_REF=autobyteus/test:v1", state_text)
            self.assertRegex(state_text, r"CONFIG_HASH=[0-9a-f]{64}")
            self.assertNotIn(REMOVED_STATE_FIELD, state_text)
            assert_state_has_only_backend_port(self, state_text)
            assert_no_removed_port_output(self, result.stdout)

    def test_nas_27_publishes_the_node_on_this_computer_and_its_tailscale_address_only(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            self.assertEqual(["127.0.0.1:8001:8000"], published_ports(read_last_run_args(env)))
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=True)
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            self.assertEqual(["127.0.0.1:8001:8000", "100.88.1.2:8001:8000"], published_ports(read_last_run_args(env)))

    def test_allow_local_network_publishes_on_every_address_and_is_kept_for_recreates(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            result = run_launcher(env, "new-container", "--allow-local-network", "--image", "autobyteus/test", "--tag", "v1")
            self.assertEqual(["8001:8000"], published_ports(read_last_run_args(env)))
            self.assertIn("Access code for autobyteus-server-0: abps_fake-autobyteus-server-0", result.stdout)
            state = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            self.assertEqual("1", read_state_value(state, "ALLOW_LOCAL_NETWORK"))
            refused = run_launcher_unchecked(env, "upgrade", "--all", "--allow-local-network")
            self.assertNotEqual(0, refused.returncode)
            self.assertIn("--allow-local-network applies only to new-container", refused.stderr)

    def test_allow_local_network_is_kept_when_upgrade_all_recreates_the_node(self) -> None:
        # autobyteus-437 API/E2E: a node created with --allow-local-network keeps publishing on every address when a plain
        # `upgrade --all` recreates it for a new image; a node created without it keeps this computer and Tailscale only.
        with fake_docker_environment(controlled_busy_ports=()) as env:
            set_tailscale(env, on=True)
            run_launcher(env, "new-container", "--allow-local-network", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            created = len(read_run_arg_records(env))
            run_launcher(env, "upgrade", "--all", "--image", "autobyteus/test", "--tag", "v2")
            recreated = read_run_arg_records(env)[created:]
            published = {record[record.index("--name") + 1]: published_ports(record) for record in recreated}
            for record in recreated:
                assert_no_database_env(self, record)
            self.assertEqual(["8001:8000"], published["autobyteus-server-0"])
            self.assertEqual(["127.0.0.1:8002:8000", "100.88.1.2:8002:8000"], published["autobyteus-server-1"])
            state = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            self.assertEqual("1", read_state_value(state, "ALLOW_LOCAL_NETWORK"))

    def test_nas_03_nas_32_access_code_prints_a_code_from_the_node_and_writes_it_nowhere(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            created = run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            self.assertIn("Access code for autobyteus-server-0: abps_fake-autobyteus-server-0", created.stdout)
            self.assertIn("Valid once, until 2026-11-08T10:30:00.000Z", created.stdout)
            again = run_launcher(env, "access-code", "--name", "autobyteus-server-0")
            self.assertIn("Access code for autobyteus-server-0: abps_fake-autobyteus-server-0", again.stdout)
            self.assertEqual(1, len(read_run_arg_records(env)))  # nothing changed: no recreate
            for path in Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]).rglob("*"):
                if path.is_file():
                    self.assertNotIn("abps_fake", path.read_text(encoding="utf-8", errors="ignore"))

    def test_nas_34_access_code_first_recreates_a_node_published_by_an_older_launcher(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            write_v8_node(env, "autobyteus-server-0", backend_port=8001)
            result = run_launcher(env, "access-code", "--name", "autobyteus-server-0")
            self.assertIn("Access code for autobyteus-server-0", result.stdout)
            records = read_run_arg_records(env)
            self.assertEqual(1, len(records))
            self.assertEqual(["127.0.0.1:8001:8000"], published_ports(records[0]))
            assert_no_volume_or_prune_calls(self, env)

    def test_urls_and_help_name_backend_and_graphql_only(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            state_text = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            backend_port = read_state_value(state_text, "BACKEND_PORT")

            urls = run_launcher(env, "urls").stdout
            help_text = run_launcher(env, "help").stdout

            self.assertIn(f"Backend: http://localhost:{backend_port}", urls)
            self.assertIn(f"GraphQL: http://localhost:{backend_port}/graphql", urls)
            assert_no_removed_port_output(self, urls)
            self.assertIn("Show Backend and GraphQL URLs", help_text)
            assert_no_removed_port_output(self, help_text)

    def test_upgrade_recreates_a_v8_node_once_with_its_backend_port_and_volumes(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            write_v8_node(env, "autobyteus-server-0", backend_port=8001)

            first = run_launcher(env, "upgrade", "--all")

            self.assertIn("Recreating the container of autobyteus-server-0: the launcher configuration changed. Its named volumes are kept.", first.stdout)
            records = read_run_arg_records(env)
            self.assertEqual(1, len(records))
            run_args = records[0]
            self.assertEqual(["127.0.0.1:8001:8000"], published_ports(run_args))
            self.assertFalse(any(arg.startswith("AUTOBYTEUS_VNC_SERVER_HOSTS=") for arg in run_args), run_args)
            assert_no_database_env(self, run_args)
            for volume in ("workspace:/app/autobyteus-server-ts/workspace", "data:/home/autobyteus/data",
                           "root-home:/root", "chromium-profile:/home/vncuser/.config/chromium",
                           "server-packages:/home/autobyteus/server-packages"):
                self.assertIn(f"autobyteus-server-0-{volume}", run_args)
            assert_no_volume_or_prune_calls(self, env)
            self.assertEqual([], read_port_probe_receipts(env))
            state_text = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            self.assertEqual("8001", read_state_value(state_text, "BACKEND_PORT"))
            assert_state_has_only_backend_port(self, state_text)
            assert_no_removed_port_output(self, first.stdout)

            second = run_launcher(env, "upgrade", "--all")

            self.assertIn("autobyteus-server-0 is already running with the current image and launcher config.", second.stdout)
            self.assertEqual(1, len(read_run_arg_records(env)))

    def test_profile_option_is_rejected_as_unknown(self) -> None:
        with fake_docker_environment() as env:
            result = subprocess.run(
                [
                    str(BASH_LAUNCHER),
                    "new-container",
                    "--profile",
                    "standard",
                    "--image",
                    "autobyteus/test",
                    "--tag",
                    "v1",
                ],
                check=False,
                text=True,
                capture_output=True,
                env=env,
            )

            self.assertNotEqual(0, result.returncode)
            self.assertIn("Unknown new-container option(s): --profile standard", result.stderr)
            self.assertFalse((Path(env["FAKE_DOCKER_ROOT"]) / "run-args.nul").exists())

    def test_workspace_paths_and_storage_commands_report_the_launcher_owned_mapping(self) -> None:
        with fake_docker_environment() as env:
            shared_root = Path(env["AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR"])

            paths = run_launcher(env, "workspace", "paths", "--name", "My Node").stdout
            storage = run_launcher(env, "storage", "--name", "My Node").stdout

            self.assertIn(f"Shared workspace host root: {shared_root}", paths)
            self.assertIn(f"Node workspace host path: {shared_root / 'nodes' / 'my-node'}", paths)
            self.assertIn("Node workspace container path: /home/autobyteus/workspace", paths)
            self.assertIn("Shared folder container path: /home/autobyteus/shared", paths)
            self.assertIn("AUTOBYTEUS_TEMP_WORKSPACE_DIR=/home/autobyteus/workspace", paths)

            self.assertIn("my-node-data -> /home/autobyteus/data", storage)
            self.assertIn("my-node-root-home -> /root", storage)
            self.assertIn("my-node-chromium-profile -> /home/vncuser/.config/chromium", storage)
            self.assertIn("my-node-server-packages -> /home/autobyteus/server-packages", storage)
            self.assertNotIn("my-node-workspace", storage)
            self.assertIn(f"{shared_root / 'nodes' / 'my-node'} -> /home/autobyteus/workspace", storage)
            self.assertIn(f"{shared_root / 'shared'} -> /home/autobyteus/shared", storage)
            self.assertIn("workspace apply keeps the named volumes", storage)

            # A node that already has the old volume lists it, on its own line after the other named volumes.
            write_fake_volume(env, "my-node-workspace")
            storage = run_launcher(env, "storage", "--name", "My Node").stdout
            self.assertIn(
                "my-node-server-packages -> /home/autobyteus/server-packages (server packages the node installed in place, "
                "and the starter's update state)\n  my-node-workspace -> /app/autobyteus-server-ts/workspace "
                "(existing build/runtime workspace volume)\nHost bind mounts",
                storage,
            )

    def test_an_existing_node_keeps_its_workspace_volume_and_config_hash_fu004(self) -> None:
        """autobyteus-344 FU-004: the volume, the hash line and the storage line stay for a node that has the volume."""
        with fake_docker_environment() as env:
            write_fake_volume(env, "autobyteus-server-0-workspace")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_args = read_last_run_args(env)
            self.assertIn("autobyteus-server-0-workspace:/app/autobyteus-server-ts/workspace", run_args)
            label_with_volume = next(arg for arg in run_args if arg.startswith("com.autobyteus.configHash="))

            # Its next upgrade finds the same configuration: no recreation.
            result = run_launcher(env, "upgrade", "--all")
            self.assertNotIn("Recreating the container of autobyteus-server-0", result.stdout)
            self.assertEqual(1, len(read_run_arg_records(env)))
            assert_no_volume_or_prune_calls(self, env)

        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            label_without_volume = next(arg for arg in read_last_run_args(env) if arg.startswith("com.autobyteus.configHash="))
            self.assertNotEqual(label_with_volume, label_without_volume)

    def test_workspace_apply_all_recreates_stale_containers_with_current_bind_mounts(self) -> None:
        with fake_docker_environment() as env:
            original_shared_root = Path(env["AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR"])
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            current_shared_root = original_shared_root.parent / "shared-workspace-current"
            env["AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR"] = str(current_shared_root)
            result = run_launcher(env, "workspace", "apply", "--all")

            self.assertIn("Applying shared workspace bind mounts to autobyteus-server-0", result.stdout)
            self.assertIn("Recreating the container of autobyteus-server-0: the launcher configuration changed. Its named volumes are kept.", result.stdout)
            run_args = read_last_run_args(env)
            self.assertIn("autobyteus-server-0-data:/home/autobyteus/data", run_args)
            self.assertIn("autobyteus-server-0-chromium-profile:/home/vncuser/.config/chromium", run_args)
            self.assertIn(
                f"type=bind,source={current_shared_root / 'nodes' / 'autobyteus-server-0'},target=/home/autobyteus/workspace",
                run_args,
            )
            self.assertIn(
                f"type=bind,source={current_shared_root / 'shared'},target=/home/autobyteus/shared",
                run_args,
            )
            self.assertTrue((current_shared_root / "nodes" / "autobyteus-server-0").is_dir())
            self.assertTrue((current_shared_root / "shared").is_dir())

    def test_upgrade_all_preserves_each_node_saved_image_ref_by_default(self) -> None:
        with fake_docker_environment() as env:
            create_mixed_image_nodes(env)
            call_count_before_upgrade = len(read_call_records(env))

            result = run_launcher(env, "upgrade", "--all")

            self.assertIn("Checking image autobyteus/test:latest", result.stdout)
            self.assertIn("Checking image autobyteus/test:latest-zh", result.stdout)
            self.assertEqual("autobyteus/test:latest", read_state_image_ref(env, "autobyteus-server-0"))
            self.assertEqual("autobyteus/test:latest-zh", read_state_image_ref(env, "autobyteus-server-1"))
            upgrade_pulls = [
                record
                for record in read_call_records(env)[call_count_before_upgrade:]
                if record[:1] == ["pull"]
            ]
            self.assertEqual(
                [["pull", "autobyteus/test:latest"], ["pull", "autobyteus/test:latest-zh"]],
                upgrade_pulls,
            )

    def test_upgrade_all_with_explicit_tag_retargets_all_nodes(self) -> None:
        with fake_docker_environment() as env:
            create_mixed_image_nodes(env)
            call_count_before_upgrade = len(read_call_records(env))

            result = run_launcher(env, "upgrade", "--all", "--tag", "latest-zh")

            self.assertIn("Checking image autobyteus/autobyteus-server:latest-zh", result.stdout)
            self.assertEqual("autobyteus/autobyteus-server:latest-zh", read_state_image_ref(env, "autobyteus-server-0"))
            self.assertEqual("autobyteus/autobyteus-server:latest-zh", read_state_image_ref(env, "autobyteus-server-1"))
            upgrade_pulls = [
                record
                for record in read_call_records(env)[call_count_before_upgrade:]
                if record[:1] == ["pull"]
            ]
            self.assertEqual(
                [
                    ["pull", "autobyteus/autobyteus-server:latest-zh"],
                    ["pull", "autobyteus/autobyteus-server:latest-zh"],
                ],
                upgrade_pulls,
            )

    def test_upgrade_all_follows_the_beta_track_after_a_one_time_switch(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container")
            run_launcher(env, "new-container")
            default_ref = "autobyteus/autobyteus-server:latest"
            beta_ref = "autobyteus/autobyteus-server:beta"
            self.assertEqual(default_ref, read_state_image_ref(env, "autobyteus-server-0"))

            def pulls_during(*args: str) -> list[list[str]]:
                before = len(read_call_records(env))
                run_launcher(env, *args)
                return [record for record in read_call_records(env)[before:] if record[:1] == ["pull"]]

            # Nodes on latest stay on the stable track (AC-015).
            self.assertEqual([["pull", default_ref]] * 2, pulls_during("upgrade", "--all"))
            # One switch saves :beta; later plain upgrades keep following it (AC-016).
            self.assertEqual([["pull", beta_ref]] * 2, pulls_during("upgrade", "--all", "--tag", "beta"))
            self.assertEqual([["pull", beta_ref]] * 2, pulls_during("upgrade", "--all"))
            self.assertEqual(beta_ref, read_state_image_ref(env, "autobyteus-server-1"))
            # Returning to stable is the same explicit switch.
            self.assertEqual([["pull", default_ref]] * 2, pulls_during("upgrade", "--all", "--tag", "latest"))
            self.assertEqual(default_ref, read_state_image_ref(env, "autobyteus-server-0"))

    def test_upgrade_all_with_explicit_image_retargets_all_nodes(self) -> None:
        with fake_docker_environment() as env:
            create_mixed_image_nodes(env)
            call_count_before_upgrade = len(read_call_records(env))

            result = run_launcher(env, "upgrade", "--all", "--image", "autobyteus/custom-server:latest-zh")

            self.assertIn("Checking image autobyteus/custom-server:latest-zh", result.stdout)
            self.assertEqual("autobyteus/custom-server:latest-zh", read_state_image_ref(env, "autobyteus-server-0"))
            self.assertEqual("autobyteus/custom-server:latest-zh", read_state_image_ref(env, "autobyteus-server-1"))
            upgrade_pulls = [
                record
                for record in read_call_records(env)[call_count_before_upgrade:]
                if record[:1] == ["pull"]
            ]
            self.assertEqual(
                [
                    ["pull", "autobyteus/custom-server:latest-zh"],
                    ["pull", "autobyteus/custom-server:latest-zh"],
                ],
                upgrade_pulls,
            )

    def test_bash_curl_pipe_mode_resolves_modules_from_source_base(self) -> None:
        with fake_docker_environment() as env:
            env["AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE"] = (REPO_ROOT / "scripts/public/docker").resolve().as_uri()

            result = subprocess.run(
                ["bash", "-s", "--", "storage", "--name", "Pipe Node"],
                input=BASH_LAUNCHER.read_text(encoding="utf-8"),
                check=True,
                text=True,
                capture_output=True,
                env=env,
            )

            self.assertIn("AutoByteus Docker storage: pipe-node", result.stdout)
            self.assertIn("pipe-node-chromium-profile -> /home/vncuser/.config/chromium", result.stdout)

    def test_bash_install_writes_entry_and_modules_for_installed_cli(self) -> None:
        with fake_docker_environment() as env:
            install_dir = Path(env["FAKE_DOCKER_ROOT"]).parent / "install bin"
            env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
            env["AUTOBYTEUS_DOCKER_INSTALL_SOURCE_URL"] = BASH_LAUNCHER.resolve().as_uri()

            install = subprocess.run(
                [str(BASH_LAUNCHER), "install"],
                check=True,
                text=True,
                capture_output=True,
                env=env,
            )
            self.assertIn("Installed AutoByteus Docker launcher", install.stdout)
            self.assertIn(f"Direct path: {shlex.quote(str(install_dir / 'autobyteus-docker'))} new-container", install.stdout)
            self.assertIn(f"export PATH={shlex.quote(str(install_dir))}:\"$PATH\"", install.stdout)

            installed_entry = install_dir / "autobyteus-docker"
            installed_modules = install_dir / "autobyteus-docker.d" / "bash"
            self.assertTrue(installed_entry.is_file())
            for module in ("core.sh", "docker-runtime.sh", "vpn.sh", "commands.sh"):
                self.assertTrue((installed_modules / module).is_file(), module)

            result = subprocess.run(
                [str(installed_entry), "storage", "--name", "Installed Node"],
                check=True,
                text=True,
                capture_output=True,
                env=env,
            )
            self.assertIn("AutoByteus Docker storage: installed-node", result.stdout)
            self.assertIn("installed-node-chromium-profile -> /home/vncuser/.config/chromium", result.stdout)

    def test_bash_install_when_path_missing_updates_profile_and_prints_current_shell_guidance(self) -> None:
        with fake_docker_environment() as env:
            install_dir = Path(env["FAKE_DOCKER_ROOT"]).parent / "profile install"
            env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
            env["AUTOBYTEUS_DOCKER_INSTALL_SOURCE_URL"] = BASH_LAUNCHER.resolve().as_uri()
            env["SHELL"] = "/bin/bash"

            install = subprocess.run(
                [str(BASH_LAUNCHER), "install"],
                check=True,
                text=True,
                capture_output=True,
                env=env,
            )

            installed_entry = install_dir / "autobyteus-docker"
            profile = Path(env["HOME"]) / ".bashrc"
            profile_text = profile.read_text(encoding="utf-8")
            self.assertTrue(installed_entry.is_file())
            self.assertIn("Install directory is not on this shell's PATH", install.stdout)
            self.assertIn("Updated shell profile with an AutoByteus PATH block", install.stdout)
            self.assertIn(f"Direct path: {shlex.quote(str(installed_entry))} new-container", install.stdout)
            self.assertIn(f"export PATH={shlex.quote(str(install_dir))}:\"$PATH\"", install.stdout)
            self.assertIn("cannot change the PATH of the terminal", install.stdout)
            self.assertNotIn("Persistent PATH setup (copy/paste", install.stdout)
            self.assertEqual(1, profile_text.count("# >>> autobyteus-docker PATH >>>"))
            self.assertIn(f"autobyteus_docker_bin={shlex.quote(str(install_dir))}", profile_text)

    def test_bash_install_path_profile_update_is_idempotent(self) -> None:
        with fake_docker_environment() as env:
            install_dir = Path(env["FAKE_DOCKER_ROOT"]).parent / "install-bin"
            env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
            env["AUTOBYTEUS_DOCKER_INSTALL_SOURCE_URL"] = BASH_LAUNCHER.resolve().as_uri()
            env["SHELL"] = "/bin/bash"

            subprocess.run([str(BASH_LAUNCHER), "install"], check=True, text=True, capture_output=True, env=env)
            second = subprocess.run([str(BASH_LAUNCHER), "install"], check=True, text=True, capture_output=True, env=env)

            profile_text = (Path(env["HOME"]) / ".bashrc").read_text(encoding="utf-8")
            self.assertIn("Persistent PATH already appears configured", second.stdout)
            self.assertEqual(1, profile_text.count("# >>> autobyteus-docker PATH >>>"))
            self.assertEqual(1, profile_text.count("# <<< autobyteus-docker PATH <<<"))

    def test_bash_install_no_update_path_skips_profile_write(self) -> None:
        with fake_docker_environment() as env:
            install_dir = Path(env["FAKE_DOCKER_ROOT"]).parent / "install bin's"
            env["AUTOBYTEUS_DOCKER_INSTALL_DIR"] = str(install_dir)
            env["AUTOBYTEUS_DOCKER_INSTALL_SOURCE_URL"] = BASH_LAUNCHER.resolve().as_uri()
            env["SHELL"] = "/bin/bash"

            install = subprocess.run(
                [str(BASH_LAUNCHER), "install", "--no-update-path"],
                check=True,
                text=True,
                capture_output=True,
                env=env,
            )

            profile = Path(env["HOME"]) / ".bashrc"
            profile_text = profile.read_text(encoding="utf-8") if profile.exists() else ""
            export_line = f"export PATH={entry_shell_quote(str(install_dir))}:\"$PATH\""
            self.assertIn("Persistent PATH update skipped by request", install.stdout)
            self.assertIn(export_line, install.stdout)
            self.assertIn("Persistent PATH setup (copy/paste for future shells):", install.stdout)
            self.assertIn(f"autobyteus_docker_profile={entry_shell_quote(str(profile))}", install.stdout)
            self.assertIn(f"autobyteus_docker_path_line={entry_shell_quote(export_line)}", install.stdout)
            self.assertIn('grep -qxF "$autobyteus_docker_path_line" "$autobyteus_docker_profile"', install.stdout)
            self.assertIn('source "$autobyteus_docker_profile"', install.stdout)
            self.assertNotIn("# >>> autobyteus-docker PATH >>>", profile_text)

    def test_new_containers_prefer_sequential_friendly_ports(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            for _ in range(3):
                run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            records = read_run_arg_records(env)
            self.assertEqual(3, len(records))
            expected_mappings = [["127.0.0.1:8001:8000"], ["127.0.0.1:8002:8000"], ["127.0.0.1:8003:8000"]]
            self.assertEqual([r[r.index("--name") + 1] for r in records],
                             [f"autobyteus-server-{i}" for i in range(3)])
            self.assertEqual(expected_mappings, [published_ports(record) for record in records])
            queries = assert_port_probe_receipts(self, env)
            self.assertEqual([8001, 8002, 8003], [query["port"] for query in queries])
            self.assertTrue(all(query["available"] for query in queries))

    def test_preferred_port_collision_falls_back_for_that_service(self) -> None:
        with fake_docker_environment() as env:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as held:
                try:
                    held.bind(("127.0.0.1", 8001))
                except OSError:
                    self.skipTest("port 8001 is not available for collision test setup")
                held.listen(1)

                run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            run_args = read_last_run_args(env)
            state_text = (Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]) / "nodes" / "autobyteus-server-0.env").read_text(encoding="utf-8")
            self.assertNotIn("127.0.0.1:8001:8000", run_args)
            self.assertNotEqual("8001", read_state_value(state_text, "BACKEND_PORT"))
            assert_publishes_only_backend(self, run_args)

    def test_bind_failure_retry_uses_random_ports_after_first_friendly_attempt(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            env["FAKE_DOCKER_FAIL_FIRST_RUN_BIND"] = "1"

            result = run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            records = read_run_arg_records(env)
            self.assertEqual(2, len(records))
            self.assertIn("Port bind failed; retrying with fresh ports", result.stdout)
            self.assertEqual(["127.0.0.1:8001:8000"], published_ports(records[0]))
            self.assertNotIn("127.0.0.1:8001:8000", records[1])
            assert_publishes_only_backend(self, records[1])
            self.assertEqual([r[r.index("--name") + 1] for r in records], ["autobyteus-server-0"] * 2)
            queries = assert_port_probe_receipts(self, env)
            self.assertEqual(2, len(queries))
            self.assertEqual([8001], [query["port"] for query in queries[:1]])
            retry_ports = [int(mapping.split(":")[-2]) for mapping in published_ports(records[1])]
            self.assertEqual(retry_ports, [query["port"] for query in queries[1:]])
            self.assertEqual(1, sum(r["kind"] == "random-delegated" for r in read_port_probe_receipts(env)))

    def test_controlled_busy_preferred_port_uses_real_random_fallback(self) -> None:
        with fake_docker_environment(controlled_busy_ports=(8001,)) as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            records = read_run_arg_records(env)
            self.assertEqual(1, len(records))
            self.assertEqual("autobyteus-server-0", records[0][records[0].index("--name") + 1])
            state = state_path(env, "autobyteus-server-0").read_text(encoding="utf-8")
            backend_port = int(read_state_value(state, "BACKEND_PORT"))
            self.assertNotEqual(8001, backend_port)
            self.assertIn(f"127.0.0.1:{backend_port}:8000", records[0])
            self.assertEqual([f"127.0.0.1:{backend_port}:8000"], published_ports(records[0]))
            queries = assert_port_probe_receipts(self, env)
            self.assertEqual([8001, backend_port], [q["port"] for q in queries])
            self.assertEqual([False, True], [q["available"] for q in queries])
            self.assertEqual(1, sum(r["kind"] == "random-delegated" for r in read_port_probe_receipts(env)))

    def test_port_probe_double_delegates_python_and_rejects_probe_drift(self) -> None:
        with fake_docker_environment(controlled_busy_ports=()) as env:
            probe = Path(env["FAKE_DOCKER_ROOT"]).parent / "bin/python3"
            delegated = subprocess.run([str(probe), "-c", "import sys; print(sys.executable)"],
                                       env=env, text=True, capture_output=True, check=True)
            self.assertEqual(Path(sys.executable).resolve(), Path(delegated.stdout.strip()).resolve())
            other_python = subprocess.run([str(probe), "-c", "import sys; print(sys.argv[1])", "8001"],
                                          env=env, text=True, capture_output=True, check=True)
            self.assertEqual("8001", other_python.stdout.strip())
            subprocess.run([str(probe), "-c", PORT_BIND_PROBE, "8001"], env=env, check=True)
            self.assertEqual([8001], [q["port"] for q in assert_port_probe_receipts(self, env)])
            for args in (("-c", PORT_BIND_PROBE.replace("s.bind(", "s.connect("), "8001"),
                         ("-c", PORT_BIND_PROBE, "8001", "unexpected")):
                result = subprocess.run([str(probe), *args], env=env, text=True, capture_output=True)
                self.assertEqual(93, result.returncode)
                self.assertIn("Port availability probe drift", result.stderr)
            self.assertEqual(2, sum(r["kind"] == "drift" for r in read_port_probe_receipts(env)))
            with self.assertRaisesRegex(AssertionError, "Port availability probe drift"):
                assert_port_probe_receipts(self, env)

    def test_read_only_discovery_commands_default_to_all_nodes(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            for args in (("urls",), ("ports",), ("workspace", "paths"), ("storage",)):
                with self.subTest(args=args):
                    output = run_launcher(env, *args).stdout
                    self.assertIn("autobyteus-server-0", output)
                    self.assertIn("autobyteus-server-1", output)

    def test_read_only_discovery_commands_keep_explicit_single_node_output(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            urls = run_launcher(env, "urls", "autobyteus-server-1").stdout
            paths = run_launcher(env, "workspace", "paths", "--name", "autobyteus-server-1").stdout
            storage = run_launcher(env, "storage", "--name", "autobyteus-server-1").stdout

            for output in (urls, paths, storage):
                self.assertIn("autobyteus-server-1", output)
                self.assertNotIn("autobyteus-server-0", output)

    def test_read_only_discovery_commands_reject_all_with_name(self) -> None:
        with fake_docker_environment() as env:
            for args in (
                ("urls", "--all", "--name", "autobyteus-server-1"),
                ("ports", "--all", "autobyteus-server-1"),
                ("workspace", "paths", "--all", "--name", "autobyteus-server-1"),
                ("storage", "--all", "--name", "autobyteus-server-1"),
            ):
                with self.subTest(args=args):
                    result = subprocess.run(
                        [str(BASH_LAUNCHER), *args],
                        check=False,
                        text=True,
                        capture_output=True,
                        env=env,
                    )
                    self.assertNotEqual(0, result.returncode)
                    self.assertIn("does not accept --all", result.stderr)

    def test_mutating_commands_do_not_default_to_all_nodes(self) -> None:
        with fake_docker_environment() as env:
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")
            run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "v1")

            apply = run_launcher(env, "workspace", "apply")
            self.assertIn("Applying shared workspace bind mounts to autobyteus-server-0", apply.stdout)
            self.assertNotIn("Applying shared workspace bind mounts to autobyteus-server-1", apply.stdout)

            for args in (("upgrade",), ("destroy",)):
                with self.subTest(args=args):
                    result = subprocess.run(
                        [str(BASH_LAUNCHER), *args],
                        check=False,
                        text=True,
                        capture_output=True,
                        env=env,
                    )
                    self.assertNotEqual(0, result.returncode)
                    if args == ("destroy",):
                        self.assertIn("requires exactly one of --all or --name", result.stderr)
                    else:
                        self.assertIn("rerun with --all", result.stderr)

    def test_powershell_launcher_matches_the_shared_workspace_cli_contract(self) -> None:
        bash_text = read_combined_text(BASH_LAUNCHER_SOURCES)
        powershell_text = read_combined_text(POWERSHELL_LAUNCHER_SOURCES)

        for text in (bash_text, powershell_text):
            self.assertIn("v11", text)
            self.assertNotIn('"v10"', text)
            self.assertNotIn("'v10'", text)
            self.assertNotIn('"v9"', text)
            self.assertNotIn("v8", text)
            self.assertIn(":8000", text)
            self.assertIn("Show Backend and GraphQL URLs", text)
            for removed in (":5900", ":6080", ":9223", "5908", "9228", "noVNC", "Chrome debug", "VNC Viewer",
                            "AUTOBYTEUS_VNC_SERVER_HOSTS"):
                self.assertNotIn(removed, text)
            self.assertNotRegex(text, r"\b(VNC_PORT|NOVNC_PORT|DEBUG_PORT|vncPort|noVncPort|debugPort)\b")
            self.assertIn("server_packages_volume", text)
            self.assertIn("server_packages_target", text)
            self.assertIn("-server-packages", text)
            self.assertIn("/home/autobyteus/server-packages", text)
            self.assertNotIn(REMOVED_NODE_PROFILE_ENV, text)
            self.assertNotIn(REMOVED_PROFILE_LABEL, text)
            self.assertIn("saved image refs", text)
            self.assertIn("chromium_profile_volume", text)
            self.assertIn("chromium_profile_target", text)
            self.assertIn("-chromium-profile", text)
            self.assertIn("/home/vncuser/.config/chromium", text)
            self.assertIn("/home/autobyteus/workspace", text)
            self.assertIn("/home/autobyteus/shared", text)
            self.assertIn("AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR", text)
            self.assertIn("AUTOBYTEUS_DOCKER_MODULE_SOURCE_BASE", text)
            self.assertIn("AUTOBYTEUS_TEMP_WORKSPACE_DIR", text)
            self.assertIn("workspace paths", text)
            self.assertIn("workspace apply", text)
            self.assertIn("storage", text)
            self.assertIn("type=bind,source=", text)
            self.assertIn("destroy --name <node>", text)
            self.assertIn("multiple managed containers carry the exact launcher and node labels", text)
            self.assertIn("launcher state and Docker labels disagree", text)
            self.assertIn("Partial cleanup", text)
            self.assertIn("No rollback", text)
        self.assertIn("image_ref_override_explicit", bash_text)
        self.assertIn("upgrade_image_ref_for_node", bash_text)
        self.assertIn('-p "${BACKEND_PORT}:8000"', bash_text)
        self.assertIn("'-p', \"$($State.backendPort):8000\"", powershell_text)
        self.assertIn("imageRefOverrideExplicit", powershell_text)
        self.assertIn("Get-UpgradeImageRefForNode", powershell_text)
        self.assertIn("exact_managed_container_names", bash_text)
        self.assertIn("Get-ExactManagedContainerNames", powershell_text)
        self.assertIn("remove_state_file_checked", bash_text)
        self.assertIn("Remove-NodeStateChecked", powershell_text)

    def test_public_docker_docs_keep_targeted_destroy_and_buildx_ownership_boundary(self) -> None:
        for path in (REPO_ROOT / "README.md", REPO_ROOT / "autobyteus-server-ts/README.md", REPO_ROOT / "autobyteus-server-ts/docker/README.md"):
            with self.subTest(path=path.relative_to(REPO_ROOT)):
                text = path.read_text(encoding="utf-8")
                self.assertIn("autobyteus-docker destroy --name", text)
                self.assertIn("docker buildx rm multi-platform-builder", text)

    def test_public_launcher_source_files_stay_within_reviewable_size_guard(self) -> None:
        for path in PUBLIC_LAUNCHER_SOURCES:
            with self.subTest(path=path.relative_to(REPO_ROOT)):
                effective_lines = sum(1 for line in path.read_text(encoding="utf-8").splitlines() if line.strip())
                self.assertLessEqual(effective_lines, MAX_PUBLIC_LAUNCHER_SOURCE_LINES)

    def test_powershell_launcher_parses_when_pwsh_is_available(self) -> None:
        if not shutil.which("pwsh"):
            self.skipTest("pwsh is not installed")
        paths_literal = "@(" + ",".join(f"'{path}'" for path in POWERSHELL_LAUNCHER_SOURCES) + ")"
        subprocess.run(
            [
                "pwsh",
                "-NoLogo",
                "-NoProfile",
                "-Command",
                f"$paths={paths_literal}; foreach ($path in $paths) {{ $null=[scriptblock]::Create((Get-Content -Raw $path)) }}",
            ],
            check=True,
            text=True,
            capture_output=True,
        )


def read_state_value(state_text: str, key: str) -> str:
    prefix = f"{key}="
    for line in state_text.splitlines():
        if line.startswith(prefix):
            return line[len(prefix):]
    raise AssertionError(f"state key not found: {key}")


def launcher_state_root(env: dict[str, str]) -> Path:
    return Path(env.get("AUTOBYTEUS_DOCKER_STATE_DIR") or Path(env["HOME"]) / ".autobyteus" / "docker-server")


def state_path(env: dict[str, str], node_name: str) -> Path:
    return launcher_state_root(env) / "nodes" / f"{node_name}.env"


def write_node_state(
    env: dict[str, str],
    node_name: str,
    container_name: str,
    node_name_field: Optional[str] = None,
) -> None:
    path = state_path(env, node_name)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        "\n".join(
            (
                f"NODE_NAME={node_name_field or node_name}",
                f"CONTAINER_NAME={container_name}",
                "BACKEND_PORT=8001",
                "IMAGE_REF=autobyteus/test:v1",
                "CREATED_AT=2026-07-13T00:00:00Z",
                "CONFIG_HASH=fake-config-hash",
            )
        )
        + "\n",
        encoding="utf-8",
    )


def write_fake_container(
    env: dict[str, str],
    container_name: str,
    node_name: str,
    launcher_label: str = "server-docker",
    config_hash: str = "fake-config-hash",
    state_label: Optional[str] = None,
) -> None:
    """A container on the fake daemon; without state_label it is a node from before the state label (autobyteus-623)."""
    path = Path(env["FAKE_DOCKER_ROOT"]) / "containers" / container_name
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = [f"node_name={node_name}", f"launcher_label={launcher_label}", "image_id=sha256:fake-image", f"config_hash={config_hash}"]
    if state_label is not None:
        lines.append(f"state_label={state_label}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_fake_volume(env: dict[str, str], volume_name: str) -> None:
    path = Path(env["FAKE_DOCKER_ROOT"]) / "volumes" / volume_name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("", encoding="utf-8")


def fake_volume_names(env: dict[str, str]) -> set[str]:
    folder = Path(env["FAKE_DOCKER_ROOT"]) / "volumes"
    return {path.name for path in folder.iterdir()} if folder.exists() else set()


def read_fake_container(env: dict[str, str], container_name: str) -> dict[str, str]:
    path = Path(env["FAKE_DOCKER_ROOT"]) / "containers" / container_name
    return dict(line.split("=", 1) for line in path.read_text(encoding="utf-8").splitlines() if "=" in line)


def create_mixed_image_nodes(env: dict[str, str]) -> None:
    run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "latest")
    run_launcher(env, "new-container", "--image", "autobyteus/test", "--tag", "latest-zh")


def read_state_image_ref(env: dict[str, str], node_name: str) -> str:
    state_file = Path(env["AUTOBYTEUS_DOCKER_STATE_DIR"]) / "nodes" / f"{node_name}.env"
    return read_state_value(state_file.read_text(encoding="utf-8"), "IMAGE_REF")


def read_combined_text(paths: list[Path]) -> str:
    return "\n".join(path.read_text(encoding="utf-8") for path in paths)


def published_ports(args: list[str]) -> list[str]:
    return [args[i + 1] for i, arg in enumerate(args) if arg == "-p"]


def assert_publishes_only_backend(test: unittest.TestCase, args: list[str]) -> None:
    ports = published_ports(args)
    test.assertEqual(1, len(ports), ports)
    test.assertRegex(ports[0], r"^127\.0\.0\.1:[0-9]+:8000$")
    test.assertFalse(any(arg.startswith("AUTOBYTEUS_VNC_SERVER_HOSTS=") for arg in args), args)


def assert_state_has_only_backend_port(test: unittest.TestCase, state_text: str) -> None:
    keys = [line.split("=", 1)[0] for line in state_text.splitlines()]
    test.assertEqual(["BACKEND_PORT"], [key for key in keys if key.endswith("PORT")])


def assert_no_removed_port_output(test: unittest.TestCase, text: str) -> None:
    for removed in ("noVNC", "VNC:", "VNC Viewer", "Chrome debug", "debug URLs"):
        test.assertNotIn(removed, text)


def write_v8_node(env: dict[str, str], node_name: str, backend_port: int) -> None:
    """A node as the v8 launcher left it: backend and VNC Viewer ports saved, a v8 config-hash label."""
    path = state_path(env, node_name)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        "\n".join(
            (
                f"NODE_NAME={node_name}",
                f"CONTAINER_NAME={node_name}",
                f"BACKEND_PORT={backend_port}",
                "NOVNC_PORT=6080",
                "IMAGE_REF=autobyteus/test:v1",
                "CREATED_AT=2026-07-13T00:00:00Z",
                "CONFIG_HASH=v8-config-hash",
                "UPDATED_AT=2026-07-13T00:00:00Z",
            )
        )
        + "\n",
        encoding="utf-8",
    )
    write_fake_container(env, node_name, node_name, config_hash="v8-config-hash")
    write_fake_volume(env, f"{node_name}-workspace")  # every node before autobyteus-344 has it


def entry_shell_quote(value: str) -> str:
    return "'" + value.replace("'", "'\\''") + "'"


def run_launcher(env: dict[str, str], *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [str(BASH_LAUNCHER), *args],
        check=True,
        text=True,
        capture_output=True,
        env=env,
    )


def run_launcher_unchecked(env: dict[str, str], *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [str(BASH_LAUNCHER), *args],
        check=False,
        text=True,
        capture_output=True,
        env=env,
    )


def read_call_records_or_empty(env: dict[str, str]) -> list[list[str]]:
    calls_path = Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul"
    if not calls_path.exists():
        return []
    return read_call_records(env)


def assert_no_volume_or_prune_calls(test_case: unittest.TestCase, env: dict[str, str]) -> None:
    """No call creates, removes or prunes a volume; `volume inspect` only reads whether one exists (FU-004)."""
    test_case.assertFalse(
        any(
            (record[:1] == ["volume"] and record[1:2] != ["inspect"]) or "prune" in record
            for record in read_call_records_or_empty(env)
        )
    )


def assert_no_rm_calls(test_case: unittest.TestCase, env: dict[str, str]) -> None:
    test_case.assertFalse(any(record[:1] == ["rm"] for record in read_call_records_or_empty(env)))


# autobyteus-697 I-7 (FU-623-07): a node's server picks its own database. A public launcher's `docker run` never sets
# DB_TYPE or DATABASE_URL, in any form Docker takes (`-e NAME=…`, `-e NAME`, `--env NAME=…`, `--env=NAME=…`, `-eNAME=…`).
DATABASE_ENV_NAMES = ("DB_TYPE", "DATABASE_URL")


def database_env_in(run_args: list[str]) -> list[str]:
    found = []
    for index, arg in enumerate(run_args):
        if arg in ("-e", "--env") and index + 1 < len(run_args):
            value = run_args[index + 1]
        elif arg.startswith("--env="):
            value = arg[len("--env="):]
        elif arg.startswith("-e") and len(arg) > 2 and not arg.startswith("--"):
            value = arg[2:]
        else:
            continue
        if value.split("=", 1)[0] in DATABASE_ENV_NAMES:
            found.append(value)
    return found


def assert_no_database_env(test_case: unittest.TestCase, run_args: list[str]) -> None:
    test_case.assertEqual([], database_env_in(run_args), f"docker run sets a database variable: {run_args}")


def read_last_run_args(env: dict[str, str]) -> list[str]:
    records = read_run_arg_records(env)
    if not records:
        raise AssertionError("fake docker did not record a docker run invocation")
    return records[-1]


def read_run_arg_records(env: dict[str, str]) -> list[list[str]]:
    run_args_path = Path(env["FAKE_DOCKER_ROOT"]) / "run-args.nul"
    payload = run_args_path.read_bytes()
    records = [record for record in payload.split(b"\n--RUN--\n") if record]
    return [[arg.decode("utf-8") for arg in record.split(b"\0") if arg] for record in records]


def read_call_records(env: dict[str, str]) -> list[list[str]]:
    calls_path = Path(env["FAKE_DOCKER_ROOT"]) / "calls.nul"
    payload = calls_path.read_bytes()
    records = [record for record in payload.split(b"\n--CALL--\n") if record]
    return [[arg.decode("utf-8") for arg in record.split(b"\0") if arg] for record in records]


# Exact external Python invocations used by the unchanged launcher. Unknown
# bind-query drift fails the controlled fixture, never falls back to the host.
PORT_BIND_PROBE = ('import socket, sys\ns = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n'
                   'try:\n    s.bind(("127.0.0.1", int(sys.argv[1])))\n'
                   'except OSError:\n    sys.exit(1)\nfinally:\n    s.close()')
PORT_RANDOM_PROBE = ('import socket; s = socket.socket(socket.AF_INET, socket.SOCK_STREAM); '
                     's.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')


def write_port_probe_double(path: Path, receipts: Path, busy_ports: tuple[int, ...]) -> None:
    real_python = str(Path(sys.executable).resolve())
    receipts.write_text("", encoding="utf-8")
    path.write_text(f'''#!{real_python}
import json, os, sys
BIND_PROBE = {PORT_BIND_PROBE!r}
RANDOM_PROBE = {PORT_RANDOM_PROBE!r}
args = sys.argv[1:]
def record(item):
    with open({str(receipts)!r}, "a") as file:
        file.write(json.dumps(item) + "\\n")
def drift():
    record({{"kind": "drift", "args": args}})
    print("Port availability probe drift", file=sys.stderr)
    sys.exit(93)
if args[:2] == ["-c", BIND_PROBE]:
    if len(args) != 3 or not args[2].isdigit() or not 0 < int(args[2]) < 65536:
        drift()
    port = int(args[2])
    available = port not in {busy_ports!r}
    record({{"kind": "availability", "port": port, "available": available}})
    sys.exit(0 if available else 1)
if args[:1] == ["-c"] and len(args) > 1:
    if ("socket" in args[1] and ("bind" in args[1] or "sys.argv" in args[1])
            and args[1] != RANDOM_PROBE):
        drift()
record({{"kind": "random-delegated" if args == ["-c", RANDOM_PROBE] else "python-delegated"}})
os.execv({real_python!r}, [{real_python!r}, *args])
''', encoding="utf-8")
    path.chmod(0o755)


def read_port_probe_receipts(env: dict[str, str]) -> list[dict]:
    path = Path(env["FAKE_DOCKER_ROOT"]).parent / "port-probe.jsonl"
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]


def assert_port_probe_receipts(test: unittest.TestCase, env: dict[str, str]) -> list[dict]:
    receipts = read_port_probe_receipts(env)
    test.assertFalse(any(r["kind"] == "drift" for r in receipts), "Port availability probe drift")
    queries = [r for r in receipts if r["kind"] == "availability"]
    test.assertTrue(queries, "Controlled availability query was not used")
    return queries


TEST_ACCOUNT_WITHOUT_RECORD = "autobyteus-launcher-test-no-account"


class fake_docker_environment:
    """A launcher run that cannot reach a real Docker daemon (autobyteus-623 REQ-013): the fake `docker` first on PATH,
    DOCKER_HOST an unreachable socket in the test folder, no DOCKER_CONTEXT, DOCKER_CONFIG in the test folder.

    state (REQ-014):
      "default"      the launcher's default state directory. A fake `id` names an account without an OS record, so the
                     launcher takes the account home from HOME (the scratch home) and its default root is
                     <scratch home>/.autobyteus/docker-server, never the real one. AUTOBYTEUS_DOCKER_STATE_DIR names it.
      "temporary"    a state directory of its own (AUTOBYTEUS_DOCKER_STATE_DIR), with the same fake `id`.
      "scratch-home" the real `id` and a scratch HOME, no AUTOBYTEUS_DOCKER_STATE_DIR: the state root is
                     <scratch home>/.autobyteus/docker-server, which is not the account's default root.
    """

    def __init__(self, controlled_busy_ports: Optional[tuple[int, ...]] = None, state: str = "default") -> None:
        if state not in ("default", "temporary", "scratch-home"):
            raise ValueError(f"unknown launcher state: {state}")
        self.controlled_busy_ports = controlled_busy_ports
        self.state = state

    def __enter__(self) -> dict[str, str]:
        self._tmp = tempfile.TemporaryDirectory(prefix="autobyteus-launcher-test-")
        root = Path(self._tmp.name).resolve()
        self.fake_root = root / "fake-docker"
        fake_bin = root / "bin"
        home = root / "home"
        shared_root = root / "shared workspace"
        docker_config = root / "docker-config"
        published = root / "published-launcher"
        published.mkdir()
        self.fake_root.mkdir()
        fake_bin.mkdir()
        home.mkdir()
        docker_config.mkdir()
        write_fake_docker(fake_bin / "docker")
        write_fake_tailscale(fake_bin / "tailscale")
        write_fake_ifconfig(fake_bin / "ifconfig")
        if self.state != "scratch-home":
            write_fake_id(fake_bin / "id")
        if self.controlled_busy_ports is not None:
            write_port_probe_double(fake_bin / "python3", root / "port-probe.jsonl", self.controlled_busy_ports)
        env = os.environ.copy()
        env.pop("DOCKER_CONTEXT", None)
        env.pop("AUTOBYTEUS_DOCKER_STATE_DIR", None)
        env.update(
            {
                "PATH": f"{fake_bin}{os.pathsep}{env.get('PATH', '')}",
                "FAKE_DOCKER_ROOT": str(self.fake_root),
                "DOCKER_HOST": f"unix://{root / 'no-docker.sock'}",
                "DOCKER_CONFIG": str(docker_config),
                "HOME": str(home),
                "SHELL": "/bin/bash",
                "AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR": str(shared_root),
                # The launcher's published files (FU-009 reads launcher-revision.json there): a local folder, never
                # the network. A test writes the file there to publish a revision.
                "AUTOBYTEUS_DOCKER_PUBLIC_SOURCE_BASE": published.as_uri(),
            }
        )
        if self.state == "default":
            env["AUTOBYTEUS_DOCKER_STATE_DIR"] = str(home / ".autobyteus" / "docker-server")
        elif self.state == "temporary":
            env["AUTOBYTEUS_DOCKER_STATE_DIR"] = str(root / "state")
        return env

    def __exit__(self, exc_type, exc, tb) -> None:
        self._tmp.cleanup()


def write_fake_id(path: Path) -> None:
    """An `id` double: `id -un` names an account without an OS record; anything else runs the real `id`."""
    real_id = shutil.which("id") or "/usr/bin/id"
    path.write_text(
        f'#!/bin/sh\nif [ "$1" = "-un" ]; then echo {TEST_ACCOUNT_WITHOUT_RECORD}; exit 0; fi\nexec {shlex.quote(real_id)} "$@"\n',
        encoding="utf-8",
    )
    path.chmod(0o755)


def set_tailscale(env: dict[str, str], *, on: bool, address: str = "100.88.1.2") -> None:
    """Tailscale on this computer: its CLI names the address while it is on and while it is off, and only while it is on
    does a network interface have it (autobyteus-953, measured)."""
    env["FAKE_TAILSCALE_IP"] = address
    env["FAKE_INTERFACE_ADDRESSES"] = address if on else ""


def write_fake_tailscale(path: Path) -> None:
    """A Tailscale CLI double: `tailscale ip -4` prints FAKE_TAILSCALE_IP, whether or not an interface has it (nothing
    when unset: no Tailscale here)."""
    path.write_text('#!/usr/bin/env bash\n[[ "$1 $2" == "ip -4" && -n "${FAKE_TAILSCALE_IP:-}" ]] && printf "%s\\n" "$FAKE_TAILSCALE_IP"\nexit 0\n', encoding="utf-8")
    path.chmod(0o755)


def write_fake_ifconfig(path: Path) -> None:
    """An `ifconfig` double: this computer has 127.0.0.1 and FAKE_INTERFACE_ADDRESSES (space separated), written as
    macOS writes a point-to-point interface. The launcher reads Linux's `ip` beside it, where the host has one."""
    path.write_text(
        '#!/usr/bin/env bash\n'
        'printf "lo0: flags=8049<UP,LOOPBACK,RUNNING,MULTICAST> mtu 16384\\n\\tinet 127.0.0.1 netmask 0xff000000\\n"\n'
        'for address in ${FAKE_INTERFACE_ADDRESSES:-}; do\n'
        '  printf "utun4: flags=8051<UP,POINTOPOINT,RUNNING,MULTICAST> mtu 1280\\n\\tinet %s --> %s netmask 0xffffffff\\n" "$address" "$address"\n'
        'done\n',
        encoding="utf-8",
    )
    path.chmod(0o755)


def write_fake_docker(path: Path) -> None:
    path.write_text(
        r"""#!/usr/bin/env bash
set -euo pipefail
root="${FAKE_DOCKER_ROOT:?}"
mkdir -p "$root/containers"

record_call() { printf '%s\0' "$@" >> "$root/calls.nul"; printf '\n--CALL--\n' >> "$root/calls.nul"; }
container_file() { printf '%s/containers/%s\n' "$root" "$1"; }
read_meta() {
  local file
  file="$(container_file "$1")"
  [[ -f "$file" ]] || return 1
  # shellcheck disable=SC1090
  source "$file"
}

record_call "$@"

case "${1:-}" in
  info)
    exit 0
    ;;
  pull)
    printf 'pulled %s\n' "${2:-}"
    exit 0
    ;;
  image)
    if [[ "${2:-}" == "inspect" ]]; then
      printf 'sha256:fake-image\n'
      exit 0
    fi
    ;;
  container)
    if [[ "${2:-}" == "inspect" ]]; then
      [[ -f "$(container_file "${3:-}")" ]]
      exit $?
    fi
    ;;
  ps)
    filters=()
    shift
    while [[ $# -gt 0 ]]; do
      case "$1" in
        -a) shift ;;
        --filter) filters+=("${2:-}"); shift 2 ;;
        --format) shift 2 ;;
        *) shift ;;
      esac
    done
    shopt -s nullglob
    for file in "$root"/containers/*; do
      name="$(basename "$file")"
      read_meta "$name" || continue
      include=1
      for filter in "${filters[@]}"; do
        case "$filter" in
          label=com.autobyteus.launcher=*)
            expected="${filter#label=com.autobyteus.launcher=}"
            [[ "${launcher_label-server-docker}" == "$expected" ]] || include=0
            ;;
          label=com.autobyteus.nodeName=*)
            expected="${filter#label=com.autobyteus.nodeName=}"
            [[ "${node_name:-$name}" == "$expected" ]] || include=0
            ;;
          label=com.autobyteus.launcher.state=*)
            expected="${filter#label=com.autobyteus.launcher.state=}"
            [[ "${state_label:-}" == "$expected" ]] || include=0
            ;;
          label=*) ;;
        esac
      done
      [[ "$include" == "1" ]] && printf '%s\n' "$name"
    done
    exit 0
    ;;
  inspect)
    fmt=""
    name=""
    shift
    while [[ $# -gt 0 ]]; do
      case "$1" in
        --format) fmt="$2"; shift 2 ;;
        *) name="$1"; shift ;;
      esac
    done
    read_meta "$name" || exit 1
    case "$fmt" in
      *'.Image'*) printf '%s\n' "${image_id:-sha256:fake-image}" ;;
      *'.State.Running'*) if [[ -f "$root/stopped/$name" ]]; then printf 'false\n'; else printf 'true\n'; fi ;;
      *'.State.Status'*) if [[ -f "$root/stopped/$name" ]]; then printf 'exited\n'; else printf 'running\n'; fi ;;
      *'.State.ExitCode'*) printf '0\n' ;;
      *'.State.Error'*) printf '\n' ;;
      *'.Config.Labels'*'com.autobyteus.launcher.state'*) printf '%s\n' "${state_label:-<no value>}" ;;
      *'.Config.Labels'*'com.autobyteus.launcher'*) printf '%s\n' "${launcher_label-server-docker}" ;;
      *'.Config.Labels'*'com.autobyteus.nodeName'*) printf '%s\n' "${node_name:-$name}" ;;
      *'.Config.Labels'*'com.autobyteus.configHash'*) printf '%s\n' "${config_hash:-}" ;;
      *'{{json .State}}'*) printf '{"Running":true,"Status":"running","ExitCode":0,"Error":""}\n' ;;
      *) printf '\n' ;;
    esac
    exit 0
    ;;
  run)
    # `run --rm -p P:P/udp --entrypoint true <image>`: the launcher's check of a UDP port (autobyteus-945), answered
    # with Docker's own words for a taken port (FAKE_DOCKER_UDP_BUSY) or another failure (FAKE_DOCKER_PORT_CHECK_ERROR).
    if [[ "${2:-}" == "--rm" ]]; then
      udp="${4%%:*}"
      if [[ -n "${FAKE_DOCKER_PORT_CHECK_ERROR:-}" ]]; then
        printf 'docker: Error response from daemon: %s\n' "$FAKE_DOCKER_PORT_CHECK_ERROR" >&2
        exit 125
      fi
      if [[ "$udp" == "${FAKE_DOCKER_UDP_BUSY:-}" ]]; then
        printf 'docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint e (0): failed to bind host port 0.0.0.0:%s/udp: address already in use\n' "$udp" >&2
        exit 125
      fi
      exit 0
    fi
    printf '%s\0' "$@" >> "$root/run-args.nul"
    printf '\n--RUN--\n' >> "$root/run-args.nul"
    if [[ "${FAKE_DOCKER_FAIL_EVERY_RUN_BIND:-}" == "1" ]] || [[ "${FAKE_DOCKER_FAIL_FIRST_RUN_BIND:-}" == "1" && ! -f "$root/run-bind-failed-once" ]]; then
      touch "$root/run-bind-failed-once"
      printf 'Error response from daemon: Ports are not available: bind: address already in use\n' >&2
      exit 1
    fi
    # The node's container could not be started because its VPN port was taken meanwhile.
    for arg in "$@"; do
      if [[ -n "${FAKE_DOCKER_RUN_BIND_UDP:-}" && "$arg" == "${FAKE_DOCKER_RUN_BIND_UDP}:${FAKE_DOCKER_RUN_BIND_UDP}/udp" ]]; then
        printf 'docker: Error response from daemon: Bind for 0.0.0.0:%s failed: port is already allocated\n' "$FAKE_DOCKER_RUN_BIND_UDP" >&2
        exit 125
      fi
    done
    name=""
    node_name=""
    launcher_label="server-docker"
    state_label=""
    config_hash=""
    udp_port=""
    prev=""
    mkdir -p "$root/volumes"
    for arg in "$@"; do
      if [[ "$prev" == "--name" ]]; then name="$arg"; prev=""; continue; fi
      if [[ "$prev" == "-v" ]]; then touch "$root/volumes/${arg%%:*}"; prev=""; continue; fi
      if [[ "$prev" == "-p" ]]; then [[ "$arg" != */udp ]] || udp_port="${arg%%:*}"; prev=""; continue; fi
      if [[ "$prev" == "--label" ]]; then
        case "$arg" in
          com.autobyteus.launcher=*) launcher_label="${arg#*=}" ;;
          com.autobyteus.launcher.state=*) state_label="${arg#*=}" ;;
          com.autobyteus.nodeName=*) node_name="${arg#*=}" ;;
          com.autobyteus.configHash=*) config_hash="${arg#*=}" ;;
        esac
        prev=""
        continue
      fi
      case "$arg" in
        --name|--label|-v|-p) prev="$arg" ;;
      esac
    done
    [[ -n "$name" ]] || name="unnamed"
    {
      printf 'node_name=%q\n' "${node_name:-$name}"
      printf 'launcher_label=%q\n' "$launcher_label"
      [[ -z "$state_label" ]] || printf 'state_label=%q\n' "$state_label"
      printf 'image_id=%q\n' 'sha256:fake-image'
      printf 'config_hash=%q\n' "$config_hash"
      [[ -z "$udp_port" ]] || printf 'udp_port=%q\n' "$udp_port"
    } > "$(container_file "$name")"
    rm -f "$root/stopped/$name"
    # A published address this computer (or the machine Docker runs on) does not have: Docker refuses it in the words
    # measured on Docker Desktop for macOS (autobyteus-953), or in FAKE_DOCKER_MISSING_ADDRESS_ERROR, and the container
    # it created stays behind.
    if [[ -n "${FAKE_DOCKER_MISSING_ADDRESS:-}" ]]; then
      for arg in "$@"; do
        [[ "$arg" == "${FAKE_DOCKER_MISSING_ADDRESS}:"*":8000" ]] || continue
        mapping="${arg%:8000}"
        refusal="${FAKE_DOCKER_MISSING_ADDRESS_ERROR:-}"
        [[ -n "$refusal" ]] || refusal="ports are not available: exposing port TCP $mapping -> 127.0.0.1:0: listen tcp4 $mapping: bind: can't assign requested address"
        mkdir -p "$root/stopped"
        touch "$root/stopped/$name"
        printf 'docker: Error response from daemon: %s\n' "$refusal" >&2
        exit 125
      done
    fi
    printf 'fake-container-id\n'
    exit 0
    ;;
  volume)
    # `volume inspect <name>`: a volume exists once a `run -v <name>:…` created it, or a test wrote it (write_fake_volume).
    if [[ "${2:-}" == "inspect" ]]; then
      [[ -f "$root/volumes/${3:-}" ]]
      exit $?
    fi
    ;;
  rm)
    shift
    for arg in "$@"; do
      [[ "$arg" == "-f" ]] && continue
      if [[ "${FAKE_DOCKER_FAIL_RM:-}" == "$arg" ]]; then
        printf 'fake docker rm failure for %s\n' "$arg" >&2
        exit 1
      fi
      rm -f "$(container_file "$arg")"
    done
    exit 0
    ;;
  start|stop)
    if [[ "$1" == "start" ]]; then
      if [[ -n "${FAKE_DOCKER_START_MISSING_ADDRESS:-}" ]]; then
        printf 'Error response from daemon: ports are not available: exposing port TCP %s:8001 -> 127.0.0.1:0: listen tcp4 %s:8001: bind: can'\''t assign requested address\n' "$FAKE_DOCKER_START_MISSING_ADDRESS" "$FAKE_DOCKER_START_MISSING_ADDRESS" >&2
        exit 1
      fi
      if [[ -n "${FAKE_DOCKER_START_BIND_UDP:-}" ]]; then
        printf 'Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint %s (0): Bind for 0.0.0.0:%s failed: port is already allocated\n' "${2:-}" "$FAKE_DOCKER_START_BIND_UDP" >&2
        exit 1
      fi
      rm -f "$root/stopped/${2:-}"
    fi
    printf '%s\n' "${2:-}"
    exit 0
    ;;
  port)
    # `port <container> <p>/udp`: answers for a running container that publishes it, as Docker does.
    name="$2"
    read_meta "$name" || exit 1
    if [[ ! -f "$root/stopped/$name" && "${udp_port:-}/udp" == "$3" ]]; then
      printf '0.0.0.0:%s\n' "$udp_port"
      exit 0
    fi
    printf "no public port '%s' published for %s\n" "$3" "$name" >&2
    exit 1
    ;;
  logs)
    printf 'fake logs\n'
    exit 0
    ;;
  exec)
    # `exec <container> node -e <client> <socket> <published address>`: the node's local control socket answering
    # `access-code` (autobyteus-437, autobyteus-661), printed as the launcher's client prints it ("<code> <expiresAt>
    # <address>", the address the launcher passed); FAKE_ACCESS_CODE_FAIL makes the node not answer.
    if [[ "$3" == "node" && "$4" == "-e" ]]; then
      name="$2"
      read_meta "$name" || exit 1
      [[ "$6" == "/home/autobyteus/data/node-access/local-control.sock" ]] || exit 1
      # `vpn-start` (autobyteus-945), printed as the launcher's client prints it: the next line of FAKE_VPN_ANSWERS
      # (the last one stays), else running on the port asked for; `old` is a node without the request.
      if [[ "$5" == *vpn-start* ]]; then
        port="${7#port=}"
        printf '%s|%s|%s\n' "$name" "$port" "${8#address=}" >> "$root/vpn-requests"
        answer="running ${port:-51820} 2026-11-08T10:30:00.000Z abvpn_fake-$name"
        if [[ -n "${FAKE_VPN_ANSWERS:-}" ]]; then
          count="$(wc -l < "$root/vpn-requests")"
          total="$(wc -l < "$FAKE_VPN_ANSWERS")"
          (( count <= total )) || count="$total"
          answer="$(sed -n "$((count))p" "$FAKE_VPN_ANSWERS")"
        fi
        [[ "$answer" != "old" ]] || exit 3
        printf '%s\n' "$answer"
        exit 0
      fi
      [[ -z "${FAKE_ACCESS_CODE_FAIL:-}" ]] || exit 1
      printf '%s\n' "$name" >> "$root/access-code-requests"
      printf 'abps_fake-%s 2026-11-08T10:30:00.000Z %s\n' "$name" "$7"
      exit 0
    fi
    # `exec <container> sh -c <script> <arg0> <starter cli> <args...>`: runs the launcher's own
    # script on the host, with FAKE_STARTER_CLI (a test double of cli.mjs) as the starter command.
    name="$2"
    read_meta "$name" || exit 1
    [[ -n "${FAKE_STARTER_CLI:-}" && "$3" == "sh" && "$4" == "-c" ]] || exit 1
    script="$5"; arg0="$6"; shift 7
    exec sh -c "$script" "$arg0" "$FAKE_STARTER_CLI" "$@"
    ;;
esac

printf 'unsupported fake docker command: %s\n' "$*" >&2
exit 1
""",
        encoding="utf-8",
    )
    path.chmod(0o755)


if __name__ == "__main__":
    unittest.main()
