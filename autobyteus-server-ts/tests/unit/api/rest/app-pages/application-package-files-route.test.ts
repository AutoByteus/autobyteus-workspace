/**
 * Install from a file, over REST (design-spec C-4): the upload route's answers and its owner gate (REQ-010, AC-008,
 * QR-004). The command service is a double: its own behavior is proved in application-package-command-service-archive.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { registerApplicationPackageFileRoutes } from "../../../../../src/api/rest/application-package-files.js";
import { routeAccessFor } from "../../../../../src/api/security/node-route-permissions.js";
import { ApplicationPackageError } from "../../../../../src/application-packages/application-package-error.js";
import { APPLICATION_PACKAGE_MAX_BYTES } from "../../../../../src/application-packages/installers/application-package-archive-installer.js";
import { registerTestNodeAccess } from "../../../../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const owner = { authorization: `Bearer ${OWNER}`, "content-type": "application/octet-stream" };
const phone = { authorization: `Bearer ${PHONE}`, "content-type": "application/octet-stream" };

describe("POST /rest/application-package-files", () => {
  let app: FastifyInstance;
  const installPackageFile = vi.fn();

  beforeAll(async () => {
    app = fastify();
    await registerTestNodeAccess(app, {
      launchCredential: OWNER,
      verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
        ? { ok: true, identity: { kind: "phone", deviceId: "phone-1" } }
        : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
    });
    await app.register(async (rest) => registerApplicationPackageFileRoutes(rest, { commands: { installPackageFile } }), { prefix: "/rest" });
    await app.ready();
  });
  afterAll(async () => { await app.close(); });
  beforeEach(() => { installPackageFile.mockReset(); });

  const post = (url: string, headers: Record<string, string>, payload: Buffer | string = Buffer.from("bytes")) =>
    app.inject({ method: "POST", url: `/rest/application-package-files${url}`, headers, payload });

  it("NAS-61 is an owner action: a phone credential and no credential are refused before the command service", async () => {
    const access = routeAccessFor({ method: "POST", route: "/rest/application-package-files", isWebSocketUpgrade: false });
    expect(access.kind === "clients" ? [...access.permitted] : access.kind).toEqual(["owner"]);
    expect((await post("?fileName=todo.tar.gz", phone)).statusCode).toBe(403);
    expect((await post("?fileName=todo.tar.gz", { "content-type": "application/octet-stream" })).statusCode).toBe(401);
    expect(installPackageFile).not.toHaveBeenCalled();
  });

  it("NAS-60 passes the bytes, the file name and replace to the command service and answers its result", async () => {
    installPackageFile.mockResolvedValue({ packageId: "application-file:todo", applicationName: "Todo List", replaced: false });
    const response = await post("?fileName=todo-0.3.0.tar.gz&replace=true", owner, Buffer.from("the file"));
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ packageId: "application-file:todo", applicationName: "Todo List", replaced: false });
    expect(installPackageFile).toHaveBeenCalledWith({ bytes: Buffer.from("the file"), fileName: "todo-0.3.0.tar.gz", replace: true });
    await post("?fileName=todo.tar.gz", owner);
    expect(installPackageFile).toHaveBeenLastCalledWith(expect.objectContaining({ replace: false }));
  });

  it("answers 409 with the application's name when it is already installed, and 409 when busy", async () => {
    installPackageFile.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_ALREADY_INSTALLED", "Todo List is already installed from a file.", "Todo List"));
    const conflict = await post("?fileName=todo.tar.gz", owner);
    expect(conflict.statusCode).toBe(409);
    expect(conflict.json()).toEqual({ code: "APPLICATION_ALREADY_INSTALLED", message: "Todo List is already installed from a file.", applicationName: "Todo List" });
    installPackageFile.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_BUSY", "Another action on this application is running."));
    expect(await post("?fileName=todo.tar.gz", owner)).toMatchObject({ statusCode: 409 });
  });

  it("answers 400 with the reason when the file is refused, and 500 with the message for any other failure", async () => {
    installPackageFile.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", "The package holds an entry it may not have: link"));
    const refused = await post("?fileName=todo.tar.gz", owner);
    expect(refused.statusCode).toBe(400);
    expect(refused.json()).toEqual({ code: "APPLICATION_PACKAGE_REFUSED", message: "The package holds an entry it may not have: link" });
    installPackageFile.mockRejectedValueOnce(new Error("disk full"));
    expect(await post("?fileName=todo.tar.gz", owner)).toMatchObject({ statusCode: 500 });
  });

  it("refuses a request that is not the file itself, and a body over 100 MiB with 413", async () => {
    const json = await app.inject({ method: "POST", url: "/rest/application-package-files?fileName=x", headers: { authorization: `Bearer ${OWNER}`, "content-type": "application/json" }, payload: {} });
    expect(json.statusCode).toBeGreaterThanOrEqual(400);
    expect(installPackageFile).not.toHaveBeenCalled();
    const tooLarge = await post("?fileName=big.tar.gz", owner, Buffer.alloc(APPLICATION_PACKAGE_MAX_BYTES + 1));
    expect(tooLarge.statusCode).toBe(413);
    expect(tooLarge.json()).toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("100 MiB") });
    expect(installPackageFile).not.toHaveBeenCalled();
  });
});
