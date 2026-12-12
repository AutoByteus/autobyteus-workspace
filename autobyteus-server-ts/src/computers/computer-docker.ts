import { spawn } from "node:child_process";

/** Labels on every computer container (data-contract §3.2): which computer it is, and which node created it. */
export const COMPUTER_LABEL = "autobyteus.computer";
export const COMPUTER_HOST_LABEL = "autobyteus.computer.host";

/** The container name of a computer. */
export const computerContainerName = (computerId: string): string => `autobyteus-${computerId}`;

/**
 * Where the Computer Engine's Docker answers (autobyteus-770 C-2, the role action `start`'s answer): the Docker CLI the
 * engine brought, its socket on this computer, and a Docker CLI config folder of its own.
 */
export type ComputerEngineEndpoint = Readonly<{ dockerCommand: string; dockerHost: string; dockerConfig: string }>;

/** One `docker` command's outcome; output is capped at `maxOutputBytes` per stream. */
export type DockerCommandResult = Readonly<{
  exitCode: number | null;
  stdout: string;
  stderr: string;
  truncated: boolean;
  timedOut: boolean;
}>;

/** What a computer container starts with (data-contract §3.2): never a key, token, credential or peer secret. */
export type ComputerContainerSpec = Readonly<{
  computerId: string;
  hostNodeId: string;
  image: string;
  /** The loopback port its screen (5900 inside) is published on. */
  screenPort: number;
  /** The loopback port its node (8000 inside) is published on; `null` for a plain computer. */
  nodePort: number | null;
  memory: string;
  cpus: string;
  /** Host folder → container folder, with read-only for shared folders. */
  mounts: readonly Readonly<{ hostPath: string; containerPath: string; readOnly: boolean }>[];
  /** Fresh anonymous volumes (a node's data, `/root`, server packages): removed with the container. */
  anonymousVolumes: readonly string[];
  environment: Readonly<Record<string, string>>;
}>;

const DEFAULT_OUTPUT_CAP = 64 * 1024;

/**
 * The Computer Engine's Docker (the only owner of Docker calls; autobyteus-770 REQ-006). It calls only the endpoint it
 * was connected to, never the host's default Docker: no `DOCKER_*` setting of this process applies, and the engine's own
 * config folder replaces the user's `~/.docker` (contexts, credential helpers). While disconnected every call is refused.
 * Every command is an argument list for the `docker` CLI, never a shell string. Values in a container's environment are
 * passed by name from this process's environment (`-e NAME`), so they never appear in a command line.
 */
export class ComputerDocker {
  private endpoint: ComputerEngineEndpoint | null = null;

  /** Calls go to this endpoint from now on (the engine is running). */
  connect(endpoint: ComputerEngineEndpoint): void {
    this.endpoint = endpoint;
  }

  /** The engine stopped: every call is refused until the next `connect`. */
  disconnect(): void {
    this.endpoint = null;
  }

  /** Starts one computer container (detached); the result's stderr tells why when it fails (an unknown image). */
  startContainer(spec: ComputerContainerSpec): Promise<DockerCommandResult> {
    const args = [
      "run", "-d", "--name", computerContainerName(spec.computerId),
      "--label", `${COMPUTER_LABEL}=${spec.computerId}`, "--label", `${COMPUTER_HOST_LABEL}=${spec.hostNodeId}`,
      "-p", `127.0.0.1:${spec.screenPort}:5900`,
      ...(spec.nodePort === null ? [] : ["-p", `127.0.0.1:${spec.nodePort}:8000`]),
      "--memory", spec.memory, "--cpus", spec.cpus,
    ];
    for (const mount of spec.mounts) {
      args.push("--mount", `type=bind,src=${mount.hostPath},dst=${mount.containerPath}${mount.readOnly ? ",readonly" : ""}`);
    }
    for (const volume of spec.anonymousVolumes) args.push("-v", volume);
    for (const name of Object.keys(spec.environment)) args.push("-e", name);
    args.push(spec.image);
    return this.run(args, { timeoutMs: 15 * 60_000, env: spec.environment });
  }

  /**
   * Runs an argument list inside a running computer, in `workdir` when given; the docker client is stopped at the time
   * limit (a backstop: a command that must stop inside runs under `timeout`, DS-002).
   */
  exec(
    computerId: string,
    argv: readonly string[],
    options: Readonly<{ timeoutMs: number; maxOutputBytes?: number; workdir?: string }>,
  ): Promise<DockerCommandResult> {
    const workdir = options.workdir ? ["-w", options.workdir] : [];
    return this.run(["exec", ...workdir, computerContainerName(computerId), ...argv], options);
  }

  /** Copies a host folder into the container (`docker cp`, the copy belongs to the container). */
  async copyInto(computerId: string, hostPath: string, containerPath: string): Promise<void> {
    const result = await this.run(["cp", `${hostPath}/.`, `${computerContainerName(computerId)}:${containerPath}`], { timeoutMs: 5 * 60_000 });
    if (result.exitCode !== 0) throw new Error(`docker cp failed: ${result.stderr.trim().slice(0, 300)}`);
  }

  /** Makes a folder in the container. */
  async makeDirectory(computerId: string, containerPath: string): Promise<void> {
    const result = await this.exec(computerId, ["mkdir", "-p", containerPath], { timeoutMs: 30_000 });
    if (result.exitCode !== 0) throw new Error(`mkdir in the computer failed: ${result.stderr.trim().slice(0, 300)}`);
  }

  /** Removes the container with its anonymous volumes; an absent container is already removed. */
  async remove(computerId: string): Promise<void> {
    const result = await this.run(["rm", "-f", "-v", computerContainerName(computerId)], { timeoutMs: 120_000 });
    if (result.exitCode !== 0 && !/No such container/i.test(result.stderr)) {
      throw new Error(`docker rm failed: ${result.stderr.trim().slice(0, 300)}`);
    }
  }

  /** The computer IDs of every container labelled as created by this node, running or not. */
  async listHostComputers(hostNodeId: string): Promise<readonly string[]> {
    const result = await this.run(["ps", "-a", "--filter", `label=${COMPUTER_HOST_LABEL}=${hostNodeId}`,
      "--format", `{{.Label "${COMPUTER_LABEL}"}}`], { timeoutMs: 30_000 });
    if (result.exitCode !== 0) throw new Error(`docker ps failed: ${result.stderr.trim().slice(0, 300)}`);
    return result.stdout.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
  }

  private run(
    args: readonly string[],
    options: Readonly<{ timeoutMs: number; maxOutputBytes?: number; env?: Readonly<Record<string, string>> }>,
  ): Promise<DockerCommandResult> {
    const cap = options.maxOutputBytes ?? DEFAULT_OUTPUT_CAP;
    const endpoint = this.endpoint;
    if (!endpoint) return Promise.reject(new Error("The Computer Engine is not running."));
    const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("DOCKER_")));
    return new Promise((resolve) => {
      const child = spawn(endpoint.dockerCommand, [...args], {
        env: { ...inherited, ...(options.env ?? {}), DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig },
        stdio: ["ignore", "pipe", "pipe"],
      });
      const out = { stdout: [] as Buffer[], stderr: [] as Buffer[], sizes: { stdout: 0, stderr: 0 }, truncated: false };
      const collect = (stream: "stdout" | "stderr") => (chunk: Buffer) => {
        const room = cap - out.sizes[stream];
        if (room <= 0) { out.truncated = true; return; }
        if (chunk.length > room) out.truncated = true;
        const kept = chunk.subarray(0, room);
        out[stream].push(kept);
        out.sizes[stream] += kept.length;
      };
      child.stdout.on("data", collect("stdout"));
      child.stderr.on("data", collect("stderr"));
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, options.timeoutMs);
      const finish = (exitCode: number | null, error?: Error) => {
        clearTimeout(timer);
        resolve(Object.freeze({
          exitCode,
          stdout: Buffer.concat(out.stdout).toString("utf8"),
          stderr: error ? error.message : Buffer.concat(out.stderr).toString("utf8"),
          truncated: out.truncated,
          timedOut,
        }));
      };
      child.once("error", (error) => finish(null, error));
      child.once("close", (code) => finish(timedOut ? null : code));
    });
  }
}
