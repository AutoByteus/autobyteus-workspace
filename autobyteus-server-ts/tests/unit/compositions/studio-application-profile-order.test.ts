/**
 * autobyteus-80 UC-014 / AR-013: on a (re)started studio the Application profile is attached to the process
 * AgentRunManager in the platform build, so binding recovery after listen finds it. Closing the studio detaches
 * the profile after the platform stopped. Builds the real studio server; only the manager's attach, the lifecycle's
 * recovery and the platform stop are observed.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { ApplicationExecutionUnavailableError } from "../../../src/agent-execution/runtime/agent-run-execution-profile.js";
import { ApplicationPlatformLifecycle } from "../../../src/application-platform/runtime/application-platform-lifecycle.js";
import { buildStudioServer } from "../../../src/compositions/build-studio-server.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";

let dataDir: string | null = null;
afterAll(() => { if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); });

describe("studio Application profile order (autobyteus-80 UC-014, AR-013)", () => {
  it("attaches the profile in the build, before binding recovery, and detaches it after the platform stopped", async () => {
    const events: string[] = [];
    const attach = AgentRunManager.prototype.attachApplicationProfile;
    vi.spyOn(AgentRunManager.prototype, "attachApplicationProfile").mockImplementation(function (this: AgentRunManager, profile) {
      events.push("attach");
      const detach = attach.call(this, profile);
      return () => { events.push("detach"); detach(); };
    });
    const recover = ApplicationPlatformLifecycle.prototype.recoverAfterListen;
    vi.spyOn(ApplicationPlatformLifecycle.prototype, "recoverAfterListen").mockImplementation(function (this: ApplicationPlatformLifecycle) {
      events.push(`recover(profile ${AgentRunManager.getInstance().executionProfile("application").kind})`);
      return recover.call(this);
    });
    const stop = ApplicationPlatformLifecycle.prototype.stop;
    vi.spyOn(ApplicationPlatformLifecycle.prototype, "stop").mockImplementation(function (this: ApplicationPlatformLifecycle) {
      events.push("platform stop");
      return stop.call(this);
    });

    dataDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "studio-application-profile-")));
    fs.writeFileSync(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    if (!appConfigProvider.config.isInitialized()) appConfigProvider.config.initialize();
    const studio = await buildStudioServer({
      appConfig: appConfigProvider.config,
      loggingConfig: { pinoLogLevel: "silent", httpAccessLogMode: "off", includeNoisyHttpAccessRoutes: false, scopedLogLevelOverrides: [] },
    });
    const manager = AgentRunManager.getInstance();
    // Built, not yet listening: the profile is already there.
    expect(events).toEqual(["attach"]);
    expect(manager.executionProfile("application").kind).toBe("application");

    await studio.applicationRuntime.lifecycle.prepareBeforeListen();
    await studio.applicationRuntime.lifecycle.recoverAfterListen();
    expect(events).toEqual(["attach", "recover(profile application)"]);

    await studio.fastify.close();
    expect(events).toEqual(["attach", "recover(profile application)", "platform stop", "detach"]);
    expect(() => manager.executionProfile("application")).toThrow(ApplicationExecutionUnavailableError);
  }, 60_000);
});
