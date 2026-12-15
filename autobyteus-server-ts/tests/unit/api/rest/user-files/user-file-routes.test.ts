import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { UserFileStat } from "../../../../../src/api/rest/user-file-reply.js";

// autobyteus-416 AC-007: the user-file routes F3 and F9–F15 answer HTML, SVG and XML files with
// `Content-Security-Policy: sandbox allow-scripts` and `nosniff` (F1/F2: workspaces.test.ts;
// F4–F8: tests/integration/api/rest/context-files/context-files.integration.test.ts).

let mediaRoot = "";
vi.mock("../../../../../src/services/media-storage-service.js", () => ({
  getMediaStorageService: () => ({ getMediaRoot: () => mediaRoot }),
}));
vi.mock("../../../../../src/run-history/services/run-file-change-projection-service.js", () => ({
  RunFileChangeProjectionService: class {},
  getRunFileChangeProjectionService: vi.fn(),
}));

const { registerFileRoutes } = await import("../../../../../src/api/rest/files.js");
const { sendUserFile } = await import("../../../../../src/api/rest/user-file-reply.js");
const { registerRunFileChangeRoutes } = await import("../../../../../src/api/rest/run-file-changes.js");
const { registerCollaborationMessageReferenceRoutes } = await import("../../../../../src/api/rest/collaboration-message-references.js");
const { setProcessMessageReferenceContentReader } = await import("../../../../../src/run-history/services/message-reference-content-reader.js");

const FILES = [
  { name: "x.html", mime: "text/html", body: "<!doctype html><script>fetch('/graphql',{method:'POST'})</script>" },
  { name: "x.svg", mime: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>' },
  { name: "x.xml", mime: "application/xml", body: '<?xml version="1.0"?><a/>' },
] as const;

describe("user-file routes F3, F9–F15", () => {
  let app: FastifyInstance;
  let root: string;
  let releaseReader: () => void = () => undefined;
  const fileOf = (url: string) => FILES.find((file) => url.includes(file.name))!;
  const pathOf = (url: string) => path.join(root, "docs", fileOf(url).name);
  const resolvedEntry = (url: string) => ({
    entry: { path: fileOf(url).name, type: "file", status: "available" },
    absolutePath: pathOf(url),
    isActiveRun: false,
  });
  const referenceContent = (url: string) => {
    const stat = fs.statSync(pathOf(url));
    return { mimeType: fileOf(url).mime, path: pathOf(url), stat };
  };

  beforeAll(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "user-file-routes-"));
    mediaRoot = root;
    fs.mkdirSync(path.join(root, "docs"));
    for (const file of FILES) fs.writeFileSync(path.join(root, "docs", file.name), file.body);

    let currentUrl = "";
    app = fastify();
    app.addHook("onRequest", async (request) => {
      currentUrl = request.url;
    });
    await registerFileRoutes(app);
    await registerRunFileChangeRoutes(app, {
      projectionService: { resolveStandaloneRunEntry: async () => resolvedEntry(currentUrl) } as never,
      teamMemberViews: { resolveFileChangeEntry: async () => resolvedEntry(currentUrl) } as never,
      agentOrgMemberViews: { resolveFileChangeEntry: async () => resolvedEntry(currentUrl) } as never,
    });
    // One route for every root kind's message references (autobyteus-615), through the process reader.
    releaseReader = setProcessMessageReferenceContentReader({ resolve: async () => referenceContent(currentUrl) } as never);
    await registerCollaborationMessageReferenceRoutes(app);
    await app.ready();
  });

  afterAll(async () => {
    releaseReader();
    await app.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const routes: Array<[string, (name: string) => string]> = [
    ["F3 uploaded media", (name) => `/files/docs/${name}`],
    ["F9 run file change", (name) => `/runs/r1/file-change-content?path=${name}`],
    ["F10 team member file change", (name) => `/team-runs/t1/agent-runs/a1/file-change-content?path=${name}`],
    ["F11 org member file change", (name) => `/agent-org-runs/o1/agent-runs/a1/file-change-content?path=${name}&memberAddress=m`],
    ["F13 message reference, Team root", (name) => `/collaboration-messages/agent_team/t1/messages/m1/references/${name}/content`],
    ["F14 message reference, Org root", (name) => `/collaboration-messages/agent_org/o1/messages/m1/references/${name}/content`],
    ["F15 message reference, standalone root", (name) => `/collaboration-messages/agent/h1/messages/m1/references/${name}/content`],
  ];

  it.each(routes)("%s: HTML, SVG and XML are sandboxed and not sniffed, body and type unchanged", async (_label, urlFor) => {
    for (const file of FILES) {
      const response = await app.inject({ method: "GET", url: urlFor(file.name) });
      expect(response.statusCode, file.name).toBe(200);
      expect(response.body, file.name).toBe(file.body);
      expect(String(response.headers["content-type"]), file.name).toContain(file.mime);
      expect(response.headers["content-security-policy"], file.name).toBe("sandbox allow-scripts");
      expect(response.headers["x-content-type-options"], file.name).toBe("nosniff");
    }
  });

  // autobyteus-574 D-1 (AC-005): the routes that resolve a file serve it by range with its version; a run file change
  // keeps its no-store, and so do the message references (autobyteus-642 D-1, AC-001).
  it.each([
    ["F3 uploaded media", "no-cache"],
    ["F9 run file change", "no-store"],
    ["F10 team member file change", "no-store"],
    ["F11 org member file change", "no-store"],
    ["F13 message reference, Team root", "no-store"],
    ["F14 message reference, Org root", "no-store"],
    ["F15 message reference, standalone root", "no-store"],
  ])("%s: 206 for a Range, the ETag, 304 for it, and Cache-Control %s", async (label, cacheControl) => {
    const urlFor = routes.find(([name]) => name === label)![1];
    const file = FILES[0];
    const ranged = await app.inject({ method: "GET", url: urlFor(file.name), headers: { range: "bytes=2-6" } });
    expect(ranged.statusCode).toBe(206);
    expect(ranged.body).toBe(file.body.slice(2, 7));
    expect(ranged.headers["content-range"]).toBe(`bytes 2-6/${file.body.length}`);
    expect(ranged.headers["accept-ranges"]).toBe("bytes");
    expect(ranged.headers["cache-control"]).toBe(cacheControl);
    expect(ranged.headers["content-security-policy"]).toBe("sandbox allow-scripts");
    const etag = String(ranged.headers.etag);
    expect(etag).toMatch(/^"\d+-[\d.]+-[\d.]+-\d+"$/);
    expect((await app.inject({ method: "GET", url: urlFor(file.name), headers: { "if-none-match": etag } })).statusCode).toBe(304);
  });

  // 654-J1 (REQ-J1): a file rewritten with the same size and the same modification time (within the same second) gets a
  // new ETag, so no route answers 304 for the old bytes: in place (its change time moves) or replaced (a new inode).
  it.each(routes)("%s: a same-size, same-mtime rewrite gets a new ETag, in place or replaced", async (_label, urlFor) => {
    const file = FILES[2];
    const filePath = pathOf(file.name);
    const etagNow = async () => String((await app.inject({ method: "GET", url: urlFor(file.name) })).headers.etag);
    // A whole second, so the times set back are exactly the times read before.
    const second = new Date(Math.floor(Date.now() / 1000) * 1000);
    // Only ctime distinguishes the in-place write. The kernel advances it in ticks (1 ms here), so
    // restore mtime until ctime leaves the previous tick. Same-tick rewrites can still share an ETag
    // (autobyteus-113). A replacement has a new inode and needs no wait.
    const rewrite = (write: (body: string) => void, untilChangeTimeMoves = false) => {
      const before = fs.statSync(filePath).ctimeMs;
      const body = file.body.replace("a", "b");
      expect(body.length).toBe(file.body.length);
      write(body);
      const deadline = performance.now() + 3_000;
      do {
        fs.utimesSync(filePath, second, second);
      } while (untilChangeTimeMoves && fs.statSync(filePath).ctimeMs === before && performance.now() < deadline);
      if (untilChangeTimeMoves) expect(fs.statSync(filePath).ctimeMs).not.toBe(before);
      expect(fs.statSync(filePath).mtimeMs).toBe(second.getTime());
      return body;
    };
    try {
      fs.utimesSync(filePath, second, second);
      const original = await etagNow();
      const inPlace = rewrite((body) => fs.writeFileSync(filePath, body), true);
      const afterInPlace = await etagNow();
      expect(afterInPlace).not.toBe(original);
      const stale = await app.inject({ method: "GET", url: urlFor(file.name), headers: { "if-none-match": original } });
      expect(stale.statusCode).toBe(200);
      expect(stale.body).toBe(inPlace);
      rewrite((body) => {
        fs.writeFileSync(`${filePath}.next`, body);
        fs.renameSync(`${filePath}.next`, filePath);
      });
      expect(await etagNow()).not.toBe(afterInPlace);
    } finally {
      fs.writeFileSync(filePath, file.body);
    }
  });

  // 654-J1 with the times set by the test: the version tells apart a rewrite by its modification time, its change time
  // (in place) or its inode (replaced), each alone; the same stat keeps it.
  it("the version tells apart a change of modification time, change time or inode alone", async () => {
    const file = FILES[2];
    const filePath = pathOf(file.name);
    const real = fs.statSync(filePath);
    const base = { size: real.size, mtimeMs: 1_700_000_000_000, ctimeMs: 1_700_000_000_000, ino: real.ino };
    let stat: UserFileStat = base;
    const local = fastify();
    local.get("/version", (request, reply) => sendUserFile(reply, { mimeType: file.mime, path: filePath, stat }, request));
    const etagOf = async (next: UserFileStat) => {
      stat = next;
      const response = await local.inject({ method: "GET", url: "/version" });
      expect(response.statusCode).toBe(200);
      expect(response.headers.etag).toBeTypeOf("string");
      return response.headers.etag;
    };
    try {
      const original = await etagOf(base);
      expect(await etagOf({ ...base })).toBe(original);
      expect(await etagOf({ ...base, mtimeMs: base.mtimeMs + 1 })).not.toBe(original);
      expect(await etagOf({ ...base, ctimeMs: base.ctimeMs + 1 })).not.toBe(original);
      expect(await etagOf({ ...base, ino: base.ino + 1 })).not.toBe(original);
    } finally {
      await local.close();
    }
  });

  // autobyteus-642 AC-001: a message reference answers a range outside the file with 416, and the whole file (200, its
  // length) without a range or for several ranges.
  it.each(routes.filter(([label]) => label.includes("message reference")))("%s: 416 outside the file, 200 whole otherwise", async (_label, urlFor) => {
    const file = FILES[0];
    const outside = await app.inject({ method: "GET", url: urlFor(file.name), headers: { range: `bytes=${file.body.length}-` } });
    expect(outside.statusCode).toBe(416);
    expect(outside.headers["content-range"]).toBe(`bytes */${file.body.length}`);
    for (const headers of [{}, { range: "bytes=0-1,3-4" }]) {
      const whole = await app.inject({ method: "GET", url: urlFor(file.name), headers });
      expect(whole.statusCode).toBe(200);
      expect(whole.body).toBe(file.body);
      expect(whole.headers["content-length"]).toBe(String(file.body.length));
      expect(whole.headers["accept-ranges"]).toBe("bytes");
      expect(whole.headers["cache-control"]).toBe("no-store");
    }
  });
});
