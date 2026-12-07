import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ApplicationLinkTrustService } from "../../../src/application-orchestration/services/application-link-trust-service.js";
import { ApplicationLinkTrustStore } from "../../../src/application-orchestration/stores/application-link-trust-store.js";
import { ApplicationGlobalPlatformStateStore } from "../../../src/application-storage/stores/application-global-platform-state-store.js";

/** Link trust T (autobyteus-749, REQ-007): "Don't ask again" is kept on the node per application; no row means "ask". */
describe("ApplicationLinkTrustService", () => {
  let dataDir: string;
  const installed = new Set(["pkg::signal-desk", "pkg::atlas"]);

  const build = () => new ApplicationLinkTrustService({
    store: new ApplicationLinkTrustStore({
      globalPlatformStateStore: new ApplicationGlobalPlatformStateStore({ getAppDataDir: () => dataDir } as never),
    }),
    bundleService: { getApplicationById: async (id: string) => (installed.has(id) ? { id } as never : null) },
  });

  beforeEach(async () => { dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "link-trust-")); });
  afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }); });

  it("asks by default, trusts after Don't ask again, and asks again after the Links switch", async () => {
    const service = build();
    await expect(service.getLinkSettings("pkg::signal-desk")).resolves.toEqual({ askBeforeOpening: true });
    await expect(service.setLinkSettings("pkg::signal-desk", { askBeforeOpening: false })).resolves.toEqual({ askBeforeOpening: false });
    // Another service over the same node data reads it back: it survives a restart.
    await expect(build().getLinkSettings("pkg::signal-desk")).resolves.toEqual({ askBeforeOpening: false });
    await expect(service.getLinkSettings("pkg::atlas")).resolves.toEqual({ askBeforeOpening: true });
    await expect(service.setLinkSettings("pkg::signal-desk", { askBeforeOpening: true })).resolves.toEqual({ askBeforeOpening: true });
    expect(service.isTrusted("pkg::signal-desk")).toBe(false);
  });

  it("forgets the removed package's applications and keeps the others", async () => {
    const service = build();
    service.trust("pkg::signal-desk");
    service.trust("pkg::atlas");
    service.forgetApplications(["pkg::signal-desk", "pkg::never-trusted"]);
    expect(service.isTrusted("pkg::signal-desk")).toBe(false);
    expect(service.isTrusted("pkg::atlas")).toBe(true);
    service.forgetApplications([]);
    expect(service.isTrusted("pkg::atlas")).toBe(true);
  });

  it("refuses an application that is not installed, so no row outlives its application", async () => {
    const service = build();
    await expect(service.setLinkSettings("pkg::gone", { askBeforeOpening: false })).rejects.toThrow("was not found");
    await expect(service.getLinkSettings("pkg::gone")).rejects.toThrow("was not found");
    expect(service.isTrusted("pkg::gone")).toBe(false);
  });
});
