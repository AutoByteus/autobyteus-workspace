/**
 * autobyteus-808 C-E: the Shared folders list for the app. Each route calls `SharedFolders` once and answers its value,
 * or its refusal as `{ code, message, reason?, entry?, suggestedName? }` with its status; `writable` must be a boolean.
 */
import fastify, { type FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerSharedFolderRoutes } from "../../../../../src/api/rest/shared-folders.js";
import { SharedFolderRefusal } from "../../../../../src/computers/shared-folders.js";

let app: FastifyInstance | null = null;
afterEach(async () => { await app?.close(); app = null; });

const ENTRY = { name: "Tax 2025", path: "/Users/ann/Tax 2025", writable: false, canBeWritable: true, missing: false, waiting: null };

const serve = async () => {
  const sharedFolders = {
    view: vi.fn(async () => ({ sharedRoot: { path: "/Users/ann/AutoByteus-Shared", writable: false, canBeWritable: true, missing: true }, added: [ENTRY], maxAdded: 10 })),
    add: vi.fn(async () => ENTRY),
    setAccess: vi.fn(async () => ({ ...ENTRY, writable: true })),
    remove: vi.fn(async () => undefined),
    setSharedRootAccess: vi.fn(async () => ({ path: "/Users/ann/AutoByteus-Shared", writable: true, canBeWritable: true, missing: true })),
  };
  app = fastify();
  await app.register(async (rest) => registerSharedFolderRoutes(rest, sharedFolders), { prefix: "/rest" });
  return sharedFolders;
};

describe("the Shared folders routes (C-E)", () => {
  it("lists, adds, sets access, removes, and sets AutoByteus-Shared's access", async () => {
    const folders = await serve();
    expect((await app!.inject({ method: "GET", url: "/rest/shared-folders" })).json()).toMatchObject({ sharedRoot: { missing: true }, added: [ENTRY], maxAdded: 10 });
    const added = await app!.inject({ method: "POST", url: "/rest/shared-folders/added", payload: { path: "/Users/ann/Tax 2025" } });
    expect(added.statusCode).toBe(201);
    expect(folders.add).toHaveBeenCalledWith({ path: "/Users/ann/Tax 2025", name: undefined });
    expect((await app!.inject({ method: "PATCH", url: "/rest/shared-folders/added/Tax%202025", payload: { writable: true } })).json()).toMatchObject({ writable: true });
    expect(folders.setAccess).toHaveBeenCalledWith("Tax 2025", true);
    expect((await app!.inject({ method: "DELETE", url: "/rest/shared-folders/added/Tax%202025" })).statusCode).toBe(204);
    expect(folders.remove).toHaveBeenCalledWith("Tax 2025");
    expect((await app!.inject({ method: "PUT", url: "/rest/shared-folders/autobyteus-shared", payload: { writable: true } })).statusCode).toBe(200);
    expect(folders.setSharedRootAccess).toHaveBeenCalledWith(true);
  });

  it("answers a refusal with its details and status; a writable that is not a boolean is 400", async () => {
    const folders = await serve();
    folders.add.mockRejectedValueOnce(new SharedFolderRefusal("SHARED_FOLDER_NAME_TAKEN", "Tax is already in the list.", { suggestedName: "Tax 2" }));
    const taken = await app!.inject({ method: "POST", url: "/rest/shared-folders/added", payload: { path: "/x/Tax" } });
    expect(taken.statusCode).toBe(409);
    expect(taken.json()).toEqual({ code: "SHARED_FOLDER_NAME_TAKEN", message: "Tax is already in the list.", suggestedName: "Tax 2" });
    folders.add.mockRejectedValueOnce(new SharedFolderRefusal("SHARED_FOLDER_REFUSED", "refused", { reason: "credentials" }));
    expect((await app!.inject({ method: "POST", url: "/rest/shared-folders/added", payload: { path: "/x/.ssh" } })).json()).toMatchObject({ reason: "credentials" });
    folders.remove.mockRejectedValueOnce(new SharedFolderRefusal("SHARED_FOLDER_NOT_FOUND", "No added folder is named X."));
    expect((await app!.inject({ method: "DELETE", url: "/rest/shared-folders/added/X" })).statusCode).toBe(404);
    const invalid = await app!.inject({ method: "PATCH", url: "/rest/shared-folders/added/Tax", payload: { writable: "yes" } });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json()).toMatchObject({ code: "SHARED_FOLDERS_INVALID_REQUEST" });
    expect(folders.setAccess).not.toHaveBeenCalled();
  });
});
