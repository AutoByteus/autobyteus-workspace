import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ data: {} as Record<string, string> }));
const mockConfig = vi.hoisted(() => ({
  getConfigData: vi.fn(() => store.data),
  get: vi.fn((key: string) => store.data[key]),
  set: vi.fn((key: string, value: string) => { store.data[key] = value; }),
  delete: vi.fn(),
}));

vi.mock("../../../../src/config/app-config-provider.js", () => ({
  appConfigProvider: { get config() { return mockConfig; } },
}));
vi.mock("../../../../src/agent-tools/media/register-media-tools.js", () => ({ reloadMediaToolSchemas: vi.fn() }));

import { ServerSettingsService } from "../../../../src/services/server-settings-service.js";
import { isSensitiveSettingName } from "../../../../src/services/server-setting-secret-names.js";
import { parseRelayedNodeSettings } from "../../../../src/credential-proxy/provider-relays/provider-relay-settings.js";

const RUNTIMES = "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES";
const SWITCH = "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS";
const SENSITIVE_REFUSAL = "Sensitive settings must use their write-only credential editor.";

describe("server setting secret names and the relay login-token settings (autobyteus-22 item A)", () => {
  beforeEach(() => {
    store.data = {};
    vi.clearAllMocks();
  });

  it("saves both relay login-token settings and lists them with their values and descriptions (AC-A1)", () => {
    const service = new ServerSettingsService();

    expect(service.updateSetting(RUNTIMES, " codex_app_server , claude_agent_sdk ,")).toEqual([
      true, `Server setting '${RUNTIMES}' has been updated successfully.`,
    ]);
    expect(service.updateSetting(SWITCH, "TRUE")[0]).toBe(true);
    expect(store.data).toEqual({ [RUNTIMES]: "codex_app_server,claude_agent_sdk", [SWITCH]: "true" });

    const listed = new ServerSettingsService().getAvailableSettings();
    expect(listed).toContainEqual(expect.objectContaining({
      key: RUNTIMES, value: "codex_app_server,claude_agent_sdk", description: expect.stringContaining("login token"),
      isEditable: true, isDeletable: false,
    }));
    expect(listed).toContainEqual(expect.objectContaining({
      key: SWITCH, value: "true", description: expect.stringContaining("login tokens"), isEditable: true, isDeletable: false,
    }));
  });

  it("stores a saved list in the shape the node reads at its next start", () => {
    const service = new ServerSettingsService();
    service.updateSetting(RUNTIMES, "grok_build, codex_app_server");
    const settings = parseRelayedNodeSettings((key) => ({ ...store.data, AUTOBYTEUS_PROVIDER_RELAY_PEER: `srv_${"a".repeat(32)}` })[key]);
    expect(settings?.loginTokenRuntimes).toEqual(new Set(["grok_build", "codex_app_server"]));
  });

  it("accepts an empty runtime list (clears it) and false for the switch", () => {
    const service = new ServerSettingsService();
    expect(service.updateSetting(RUNTIMES, "  ")[0]).toBe(true);
    expect(service.updateSetting(SWITCH, " False ")[0]).toBe(true);
    expect(store.data).toEqual({ [RUNTIMES]: "", [SWITCH]: "false" });
  });

  it("refuses an unknown runtime with the message the node gives at startup, and saves nothing (AC-A1)", () => {
    const service = new ServerSettingsService();
    const message = `${RUNTIMES} names 'codex'; allowed: claude_agent_sdk, codex_app_server, grok_build.`;

    expect(service.updateSetting(RUNTIMES, "claude_agent_sdk,codex")).toEqual([false, message]);
    expect(mockConfig.set).not.toHaveBeenCalled();
    expect(() => parseRelayedNodeSettings((key) => ({
      AUTOBYTEUS_PROVIDER_RELAY_PEER: `srv_${"a".repeat(32)}`, [RUNTIMES]: "codex",
    })[key])).toThrow(`PROVIDER_RELAY_SETTINGS_INVALID: ${message}`);
  });

  it.each(["yes", "1", "on", "true,false"])("refuses the switch value %s and saves nothing (AC-A1)", (value) => {
    expect(new ServerSettingsService().updateSetting(SWITCH, value)).toEqual([false, `${SWITCH} must be true or false.`]);
    expect(mockConfig.set).not.toHaveBeenCalled();
  });

  it.each([
    "AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE",
    RUNTIMES,
    SWITCH,
  ])("exempts exactly the non-secret name %s", (key) => {
    expect(isSensitiveSettingName(key)).toBe(false);
  });

  it.each([
    "CUSTOM_ACCESS_TOKEN",
    "OPENAI_API_KEY",
    "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS_SECRET",
    "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN",
    "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES_X",
    "X_AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS",
    "autobyteus_provider_relay_login_tokens",
  ])("keeps the near miss %s refused and hidden (AC-A2)", (key) => {
    store.data = { [key]: "synthetic-not-a-credential" };
    const service = new ServerSettingsService();

    expect(isSensitiveSettingName(key)).toBe(true);
    expect(service.updateSetting(key, "replacement")).toEqual([false, SENSITIVE_REFUSAL]);
    expect(service.getAvailableSettings().find((setting) => setting.key === key)).toBeUndefined();
    expect(mockConfig.set).not.toHaveBeenCalled();
  });
});
