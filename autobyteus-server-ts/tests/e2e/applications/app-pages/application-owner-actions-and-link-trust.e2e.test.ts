/**
 * Owner-only application actions and link trust through the BUILT Studio server (autobyteus-749, API/E2E).
 *
 * Purpose:
 * - OA-01 (749 AC-007, NAS-63; autobyteus-781 NAS-75): a paired phone's credential, obtained the way a person gets one,
 *   is refused with 403 `NODE_ROUTE_NOT_PERMITTED` on the owner's application actions (POST stop, reload; GET and PUT
 *   link-settings), and with 403 `APPLICATION_SECRET_OWNER_ONLY` on a configuration save that writes a secret (alone or
 *   beside a value); nothing changes. The reads (status, page, configuration, execution resources) answer the phone as
 *   they answer the owner. Since autobyteus-781 the phone saves non-secret configuration, saves and resets an
 *   execution-resource configuration, and starts the application (ensure-ready). A made-up credential gets 401. The
 *   owner's credential then does each action.
 * - OA-02 (autobyteus-781 NAS-72..NAS-74, NAS-76): the phone's page descriptor carries its own page pass; the pass alone
 *   opens the page's assets (`Referrer-Policy: no-referrer`) and its notifications WebSocket; a tampered pass or the pass
 *   on another application's path is no credential (401 `NODE_CREDENTIAL_REQUIRED`), the pass beside a header credential
 *   is two (401 `NODE_CREDENTIAL_INVALID`); the phone's running feed states the node instance; revoking the phone closes
 *   its page socket and feed with 4403 `REMOTE_ACCESS_DEVICE_REVOKED` and the pass then gets 403.
 * - LT-01 (REQ-007, T, T-API): link settings start at "ask"; `PUT {askBeforeOpening:false}` trusts the application (a row
 *   in `__autobyteus_application_link_trust`); a body that is not exactly `{askBeforeOpening: boolean}` is 400; an
 *   unknown application is 404; the trust survives a node restart; removing the package forgets it (the row is gone,
 *   the route answers 404), and importing the same package again starts at "ask".
 * - LT-02 (persisted data, design "Not Affected"): a global database written before table T existed (the table dropped
 *   while the node is stopped, as an earlier AutoByteus left it) starts without a migration, answers "ask" and stores
 *   trust again.
 * - LT-03 (REQ-007 as SR-010 widens it): an application a package transition leaves gone loses its trust, not only on
 *   removal. A developer's linked folder holds two applications, both trusted; one application's folder is deleted and
 *   the owner reloads the package: only that application's row is gone and its route answers 404; the other stays trusted.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root and database (the listing harness), the
 * configuration fixture package with a backend job. No model, no account, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-owner-actions-and-link-trust.e2e.test.ts --no-watch
 * Optional: APPLICATION_OWNER_ACTIONS_EVIDENCE_DIR=<dir> keeps a JSON receipt of what each case read.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_TEAM_SLOT,
} from "../../../fixtures/application-configuration/build-package.mjs";
import { APP_ID, BASE_FIELDS, disposeHarness, Publisher, Studio, tempFolder, type Json } from "../helpers/listing-harness.js";

const OWNER_ONLY = "NODE_ROUTE_NOT_PERMITTED";
const SECRET_OWNER_ONLY = "APPLICATION_SECRET_OWNER_ONLY";
const T_TABLE = "__autobyteus_application_link_trust";
const receipt: Record<string, unknown> = {};

let publisher: Publisher;
let studio: Studio;
let applicationId: string;
let packageRoot: string;
const route = (suffix: string): string => `/applications/${encodeURIComponent(applicationId)}${suffix}`;

/** The global orchestration database of the node (table T lives there). */
const globalDatabase = (): string => {
  const candidate = path.join(studio.runtime.runtimeRoot, "applications", "_global", "db", "orchestration.sqlite");
  if (fs.existsSync(candidate)) return candidate;
  const found = fs.globSync("**/applications/_global/db/orchestration.sqlite", { cwd: studio.runtime.runtimeRoot });
  if (!found.length) throw new Error(`no global orchestration database under ${studio.runtime.runtimeRoot}`);
  return path.join(studio.runtime.runtimeRoot, found[0]!);
};
const trustRows = (): string[] => {
  const database = new DatabaseSync(globalDatabase(), { readOnly: true });
  try {
    const table = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(T_TABLE);
    if (!table) return ["<no table>"];
    return (database.prepare(`SELECT application_id FROM ${T_TABLE} ORDER BY application_id`).all() as Array<{ application_id: string }>)
      .map((row) => row.application_id);
  } finally { database.close(); }
};

const importPackage = async (): Promise<string> => {
  const imported = await studio.graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
  expect(imported.errors, JSON.stringify(imported.errors)).toBeUndefined();
  const id = await studio.applicationId(APP_ID);
  expect(id).toBeTruthy();
  return id!;
};
const packageIdOf = async (): Promise<string> => {
  const listed = await studio.packages();
  const entry = listed.find((item) => item.sourceKind === "LOCAL_PATH") ?? listed.find((item) => String(item.packageId).includes(APP_ID));
  expect(entry, JSON.stringify(listed)).toBeTruthy();
  return entry!.packageId as string;
};

describe("autobyteus-749 owner-only application actions and link trust, autobyteus-781 phone pages (built server)", () => {
  beforeAll(async () => {
    publisher = new Publisher();
    await publisher.start();
    studio = await Studio.start({ label: "owner-actions", publisher });
    packageRoot = buildConfigurationProbePackage({ destination: path.join(tempFolder("package"), "package"), fields: BASE_FIELDS, job: true }).packageRoot;
    applicationId = await importPackage();
  }, 300_000);

  afterAll(async () => {
    const evidenceDir = process.env.APPLICATION_OWNER_ACTIONS_EVIDENCE_DIR;
    if (evidenceDir) {
      fs.mkdirSync(evidenceDir, { recursive: true });
      fs.writeFileSync(path.join(evidenceDir, "owner-actions-and-link-trust-receipt.json"), `${JSON.stringify(receipt, null, 2)}\n`);
    }
    await studio?.stop().catch(() => undefined);
    await publisher?.stop().catch(() => undefined);
    await disposeHarness();
  }, 120_000);

  it("OA-01 a paired phone starts and configures an application, but never stops, reloads, changes link trust or writes a secret; the owner can act (AC-007, NAS-63, NAS-75)", async () => {
    const phone = await studio.pairPhone("749 Phone");
    const asPhone = { authorization: `Bearer ${phone}` };
    const madeUp = { authorization: `Bearer own_${"x".repeat(43)}` };

    const snapshot = async () => ({
      status: (await studio.rest("GET", route("/backend/status"))).body,
      configuration: (await studio.rest("GET", route("/configuration"))).body,
      resources: (await studio.rest("GET", route("/execution-resource-configurations"))).body,
      linkSettings: (await studio.rest("GET", route("/link-settings"))).body,
    });
    const before = await snapshot();
    expect(before.linkSettings).toEqual({ askBeforeOpening: true });
    const teamSlot = (before.resources.slots as Json[]).find((slot) => slot.slot?.slotKey === CONFIGURATION_PROBE_TEAM_SLOT)
      ?? (before.resources.slots as Json[])[0];
    const slotKey = (teamSlot?.slot?.slotKey as string | undefined) ?? CONFIGURATION_PROBE_TEAM_SLOT;

    // The owner's actions (NAS-63) and a configuration save that writes a secret, alone or beside a value (NAS-75):
    // refused whole, nothing changes. The secret here is a made-up test value, never a real key.
    const REFUSED: Array<[string, string, unknown, string]> = [
      ["POST", "/backend/stop", undefined, OWNER_ONLY],
      ["POST", "/backend/reload", undefined, OWNER_ONLY],
      ["GET", "/link-settings", undefined, OWNER_ONLY],
      ["PUT", "/link-settings", { askBeforeOpening: false }, OWNER_ONLY],
      ["PUT", "/configuration", { changes: [
        { key: "greeting", action: "SET_VALUE", value: "set beside a key" },
        { key: "apiKey", action: "SET_SECRET", secret: "made-up-test-value" },
      ] }, SECRET_OWNER_ONLY],
      ["PUT", "/configuration", { changes: [{ key: "apiKey", action: "CLEAR" }] }, SECRET_OWNER_ONLY],
    ];
    const phoneRefusals = [];
    for (const [method, suffix, body] of REFUSED) {
      const answer = await studio.rest(method, route(suffix), body, asPhone);
      phoneRefusals.push({ method, route: suffix, status: answer.status, code: answer.body?.code });
      const noCredential = await studio.rest(method, route(suffix), body, madeUp);
      expect({ method, suffix, status: noCredential.status }).toEqual({ method, suffix, status: 401 });
    }
    receipt["OA-01.phoneRefused"] = phoneRefusals;
    expect(phoneRefusals.map((entry) => [entry.method, entry.route, entry.status, entry.code]))
      .toEqual(REFUSED.map(([method, suffix, , code]) => [method, suffix, 403, code]));
    expect(await snapshot()).toEqual(before);
    expect(trustRows()).toEqual([]);

    // The reads answer the phone as they answer the owner.
    const READS: Array<[string, string, unknown?]> = [
      ["GET", "/backend/status"],
      ["GET", "/page"],
      ["GET", "/configuration"],
      ["GET", "/execution-resource-configurations"],
    ];
    const reads = [];
    for (const [method, suffix, body] of READS) {
      const owner = await studio.rest(method, route(suffix), body);
      const fromPhone = await studio.rest(method, route(suffix), body, asPhone);
      reads.push({ method, route: suffix, owner: owner.status, phone: fromPhone.status });
    }
    receipt["OA-01.reads"] = reads;
    for (const read of reads) {
      expect(read.phone, JSON.stringify(read)).toBe(read.owner);
      expect(read.phone, JSON.stringify(read)).not.toBe(403);
    }

    // autobyteus-781 (NAS-75): the phone configures the application (no secret) and starts it.
    const phoneAct = async (method: string, suffix: string, body?: unknown) => {
      const answer = await studio.rest(method, route(suffix), body, asPhone);
      return { method, route: suffix, status: answer.status, body: answer.body };
    };
    const phoneAnswers = [
      await phoneAct("PUT", "/configuration", { changes: [{ key: "greeting", action: "SET_VALUE", value: "set by a phone" }] }),
      await phoneAct("PUT", `/execution-resource-configurations/${slotKey}`, { launchOverride: null }),
      await phoneAct("DELETE", `/execution-resource-configurations/${slotKey}`),
      await phoneAct("POST", "/backend/ensure-ready"),
    ];
    receipt["OA-01.phoneActs"] = phoneAnswers.map(({ method, route: suffix, status, body }) => ({ method, route: suffix, status, code: body?.code }));
    for (const answer of phoneAnswers) expect(answer.status, JSON.stringify(answer).slice(0, 800)).toBe(200);
    expect(phoneAnswers.at(-1)!.body.state).toBe("ready");
    const phoneGreeting = (await studio.configuration(applicationId)).body.fields.find((entry: Json) => entry.field.key === "greeting");
    expect(phoneGreeting.state).toMatchObject({ value: "set by a phone" });
    const apiKey = (await studio.configuration(applicationId)).body.fields.find((entry: Json) => entry.field.key === "apiKey");
    const apiKeyBefore = (before.configuration.fields as Json[]).find((entry) => entry.field.key === "apiKey");
    expect(apiKey.state).toEqual(apiKeyBefore!.state);
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: true });

    // The owner's credential does each action, including the ones the phone may not do.
    const owner = async (method: string, suffix: string, body?: unknown) => {
      const answer = await studio.rest(method, route(suffix), body);
      return { method, route: suffix, status: answer.status, body: answer.body };
    };
    const ownerAnswers = [
      await owner("POST", "/backend/ensure-ready"),
      await owner("POST", "/backend/reload"),
      await owner("POST", "/backend/stop"),
      await owner("PUT", "/configuration", { changes: [{ key: "greeting", action: "SET_VALUE", value: "set by the owner" }] }),
      await owner("PUT", `/execution-resource-configurations/${slotKey}`, { launchOverride: null }),
      await owner("DELETE", `/execution-resource-configurations/${slotKey}`),
      await owner("GET", "/link-settings"),
    ];
    receipt["OA-01.owner"] = ownerAnswers.map(({ method, route: suffix, status, body }) => ({ method, route: suffix, status, code: body?.code }));
    for (const answer of ownerAnswers) expect(answer.status, JSON.stringify(answer).slice(0, 800)).toBe(200);
    const greeting = (await studio.configuration(applicationId)).body.fields.find((entry: Json) => entry.field.key === "greeting");
    expect(greeting.state).toMatchObject({ value: "set by the owner" });
    expect((await studio.rest("GET", route("/backend/status"))).body.state).toBe("stopped");
  }, 300_000);

  it("OA-02 a phone's page runs under its own page pass, bound to the application and the device, and ends when the phone is revoked; the running feed states the node instance (NAS-72, NAS-73, NAS-74, NAS-76)", async () => {
    const phone = await studio.pairPhone("781 Phone");
    const asPhone = { authorization: `Bearer ${phone}` };
    const serverUrl = studio.server.serverUrl;
    const wsUrl = serverUrl.replace(/^http/, "ws");
    const encodedId = encodeURIComponent(applicationId);

    const ownerPage = (await studio.rest("GET", route("/page"))).body as { pagePath: string; entryAssetPath: string };
    const phonePage = (await studio.rest("GET", route("/page"), undefined, asPhone)).body as { pagePath: string; entryAssetPath: string };
    expect(ownerPage.pagePath).not.toContain("/pp.");
    const pass = phonePage.pagePath.split("/").at(-1)!;
    expect(phonePage.pagePath).toBe(`/application-pages/${encodedId}/${pass}`);
    const [, deviceId, mac] = /^pp\.(device_[0-9a-f]+)\.([A-Za-z0-9_-]+)$/.exec(pass) ?? [];
    expect(deviceId && mac, pass.slice(0, 3)).toBeTruthy();
    expect(phonePage.entryAssetPath.startsWith(`${phonePage.pagePath}/assets/`)).toBe(true);

    // NAS-72: the pass alone (no header; the test harness attaches no owner credential to a page-pass path) opens the
    // page's assets, with no-referrer.
    const asset = await fetch(`${serverUrl}/rest${phonePage.entryAssetPath}`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("referrer-policy")).toBe("no-referrer");
    await asset.arrayBuffer();

    // NAS-73: a tampered pass, the pass on another application's path, and the pass beside a header credential.
    const assetTail = phonePage.entryAssetPath.slice(phonePage.pagePath.length);
    const tampered = `pp.${deviceId}.${mac!.slice(0, -1)}${mac!.endsWith("A") ? "B" : "A"}`;
    const refusals = [];
    for (const [label, url, headers] of [
      ["tampered pass", `/application-pages/${encodedId}/${tampered}${assetTail}`, {}],
      ["another application's path", `/application-pages/other-application/${pass}${assetTail}`, {}],
      ["pass beside a header credential", phonePage.entryAssetPath, asPhone],
    ] as Array<[string, string, Record<string, string>]>) {
      const answer = await fetch(`${serverUrl}/rest${url}`, { headers });
      const body = await answer.json() as Json;
      refusals.push({ label, status: answer.status, code: body.code });
    }
    receipt["OA-02.passRefusals"] = refusals;
    expect(refusals).toEqual([
      { label: "tampered pass", status: 401, code: "NODE_CREDENTIAL_REQUIRED" },
      { label: "another application's path", status: 401, code: "NODE_CREDENTIAL_REQUIRED" },
      { label: "pass beside a header credential", status: 401, code: "NODE_CREDENTIAL_INVALID" },
    ]);

    // NAS-76: the phone holds the running feed, which states the node's instance.
    expect((await studio.rest("POST", route("/backend/ensure-ready"), undefined, asPhone)).status).toBe(200);
    const feed = new WebSocket(`${wsUrl}/ws/applications/running`, { headers: asPhone });
    const firstFrame = await new Promise<Json>((resolve, reject) => {
      feed.once("message", (data) => resolve(JSON.parse(String(data)) as Json));
      feed.once("error", reject);
      feed.once("unexpected-response", (_request, response) => reject(new Error(`feed refused ${response.statusCode}`)));
    });
    expect(firstFrame.type).toBe("RUNNING_APPLICATIONS");
    expect(typeof firstFrame.payload.nodeInstanceId).toBe("string");
    expect(firstFrame.payload.nodeInstanceId.length).toBeGreaterThan(0);
    receipt["OA-02.feedHasNodeInstanceId"] = true;

    // NAS-72: the page's notifications WebSocket opens under the pass alone.
    const pageSocket = new WebSocket(`${wsUrl}/ws${phonePage.pagePath}/backend/notifications`);
    const pageClosed = new Promise<{ code: number; reason: string }>((resolve) =>
      pageSocket.once("close", (code, reason) => resolve({ code, reason: reason.toString() })));
    await new Promise<void>((resolve, reject) => {
      pageSocket.once("open", () => resolve());
      pageSocket.once("error", reject);
      pageSocket.once("unexpected-response", (_request, response) => reject(new Error(`page socket refused ${response.statusCode}`)));
    });
    const feedClosed = new Promise<{ code: number; reason: string }>((resolve) =>
      feed.once("close", (code, reason) => resolve({ code, reason: reason.toString() })));

    // NAS-74: revoking the phone closes its page socket with its other sockets, and the pass stops working.
    expect((await studio.rest("DELETE", `/remote-access/devices/${encodeURIComponent(deviceId!)}`)).status).toBe(200);
    const closes = { page: await pageClosed, feed: await feedClosed };
    receipt["OA-02.revocationCloses"] = closes;
    expect(closes.page).toEqual({ code: 4403, reason: "REMOTE_ACCESS_DEVICE_REVOKED" });
    expect(closes.feed).toEqual({ code: 4403, reason: "REMOTE_ACCESS_DEVICE_REVOKED" });
    const afterRevoke = await fetch(`${serverUrl}/rest${phonePage.entryAssetPath}`);
    expect({ status: afterRevoke.status, code: ((await afterRevoke.json()) as Json).code })
      .toEqual({ status: 403, code: "REMOTE_ACCESS_DEVICE_REVOKED" });

    expect((await studio.rest("POST", route("/backend/stop"))).status).toBe(200);
  }, 300_000);

  it("LT-01 stores link trust on the node, keeps it across a restart and forgets it with the package (REQ-007)", async () => {
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: true });
    for (const body of [{}, { askBeforeOpening: "no" }, { askBeforeOpening: false, extra: 1 }, null]) {
      const refused = await studio.rest("PUT", route("/link-settings"), body ?? undefined);
      expect({ body, status: refused.status }).toEqual({ body, status: 400 });
    }
    const unknown = await studio.rest("GET", "/applications/no-such-app__x/link-settings");
    expect(unknown.status).toBe(404);
    expect(trustRows()).toEqual([]);

    expect((await studio.rest("PUT", route("/link-settings"), { askBeforeOpening: false })).status).toBe(200);
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: false });
    expect(trustRows()).toEqual([applicationId]);

    await studio.restart();
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: false });

    // The Links switch on (ask again) removes the row; trusting again for the removal below.
    expect((await studio.rest("PUT", route("/link-settings"), { askBeforeOpening: true })).status).toBe(200);
    expect(trustRows()).toEqual([]);
    expect((await studio.rest("PUT", route("/link-settings"), { askBeforeOpening: false })).status).toBe(200);
    expect(trustRows()).toEqual([applicationId]);

    const removed = await studio.removePackage(await packageIdOf());
    expect(removed.errors, JSON.stringify(removed.errors)).toBeUndefined();
    const rowsAfterRemoval = trustRows();
    const routeAfterRemoval = await studio.rest("GET", route("/link-settings"));
    receipt["LT-01.afterRemoval"] = { rows: rowsAfterRemoval, status: routeAfterRemoval.status, code: routeAfterRemoval.body?.code };
    expect(rowsAfterRemoval).toEqual([]);
    expect(routeAfterRemoval.status).toBe(404);

    const again = await importPackage();
    expect(again).toBe(applicationId);
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: true });
  }, 300_000);

  it("LT-02 starts on a global database written before table T existed: no migration, ask, trust stores again", async () => {
    await studio.restart(() => {
      const database = new DatabaseSync(globalDatabase());
      try { database.exec(`DROP TABLE IF EXISTS ${T_TABLE}`); } finally { database.close(); }
      expect(trustRows()).toEqual(["<no table>"]);
    });
    expect((await studio.rest("GET", route("/link-settings"))).body).toEqual({ askBeforeOpening: true });
    expect((await studio.rest("PUT", route("/link-settings"), { askBeforeOpening: false })).status).toBe(200);
    expect(trustRows()).toEqual([applicationId]);
    receipt["LT-02"] = { rows: trustRows() };
  }, 300_000);

  it("LT-03 a reload that finds an application's folder gone forgets that application's trust only (REQ-007, SR-010)", async () => {
    // A developer's linked folder with two applications (the builder adds each under `applications/<id>`).
    const twoApps = path.join(tempFolder("two-apps"), "package");
    buildConfigurationProbePackage({ destination: twoApps, applicationId: "links-kept" });
    const dropped = buildConfigurationProbePackage({ destination: twoApps, applicationId: "links-dropped" });
    const before = new Set((await studio.packages()).map((item) => item.packageId));
    const imported = await studio.graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: twoApps } });
    expect(imported.errors, JSON.stringify(imported.errors)).toBeUndefined();
    const packageId = (await studio.packages()).map((item) => item.packageId as string).find((id) => !before.has(id));
    const keptId = await studio.applicationId("links-kept");
    const droppedId = await studio.applicationId("links-dropped");
    expect({ packageId, keptId, droppedId }).toEqual({ packageId: expect.any(String), keptId: expect.any(String), droppedId: expect.any(String) });
    const settings = (id: string): string => `/applications/${encodeURIComponent(id)}/link-settings`;
    for (const id of [keptId!, droppedId!]) {
      expect((await studio.rest("PUT", settings(id), { askBeforeOpening: false })).status).toBe(200);
    }
    expect(trustRows()).toEqual(expect.arrayContaining([keptId, droppedId]));

    fs.rmSync(dropped.applicationRoot, { recursive: true, force: true });
    const reloaded = await studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
    expect(reloaded.errors, JSON.stringify(reloaded.errors)).toBeUndefined();

    const rows = trustRows();
    const droppedRoute = await studio.rest("GET", settings(droppedId!));
    const keptRoute = await studio.rest("GET", settings(keptId!));
    receipt["LT-03"] = { rows, dropped: { status: droppedRoute.status, code: droppedRoute.body?.code }, kept: keptRoute.body };
    expect(rows).toContain(keptId);
    expect(rows).not.toContain(droppedId);
    expect(droppedRoute.status).toBe(404);
    expect(keptRoute.body).toEqual({ askBeforeOpening: false });
  }, 300_000);
});
