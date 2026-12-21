import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockServerSettingsService = vi.hoisted(() => ({
  getAvailableSettings: vi.fn(),
  updateSetting: vi.fn(),
  deleteSetting: vi.fn(),
}));

const mockSearchProvisioningService = vi.hoisted(() => ({
  activeService: vi.fn(),
  use: vi.fn(),
}));

vi.mock("../../../../../../src/services/server-settings-service.js", () => ({
  getServerSettingsService: () => mockServerSettingsService,
}));

vi.mock("../../../../../../src/agent-tools/search/search-provisioning-service.js", () => ({
  getSearchProvisioningService: () => mockSearchProvisioningService,
}));

import { ServerSettingsResolver } from "../../../../../../src/api/graphql/types/server-settings.js";

describe("ServerSettingsResolver", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps available server settings from service", () => {
    mockServerSettingsService.getAvailableSettings.mockReturnValue([{
      key: "OLLAMA_HOSTS",
      value: "http://localhost:11434",
      description: "desc",
      isEditable: true,
      isDeletable: false,
    }]);
    expect(new ServerSettingsResolver().getServerSettings()).toEqual([{
      key: "OLLAMA_HOSTS",
      value: "http://localhost:11434",
      description: "desc",
      isEditable: true,
      isDeletable: false,
    }]);
  });

  it("forwards updateServerSetting to service", () => {
    mockServerSettingsService.updateSetting.mockReturnValue([true, "updated"]);
    expect(new ServerSettingsResolver().updateServerSetting("SETTING", "value")).toBe("updated");
    expect(mockServerSettingsService.updateSetting).toHaveBeenCalledWith("SETTING", "value");
  });

  it("forwards deleteServerSetting to service", () => {
    mockServerSettingsService.deleteSetting.mockReturnValue([true, "deleted"]);
    expect(new ServerSettingsResolver().deleteServerSetting("CUSTOM_SETTING")).toBe("deleted");
    expect(mockServerSettingsService.deleteSetting).toHaveBeenCalledWith("CUSTOM_SETTING");
  });

  it("reads only the active service; key metadata belongs to the Key Vault", () => {
    mockSearchProvisioningService.activeService.mockReturnValueOnce(null).mockReturnValueOnce("serper");
    const resolver = new ServerSettingsResolver();
    expect(resolver.activeSearchProvider()).toBeNull();
    expect(resolver.activeSearchProvider()).toBe("serper");
  });

  it("changes the search service without credentials and propagates a refusal", async () => {
    const resolver = new ServerSettingsResolver();
    mockSearchProvisioningService.use.mockResolvedValueOnce("serpapi").mockRejectedValueOnce(new Error("SEARCH_API_KEY_REQUIRED"));
    await expect(resolver.useSearchProvider("serpapi")).resolves.toBe("serpapi");
    expect(mockSearchProvisioningService.use).toHaveBeenCalledWith("serpapi");
    await expect(resolver.useSearchProvider("serper")).rejects.toThrow("SEARCH_API_KEY_REQUIRED");
  });
});
