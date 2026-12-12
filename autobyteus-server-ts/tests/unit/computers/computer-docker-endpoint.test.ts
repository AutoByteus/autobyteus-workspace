/**
 * autobyteus-770 C-2, DS-002: `ComputerDocker` calls the Computer Engine's Docker only while connected. Every call runs
 * the endpoint's `docker` client with its `DOCKER_HOST` and `DOCKER_CONFIG`, and no other `DOCKER_*` setting of this
 * process (a context or host meant for Docker Desktop never reaches the engine); disconnected, every call is refused.
 * The client is a script that prints the settings it received.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ComputerDocker } from "../../../src/computers/computer-docker.js";

let root = "";
let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-docker-endpoint-"));
  saved = { DOCKER_CONTEXT: process.env.DOCKER_CONTEXT, DOCKER_TLS_VERIFY: process.env.DOCKER_TLS_VERIFY };
  process.env.DOCKER_CONTEXT = "desktop-linux";
  process.env.DOCKER_TLS_VERIFY = "1";
});
afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  fs.rmSync(root, { recursive: true, force: true });
});

const client = () => {
  const file = path.join(root, "docker");
  fs.writeFileSync(file, `#!/bin/sh\necho "host=$DOCKER_HOST config=$DOCKER_CONFIG context=\${DOCKER_CONTEXT:-none} tls=\${DOCKER_TLS_VERIFY:-none} args=$*"\n`);
  fs.chmodSync(file, 0o755);
  return file;
};

describe("ComputerDocker and the engine's endpoint", () => {
  it("refuses every call until connected, and again after disconnect", async () => {
    const docker = new ComputerDocker();
    await expect(docker.listHostComputers("srv_host")).rejects.toThrow("The Computer Engine is not running.");
    docker.connect({ dockerCommand: client(), dockerHost: "unix:///engine/docker.sock", dockerConfig: "/engine/config" });
    await expect(docker.listHostComputers("srv_host")).resolves.toHaveLength(1);
    docker.disconnect();
    await expect(docker.remove("cmp_1")).rejects.toThrow("The Computer Engine is not running.");
  });

  it("runs the endpoint's client with its host and config, and no other DOCKER_* setting of this process", async () => {
    const docker = new ComputerDocker();
    docker.connect({ dockerCommand: client(), dockerHost: "unix:///engine/docker.sock", dockerConfig: "/engine/config" });
    const result = await docker.exec("cmp_1", ["true"], { timeoutMs: 10_000 });
    expect(result.stdout.trim()).toBe("host=unix:///engine/docker.sock config=/engine/config context=none tls=none args=exec autobyteus-cmp_1 true");
  });
});
