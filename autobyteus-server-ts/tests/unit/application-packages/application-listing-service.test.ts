/**
 * The listing's policy (design-spec SP-1..SP-3): what the view shows in each list state, and when Install and Update
 * are allowed. The list is the real `SignedList` over a signed test listing; the command service and the registry are
 * doubles, because what they do with the files is proved in application-package-command-service-archive.
 */
import { generateKeyPairSync } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignedList } from "../../../src/distribution/signed-list.js";
import { ApplicationPackageError } from "../../../src/application-packages/application-package-error.js";
import { readApplicationListingEntry } from "../../../src/application-packages/listing/application-listing-entry.js";
import { ApplicationListingService } from "../../../src/application-packages/listing/application-listing-service.js";
import type { ListingPackageRecord } from "../../../src/application-packages/types.js";
import { TestListingWeb, TEST_ICON } from "../../helpers/application-listing-publisher.js";
import { packTestApplication } from "../../helpers/application-package-archive.js";

let web: TestListingWeb;
let installed: ListingPackageRecord[];
let busyPackageIds: Set<string>;

const record = (listingId: string, version: string, name = listingId): ListingPackageRecord => ({
  packageId: `application-listing:${listingId}`, rootPath: `/data/listing/${listingId}`, sourceKind: "LISTING", listingId, name, version, createdAt: "t0", updatedAt: "t0",
});
const build = () => {
  const commands = {
    installListedPackage: vi.fn(async () => undefined),
    updateListedPackage: vi.fn(async () => undefined),
    isBusy: vi.fn((packageId: string) => busyPackageIds.has(packageId)),
  };
  const service = new ApplicationListingService({
    list: new SignedList({ ...web.source, listField: "applications", readEntry: readApplicationListingEntry, logName: "APPLICATIONS_LISTING" }, web.fetch),
    registry: { listListingPackageRecords: async () => installed },
    commands,
  });
  return { service, commands };
};
const publish = async (...entries: { id: string; version: string; minimumAutoByteus?: string; requires?: Record<string, string>; name?: string }[]) => {
  const { bytes } = await packTestApplication("todo");
  web.publishListing(entries.map((entry) => web.publishPackage(bytes, entry)));
};

beforeEach(() => { web = new TestListingWeb(); installed = []; busyPackageIds = new Set(); vi.spyOn(console, "warn").mockImplementation(() => undefined); });

describe("view (REQ-001, REQ-008, REQ-009; AC-001, AC-006, AC-007)", () => {
  it("lists every verified entry with its state, and the installed ones the listing no longer holds", async () => {
    await publish(
      { id: "acme/todo", version: "1.1.0", name: "Todo" },
      { id: "acme/notes", version: "2.0.0", name: "Notes" },
      { id: "acme/paid", version: "1.0.0", name: "Paid", requires: { manifestVersion: "5", license: "1" } },
    );
    installed = [record("acme/todo", "1.0.0", "Todo"), record("acme/notes", "2.0.0", "Notes"), record("gone/app", "0.9.0", "Gone App")];
    busyPackageIds.add("application-listing:acme/notes");
    const { service } = build();
    const view = await service.view(true);
    expect(view.status).toBe("verified");
    expect(view.items.map((item) => item.listingId)).toEqual(["acme/todo", "acme/notes", "acme/paid", "gone/app"]);
    expect(view.items[0]).toMatchObject({ name: "Todo", publisher: "Acme", version: "1.1.0", icon: TEST_ICON, needsNewerAutoByteus: false, installedPackageId: "application-listing:acme/todo", installedVersion: "1.0.0", updateAvailable: true, busy: false });
    expect(view.items[1]).toMatchObject({ installedVersion: "2.0.0", updateAvailable: false, busy: true });
    expect(view.items[2]).toMatchObject({ needsNewerAutoByteus: true, installedPackageId: null, updateAvailable: false });
    expect(view.items[3]).toEqual({
      listingId: "gone/app", name: "Gone App", description: null, publisher: null, version: null, icon: null, translations: null,
      minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: "application-listing:gone/app", installedVersion: "0.9.0", updateAvailable: false, busy: false,
    });
  });

  it("does not suggest a host upgrade or accept any install action for an older entry (AC-020)", async () => {
    const id = "acme/todo";
    await publish({ id, name: "Todo", version: "2.0.0", minimumAutoByteus: "1.5.16-beta.9", requires: { frontendSdkContractVersion: "6" } });
    const { service, commands } = build();
    const [item] = (await service.view(true)).items;
    expect(item).toMatchObject({ madeForOlderAutoByteus: true, needsNewerAutoByteus: false, minimumAutoByteus: null });
    const refusal = { code: "APPLICATION_PACKAGE_REFUSED", message: "Todo 2.0.0 was made for an older AutoByteus." };
    await expect(service.install(id)).rejects.toMatchObject(refusal);
    installed = [record(id, "1.0.0")];
    expect((await service.view(false)).items[0].updateAvailable).toBe(false);
    await expect(service.update(id)).rejects.toMatchObject(refusal);
    installed = [record(id, "2.0.0")];
    await expect(service.reinstall(id)).rejects.toMatchObject(refusal);
    expect(commands.installListedPackage).not.toHaveBeenCalled();
    expect(commands.updateListedPackage).not.toHaveBeenCalled();
  });

  it("hides minimum on a runnable entry", async () => {
    await publish({ id: "acme/todo", version: "1.1.0", minimumAutoByteus: "1.5.16-beta.9" });
    const [item] = (await build().service.view(true)).items;
    expect(item).toMatchObject({ madeForOlderAutoByteus: false, needsNewerAutoByteus: false, minimumAutoByteus: null });
  });

  it("offers no update to an entry that needs a newer AutoByteus, even with a higher version", async () => {
    await publish({ id: "acme/todo", version: "2.0.0", minimumAutoByteus: "9.9.9", requires: { manifestVersion: "6" } });
    installed = [record("acme/todo", "1.0.0")];
    const [item] = (await build().service.view(true)).items;
    expect(item).toMatchObject({ minimumAutoByteus: "9.9.9", needsNewerAutoByteus: true, updateAvailable: false, installedVersion: "1.0.0" });
  });

  it("an unreachable listing shows only the installed applications with their versions", async () => {
    await publish({ id: "acme/todo", version: "1.1.0" });
    installed = [record("acme/todo", "1.0.0", "Todo")];
    web.unreachable = true;
    const view = await build().service.view(true);
    expect(view.status).toBe("unreachable");
    expect(view.items).toEqual([expect.objectContaining({ listingId: "acme/todo", name: "Todo", version: null, installedVersion: "1.0.0", updateAvailable: false })]);
  });

  it("a listing that does not verify offers nothing, even after an earlier verified fetch", async () => {
    await publish({ id: "acme/todo", version: "1.1.0" });
    const { service } = build();
    expect((await service.view(true)).items).toHaveLength(1);
    web.publishListing([], generateKeyPairSync("ed25519").privateKey);
    const view = await service.view(true);
    expect(view).toEqual({ status: "unverified", items: [] });
  });

  it("without refresh it answers from memory and fetches nothing", async () => {
    await publish({ id: "acme/todo", version: "1.1.0" });
    const { service } = build();
    expect(await service.view(false)).toEqual({ status: "unreachable", items: [] });
    expect(web.requested).toEqual([]);
    await service.view(true);
    web.requested.length = 0;
    expect((await service.view(false)).items).toHaveLength(1);
    expect(web.requested).toEqual([]);
  });

  it("skips an entry that does not read, naming its id, and keeps the first of a repeated id", async () => {
    const warn = vi.mocked(console.warn);
    const { bytes } = await packTestApplication("todo");
    const good = web.publishPackage(bytes, { id: "acme/todo", version: "1.0.0", name: "First" });
    web.publishListing([{ id: "acme/broken" }, good, { ...good, name: "Second", version: "9.9.9" }]);
    const view = await build().service.view(true);
    expect(view.items.map((item) => [item.listingId, item.name])).toEqual([["acme/todo", "First"]]);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^APPLICATIONS_LISTING_ENTRY_SKIPPED: acme\/broken:/));
  });
});

describe("install and update (REQ-002, REQ-004, REQ-006, REQ-009; AC-006, AC-007)", () => {
  const refused = async (work: Promise<unknown>, code: string) => {
    const error = await work.then(() => null, (thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(ApplicationPackageError);
    expect((error as ApplicationPackageError).code).toBe(code);
  };

  it("fetches the listing first and hands the entry to the command service, then answers the view", async () => {
    await publish({ id: "acme/todo", version: "1.0.0" });
    const { service, commands } = build();
    const view = await service.install("acme/todo");
    expect(web.requested).toEqual([web.source.url, `${web.source.url}.sig`]);
    expect(commands.installListedPackage).toHaveBeenCalledWith(expect.objectContaining({ id: "acme/todo", version: "1.0.0" }));
    expect(view.status).toBe("verified");
  });

  it("refuses Install and Update unless the listing verifies now: unreachable, unverified", async () => {
    await publish({ id: "acme/todo", version: "1.0.0" });
    const { service, commands } = build();
    await service.view(true);
    web.unreachable = true;
    await refused(service.install("acme/todo"), "APPLICATION_LISTING_NOT_VERIFIED");
    web.unreachable = false;
    web.publishListing([], generateKeyPairSync("ed25519").privateKey);
    await refused(service.update("acme/todo"), "APPLICATION_LISTING_NOT_VERIFIED");
    expect(commands.installListedPackage).not.toHaveBeenCalled();
    expect(commands.updateListedPackage).not.toHaveBeenCalled();
  });

  it("refuses an entry that is not listed, and one that needs a newer AutoByteus, also for a direct request", async () => {
    await publish({ id: "acme/todo", version: "1.0.0", requires: { manifestVersion: "6" } });
    const { service, commands } = build();
    await refused(service.install("acme/nothing"), "APPLICATION_NOT_LISTED");
    await refused(service.install("acme/todo"), "APPLICATION_NEEDS_NEWER_AUTOBYTEUS");
    await refused(service.update("acme/todo"), "APPLICATION_NEEDS_NEWER_AUTOBYTEUS");
    expect(commands.installListedPackage).not.toHaveBeenCalled();
  });

  it("refuses an Update unless the listed version is higher than the installed one", async () => {
    await publish({ id: "acme/todo", version: "1.1.0" });
    const { service, commands } = build();
    installed = [record("acme/todo", "1.1.0")];
    await refused(service.update("acme/todo"), "APPLICATION_PACKAGE_REFUSED");
    installed = [record("acme/todo", "1.2.0")];
    await refused(service.update("acme/todo"), "APPLICATION_PACKAGE_REFUSED");
    expect(commands.updateListedPackage).not.toHaveBeenCalled();
    installed = [record("acme/todo", "1.0.0")];
    await service.update("acme/todo");
    expect(commands.updateListedPackage).toHaveBeenCalledTimes(1);
    expect(commands.updateListedPackage).toHaveBeenCalledWith(expect.objectContaining({ id: "acme/todo", version: "1.1.0" }));
  });

  it("decides no install state itself: Install and Update go to the command service whatever the records and the busy set say, and its refusals pass through (AR-006)", async () => {
    await publish({ id: "acme/todo", version: "1.1.0" });
    const { service, commands } = build();
    // Installed and busy: Install still goes to the command service, which answers APPLICATION_ALREADY_INSTALLED / APPLICATION_BUSY under its lock.
    installed = [record("acme/todo", "1.0.0")];
    busyPackageIds.add("application-listing:acme/todo");
    commands.installListedPackage.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_BUSY", "Another action on this application is running.", "Todo"));
    await refused(service.install("acme/todo"), "APPLICATION_BUSY");
    commands.updateListedPackage.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_BUSY", "Another action on this application is running.", "Todo"));
    await refused(service.update("acme/todo"), "APPLICATION_BUSY");
    commands.installListedPackage.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_ALREADY_INSTALLED", "Todo is already installed.", "Todo"));
    await refused(service.install("acme/todo"), "APPLICATION_ALREADY_INSTALLED");
    expect(commands.installListedPackage).toHaveBeenCalledTimes(2);
    // Not installed: Update goes to the command service, which answers APPLICATION_NOT_INSTALLED under its lock.
    installed = [];
    busyPackageIds.clear();
    commands.updateListedPackage.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_NOT_INSTALLED", "Todo is not installed.", "Todo"));
    await refused(service.update("acme/todo"), "APPLICATION_NOT_INSTALLED");
    expect(commands.updateListedPackage).toHaveBeenCalledTimes(2);
  });
});

describe("Reinstall (AC-016)", () => {
  const id = "acme/todo";
  beforeEach(() => { installed = [record(id, "1.2.0", "Todo")]; });

  it("replaces the same version in place and returns the view", async () => {
    await publish({ id, version: "1.2.0" });
    const { service, commands } = build();
    const view = await service.reinstall(id);
    expect(commands.updateListedPackage).toHaveBeenCalledWith(expect.objectContaining({ id, version: "1.2.0" }));
    expect(commands.installListedPackage).not.toHaveBeenCalled();
    expect(view.items[0]).toMatchObject({ installedVersion: "1.2.0", updateAvailable: false });
  });

  it.each([
    ["1.10.0", "Use Update"],
    ["1.1.0", "Todo 1.2.0 is no longer listed."],
    [null, "Todo 1.2.0 is no longer listed."],
  ] as const)("refuses a changed or missing version (%s)", async (version, reason) => {
    if (version) await publish({ id, version });
    else web.publishListing([]);
    const { service, commands } = build();
    await expect(service.reinstall(id)).rejects.toMatchObject({
      code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining(reason),
    });
    expect(commands.updateListedPackage).not.toHaveBeenCalled();
  });

  it("requires a fresh verified listing, a runnable entry and an installed record", async () => {
    const { service, commands } = build();
    await publish({ id, version: "1.2.0" });
    await service.view(true);
    web.publishListing([], generateKeyPairSync("ed25519").privateKey);
    await expect(service.reinstall(id)).rejects.toMatchObject({ code: "APPLICATION_LISTING_NOT_VERIFIED" });
    await publish({ id, version: "1.2.0", requires: { manifestVersion: "6" } });
    await expect(service.reinstall(id)).rejects.toMatchObject({ code: "APPLICATION_NEEDS_NEWER_AUTOBYTEUS" });
    installed = [];
    await publish({ id, version: "1.2.0" });
    await expect(service.reinstall(id)).rejects.toMatchObject({ code: "APPLICATION_NOT_INSTALLED" });
    expect(commands.updateListedPackage).not.toHaveBeenCalled();
  });
});
