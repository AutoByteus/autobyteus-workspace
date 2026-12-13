/**
 * autobyteus-808 DS-L3, C-E (CR-1): `ComputerDocker.pullImage` against a scripted Engine API on a unix socket, and
 * `ComputerImagePulls` on top of it. A pull the daemon refuses before streaming answers one JSON body `{"message"}`;
 * its message is the reason, so an unknown image is `COMPUTER_IMAGE_UNKNOWN` and any other reason is stated once.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ComputerDocker, type PullProgress } from "../../../src/computers/computer-docker.js";
import { ComputerImagePulls } from "../../../src/computers/computer-image-pulls.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";

const IMAGE = "ghcr.io/autobyteus/computer-plain:9.9.9";
type Answer = (response: http.ServerResponse) => void;

let root = "";
let server: http.Server | null = null;
let asked: string[] = [];

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "cdp-"));
  asked = [];
});
afterEach(async () => {
  if (server) await new Promise((resolve) => server!.close(resolve));
  server = null;
  fs.rmSync(root, { recursive: true, force: true });
});

/** The engine's Docker: the Engine API answers each pull with `answer`; the CLI says the image is not there. */
const engine = async (answer: Answer): Promise<ComputerDocker> => {
  const socket = path.join(root, "d.sock");
  server = http.createServer((request, response) => { asked.push(`${request.method} ${request.url}`); answer(response); });
  await new Promise<void>((resolve) => server!.listen(socket, resolve));
  const cli = path.join(root, "docker");
  fs.writeFileSync(cli, "#!/bin/sh\necho 'Error: No such image: x' >&2\nexit 1\n");
  fs.chmodSync(cli, 0o755);
  const docker = new ComputerDocker();
  docker.connect({ dockerCommand: cli, dockerHost: `unix://${socket}`, dockerConfig: path.join(root, "config") });
  return docker;
};

const refused = (status: number, message: string): Answer => (response) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify({ message }));
};
const streamed = (events: readonly object[]): Answer => (response) => {
  response.writeHead(200, { "content-type": "application/json" });
  for (const event of events) response.write(`${JSON.stringify(event)}\r\n`);
  response.end();
};
const downloading = (id: string, current: number, total: number) => ({ id, status: "Downloading", progressDetail: { current, total } });

const refusalOf = async (promise: Promise<unknown>): Promise<ComputerRefusal> => {
  const error = await promise.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(ComputerRefusal);
  return error as ComputerRefusal;
};

describe("ComputerDocker.pullImage on the engine's socket", () => {
  it("asks the Engine API for the image and reports the bytes of its layers until it is pulled", async () => {
    const docker = await engine(streamed([
      { status: "Pulling from autobyteus/computer-plain" },
      downloading("a", 10, 100), downloading("b", 0, 50), downloading("a", 60, 100),
      { id: "a", status: "Download complete" }, { id: "b", status: "Pull complete" },
      { status: `Status: Downloaded newer image for ${IMAGE}` },
    ]));
    const seen: PullProgress[] = [];
    await docker.pullImage(IMAGE, (progress) => seen.push(progress));
    expect(asked).toEqual([`POST /images/create?fromImage=${encodeURIComponent(IMAGE)}`]);
    expect(seen[0]).toEqual({ doneBytes: 10, totalBytes: 100 });
    expect(seen.at(-1)).toEqual({ doneBytes: 150, totalBytes: 150 });
  });

  it("a pull refused before streaming rejects with the daemon's message, not its HTTP status", async () => {
    const docker = await engine(refused(404, "manifest for ghcr.io/autobyteus/computer-plain:9.9.9 not found: manifest unknown"));
    await expect(docker.pullImage(IMAGE, () => undefined))
      .rejects.toThrow(/^manifest for ghcr\.io\/autobyteus\/computer-plain:9\.9\.9 not found: manifest unknown$/);
  });

  it("an error inside the stream rejects with that error, after the progress so far", async () => {
    const docker = await engine(streamed([downloading("a", 10, 100), { error: "read tcp 10.0.2.15:443: connection reset by peer" }]));
    const seen: PullProgress[] = [];
    await expect(docker.pullImage(IMAGE, (progress) => seen.push(progress))).rejects.toThrow(/^read tcp 10\.0\.2\.15:443: connection reset by peer$/);
    expect(seen).toEqual([{ doneBytes: 10, totalBytes: 100 }]);
  });
});

describe("ComputerImagePulls on the engine's socket", () => {
  it("an image the registry does not have is COMPUTER_IMAGE_UNKNOWN, and its download is no longer listed", async () => {
    const pulls = new ComputerImagePulls({ docker: await engine(refused(404, "manifest for x not found: manifest unknown")) });
    const refusal = await refusalOf(pulls.prepare("cmp_1", IMAGE, { what: "desktop", version: null }));
    expect(refusal.code).toBe("COMPUTER_IMAGE_UNKNOWN");
    expect(refusal.message).toBe(`The image ${IMAGE} is not available.`);
    expect(pulls.current().size).toBe(0);
  });

  it("any other reason (no registry) is COMPUTER_START_FAILED with the daemon's reason, stated once", async () => {
    const offline = 'Get "https://ghcr.io/v2/": dial tcp: lookup ghcr.io: no such host';
    const pulls = new ComputerImagePulls({ docker: await engine(refused(500, offline)) });
    const refusal = await refusalOf(pulls.prepare("cmp_1", IMAGE, { what: "desktop", version: null }));
    expect(refusal.code).toBe("COMPUTER_START_FAILED");
    expect(refusal.message).toBe(`The computer's image could not be downloaded: ${offline}`);
  });
});
