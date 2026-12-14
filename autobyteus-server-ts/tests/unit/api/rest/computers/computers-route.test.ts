/**
 * autobyteus-808 C-E: the node's computers for the app. Each route calls `ComputerManager` once with what was asked and
 * answers its value (201 for a new computer, 204 for nothing), or its refusal as `{ code, message }`: 404 for a computer
 * that is not there, 400 for what was asked, 409 for its state.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerComputerRoutes } from "../../../../../src/api/rest/computers.js";
import { ComputerRefusal } from "../../../../../src/computers/computer-refusal.js";

let app: FastifyInstance | null = null;
afterEach(async () => { await app?.close(); app = null; });

const ITEM = { computerId: "cmp_0a1b2c3d4e", kind: "plain", state: "starting", owner: { kind: "user", name: "Books" } };

const serve = async () => {
  const computers = {
    list: vi.fn(async () => ({ computers: [ITEM], limits: { running: 4, kept: 4 }, firstDownload: { plain: false, autobyteus: true } })),
    createKept: vi.fn(async () => ITEM),
    startKept: vi.fn(async () => ITEM),
    stopKept: vi.fn(async () => ({ ...ITEM, state: "stopped" })),
    restartKept: vi.fn(async () => ITEM),
    editKept: vi.fn(async () => ITEM),
    deleteKept: vi.fn(async () => undefined),
    closeTemporary: vi.fn(async () => undefined),
    accessCode: vi.fn(async () => "autobyteus-access:abc"),
    restartEngine: vi.fn(async () => undefined),
  };
  app = fastify();
  await app.register(async (rest) => registerComputerRoutes(rest, computers as never), { prefix: "/rest" });
  return computers;
};
const call = (method: "GET" | "POST" | "PATCH" | "DELETE", url: string, payload?: Record<string, unknown>) =>
  app!.inject({ method, url: `/rest${url}`, ...(payload ? { payload } : {}) });

describe("the computers routes (C-E)", () => {
  it("each route calls the manager with what was asked and answers its value", async () => {
    const computers = await serve();
    expect((await call("GET", "/computers")).json()).toMatchObject({ computers: [ITEM], limits: { running: 4, kept: 4 } });
    const created = await call("POST", "/computers", { name: "Books", kind: "plain", folders: ["Tax"], extra: true });
    expect(created.statusCode).toBe(201);
    expect(computers.createKept).toHaveBeenCalledWith({ name: "Books", kind: "plain", folders: ["Tax"] });
    for (const action of ["start", "stop", "restart"] as const) {
      expect((await call("POST", `/computers/cmp_0a1b2c3d4e/${action}`)).statusCode).toBe(200);
      expect(computers[`${action}Kept`]).toHaveBeenCalledWith("cmp_0a1b2c3d4e");
    }
    await call("PATCH", "/computers/cmp_0a1b2c3d4e", { name: "Reading" });
    expect(computers.editKept).toHaveBeenLastCalledWith("cmp_0a1b2c3d4e", { name: "Reading" });
    await call("PATCH", "/computers/cmp_0a1b2c3d4e", { folders: [] });
    expect(computers.editKept).toHaveBeenLastCalledWith("cmp_0a1b2c3d4e", { folders: [] });
    expect((await call("DELETE", "/computers/cmp_0a1b2c3d4e")).statusCode).toBe(204);
    expect((await call("POST", "/computers/cmp_1111111111/close")).statusCode).toBe(204);
    expect(computers.closeTemporary).toHaveBeenCalledWith("cmp_1111111111");
    expect((await call("POST", "/computers/cmp_0a1b2c3d4e/access-code")).json()).toEqual({ accessCode: "autobyteus-access:abc" });
    expect((await call("POST", "/computer-engine/restart")).statusCode).toBe(204);
    expect(computers.restartEngine).toHaveBeenCalledTimes(1);
  });

  it("a refusal answers its code and message: 404 not found, 400 what was asked, 409 its state; another error is the server's", async () => {
    const computers = await serve();
    const refusing = (code: ConstructorParameters<typeof ComputerRefusal>[0]) => async () => { throw new ComputerRefusal(code, `${code} text`); };
    const cases: Array<[ConstructorParameters<typeof ComputerRefusal>[0], number]> = [
      ["COMPUTER_NOT_FOUND", 404], ["COMPUTER_NAME_INVALID", 400], ["COMPUTER_SHARED_FOLDER_NOT_LISTED", 400], ["COMPUTER_ARGUMENT_INVALID", 400],
      ["COMPUTER_NAME_TAKEN", 409], ["COMPUTER_KEPT_LIMIT_REACHED", 409], ["COMPUTER_LIMIT_REACHED", 409], ["COMPUTER_NOT_READY", 409],
      ["COMPUTER_NOT_YOURS", 409], ["COMPUTER_ENGINE_UNAVAILABLE", 409],
    ];
    for (const [code, status] of cases) {
      computers.startKept.mockImplementationOnce(refusing(code));
      const response = await call("POST", "/computers/cmp_0a1b2c3d4e/start");
      expect(response.statusCode, code).toBe(status);
      expect(response.json()).toEqual({ code, message: `${code} text` });
    }
    computers.list.mockRejectedValueOnce(new Error("disk gone"));
    expect((await call("GET", "/computers")).statusCode).toBe(500);
  });
});
