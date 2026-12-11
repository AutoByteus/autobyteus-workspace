import { spawn } from "node:child_process";
import {
  RELEASED_COMPUTER_HOST_LABEL,
  RELEASED_COMPUTER_LABEL,
  releasedComputerContainerName,
} from "./frozen/released-computer-data.js";

/** How long `docker ps` and each `docker rm` may take before the child is killed (design C-4). */
export const COMPUTER_CONTAINERS_LIST_TIMEOUT_MS = 20_000;
export const COMPUTER_CONTAINER_REMOVE_TIMEOUT_MS = 60_000;

/** One `docker` call: it ran (with its exit code), Docker is not installed, or it ran out of time and was killed. */
type DockerCall =
  | Readonly<{ kind: "exited"; exitCode: number | null; stdout: string; stderr: string }>
  | Readonly<{ kind: "not-installed" }>
  | Readonly<{ kind: "timed-out" }>;

/** The outcome of an operation on the released computer containers in Docker Desktop. */
export type ComputerContainersOutcome<T> =
  | Readonly<{ kind: "done"; value: T }>
  | Readonly<{ kind: "not-installed" }>
  /** Docker did not answer, refused, or ran out of time. */
  | Readonly<{ kind: "unavailable"; message: string }>;

/**
 * The migration's own caller of Docker Desktop's `docker` CLI (`node:child_process`, an injectable command, the
 * process's own `DOCKER_*` settings as Docker Desktop's CLI uses them): lists the released computer containers of a host
 * node by their labels and removes one with its anonymous volumes. Never a shell.
 */
export class ReleasedComputerContainers {
  constructor(private readonly options: Readonly<{ dockerCommand: string; listTimeoutMs?: number; removeTimeoutMs?: number }>) {}

  async listForHost(hostNodeId: string): Promise<ComputerContainersOutcome<readonly string[]>> {
    const call = await this.call(["ps", "-a", "--filter", `label=${RELEASED_COMPUTER_HOST_LABEL}=${hostNodeId}`,
      "--format", `{{.Label "${RELEASED_COMPUTER_LABEL}"}}`], this.options.listTimeoutMs ?? COMPUTER_CONTAINERS_LIST_TIMEOUT_MS);
    if (call.kind !== "exited") return outcomeOf(call, "docker ps");
    if (call.exitCode !== 0) return { kind: "unavailable", message: `docker ps failed: ${firstLine(call.stderr)}` };
    return { kind: "done", value: call.stdout.split("\n").map((line) => line.trim()).filter((line) => line.length > 0) };
  }

  /** Removes a computer's container and its anonymous volumes; one that does not exist counts as removed. */
  async remove(computerId: string): Promise<ComputerContainersOutcome<true>> {
    const call = await this.call(["rm", "-f", "-v", releasedComputerContainerName(computerId)],
      this.options.removeTimeoutMs ?? COMPUTER_CONTAINER_REMOVE_TIMEOUT_MS);
    if (call.kind !== "exited") return outcomeOf(call, "docker rm");
    if (call.exitCode !== 0 && !/No such container/i.test(call.stderr)) {
      return { kind: "unavailable", message: `docker rm ${releasedComputerContainerName(computerId)} failed: ${firstLine(call.stderr)}` };
    }
    return { kind: "done", value: true };
  }

  private call(args: readonly string[], timeoutMs: number): Promise<DockerCall> {
    return new Promise((resolve) => {
      let settled = false;
      const settle = (result: DockerCall) => { if (!settled) { settled = true; clearTimeout(timer); resolve(result); } };
      const child = spawn(this.options.dockerCommand, [...args], { stdio: ["ignore", "pipe", "pipe"] });
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      const timer = setTimeout(() => { child.kill("SIGKILL"); settle({ kind: "timed-out" }); }, timeoutMs);
      child.stdout?.on("data", (chunk: Buffer) => stdout.push(chunk));
      child.stderr?.on("data", (chunk: Buffer) => stderr.push(chunk));
      child.once("error", (error: NodeJS.ErrnoException) =>
        settle(error.code === "ENOENT" ? { kind: "not-installed" } : { kind: "exited", exitCode: null, stdout: "", stderr: error.message }));
      child.once("close", (exitCode) => settle({
        kind: "exited", exitCode, stdout: Buffer.concat(stdout).toString("utf8"), stderr: Buffer.concat(stderr).toString("utf8"),
      }));
    });
  }
}

const firstLine = (text: string): string => text.trim().split("\n")[0]?.slice(0, 300) || "no message";

const outcomeOf = <T>(call: Exclude<DockerCall, { kind: "exited" }>, what: string): ComputerContainersOutcome<T> =>
  call.kind === "not-installed" ? { kind: "not-installed" } : { kind: "unavailable", message: `${what} did not answer in time.` };
