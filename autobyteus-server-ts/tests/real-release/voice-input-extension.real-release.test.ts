/**
 * Provider real-release check (opt-in): Voice Input installed through a signed catalog by the real Extension Manager, with
 * the real package, the real voice runtime download and its speech model after explicit selection, then dictation through the node's
 * dictation route behind the real node access gate: English, Chinese and silence at the desktop's 48 kHz with an owner
 * credential, and (autobyteus-848 Step 1 gate) English at the phone apps' 16 kHz with a phone credential, after the
 * phone reads `available`. Also the page route: the packaged page is served with the sandbox CSP.
 *
 *   AUTOBYTEUS_VOICE_INPUT_REAL_E2E=1 pnpm -C autobyteus-server-ts test:voice-input-real-release
 *
 * The catalog is AutoByteus's published one, or a development catalog set by
 * AUTOBYTEUS_EXTENSIONS_CATALOG_URL / AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY.
 * For a candidate runtime use AUTOBYTEUS_TEST_VOICE_INPUT_MANIFEST_URL. macOS only (the clips come from `say`
 * and `ffmpeg`); downloads about 2 GB into a temporary folder, which is removed afterwards. Nothing under ~/.autobyteus
 * is used: the extensions folder and the speech model cache are temporary.
 */
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import fastify from "fastify";
import { afterAll, describe, expect, it, vi } from "vitest";
import { registerExtensionRoutes } from "../../src/api/rest/extensions.js";
import { readExtensionCatalogSource } from "../../src/extensions/catalog/extension-catalog-source.js";
import { thisPlatform } from "../../src/extensions/domain/extension-description.js";
import { composeExtensions } from "../../src/compositions/extensions-composition.js";
import type { ExtensionManager } from "../../src/extensions/services/extension-manager.js";
import { registerTestNodeAccess } from "../helpers/node-access-test-gate.js";

const OWNER = `own_${"o".repeat(43)}`;
const PHONE = `mra_${"p".repeat(43)}`;
const owner = { authorization: `Bearer ${OWNER}` };
const phone = { authorization: `Bearer ${PHONE}` };

/** The node's extension and dictation routes behind the real node access gate, with one owner and one phone credential. */
const gatedRoutesApp = async (extensions: ExtensionManager) => {
  const app = fastify();
  await registerTestNodeAccess(app, {
    launchCredential: OWNER,
    verifiers: [{ prefix: "mra_", verify: (credential) => credential === PHONE
      ? { ok: true, identity: { kind: "phone", deviceId: "phone-1" } }
      : { ok: false, refusal: { code: "NODE_CREDENTIAL_INVALID", message: "no" } as never } }],
  });
  await app.register(async (rest) => registerExtensionRoutes(rest, { extensions }), { prefix: "/rest" });
  await app.ready();
  return app;
};

const run = promisify(execFile);
const enabled = process.env.AUTOBYTEUS_VOICE_INPUT_REAL_E2E === "1" && process.platform === "darwin";

/** A `say` clip as mono PCM16 WAV at `rate`: 48 kHz as the desktop's microphones, 16 kHz as the phone apps record. */
const speech = async (dir: string, text: string, localePrefix: string, rate = 48_000): Promise<Buffer> => {
  const { stdout } = await run("say", ["-v", "?"]);
  const voice = stdout.split("\n").map((line) => line.trim().split(/\s{2,}/)).find(([, locale]) => locale?.startsWith(localePrefix))?.[0];
  if (!voice) throw new Error(`no macOS voice for ${localePrefix}`);
  const aiff = path.join(dir, `${localePrefix}.aiff`);
  const wav = path.join(dir, `${localePrefix}-${rate}.wav`);
  await run("say", ["-v", voice, "-o", aiff, text]);
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", aiff, "-ac", "1", "-ar", String(rate), "-c:a", "pcm_s16le", wav]);
  return fs.readFile(wav);
};
const silence = async (dir: string): Promise<Buffer> => {
  const wav = path.join(dir, "silence.wav");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "1", "-c:a", "pcm_s16le", wav]);
  return fs.readFile(wav);
};

describe.skipIf(!enabled)("Voice Input real release", () => {
  let root: string;
  let manager: ExtensionManager;
  let app: Awaited<ReturnType<typeof gatedRoutesApp>>;

  afterAll(async () => {
    await app?.close();
    await manager?.stopAll();
    vi.unstubAllEnvs();
    if (root) await fs.rm(root, { recursive: true, force: true });
  });

  it("installs unconfigured, dictates after built-in selection, and tracks endpoint health for phones", async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "voice-input-real-release-"));
    vi.stubEnv("HF_HOME", path.join(root, "huggingface"));
    const manifest = process.env.AUTOBYTEUS_TEST_VOICE_INPUT_MANIFEST_URL;
    if (manifest) vi.stubEnv("AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL", manifest);
    manager = composeExtensions({
      dataDir: path.join(root, "server-data"), platform: thisPlatform(), isDesktopNode: true,
      catalogSource: readExtensionCatalogSource(), fetch: globalThis.fetch,
      readUserDesktop: async () => null,
    });
    app = await gatedRoutesApp(manager);
    const item = async () => (await manager.list({ refreshCatalog: false })).extensions.find((entry) => entry.id === "voice-input");

    const listed = await manager.list({ refreshCatalog: true });
    expect(listed.catalog).toBe("verified");
    expect(listed.extensions.find((entry) => entry.id === "voice-input")).toMatchObject({ state: "notInstalled" });

    const action = (name: string, payload = {}, headers = owner) =>
      app.inject({ method: "POST", url: "/rest/extensions/voice-input/actions/" + name, headers, payload });
    const settings = async () => {
      const result = await action("getSettings");
      expect(result.statusCode).toBe(200);
      return result.json().output;
    };
    const availability = async (available: boolean) => {
      const result = await app.inject({ method: "GET", url: "/rest/voice-input", headers: phone });
      expect([result.statusCode, result.json()]).toEqual([200, { available }]);
    };
    const waitForProvider = async (timeout: number) => {
      const deadline = Date.now() + timeout;
      let view = await settings();
      while (view.status.state === "gettingReady" && Date.now() < deadline) {
        await delay(500);
        view = await settings();
      }
      return view;
    };

    await manager.install("voice-input");
    await vi.waitFor(async () => {
      const installed = await item();
      expect(installed).toMatchObject({ state: "installed", enabled: true });
      expect(installed?.starting).toBeFalsy();
    }, { timeout: 60_000, interval: 500 });
    expect(await settings()).toMatchObject({
      provider: null, builtIn: { prepared: null }, status: { reason: { code: "none-chosen" } },
    });
    await availability(false);
    expect((await action("setProvider", { kind: "built-in" }, phone)).statusCode).toBe(403);
    expect((await action("setProvider", { kind: "built-in" })).statusCode).toBe(200);
    const part = path.join(root, "server-data", "extensions", "voice-input", "package", "server", "index.mjs");
    const { VERSION: runtimeVersion } = await import(pathToFileURL(part).href);
    expect(runtimeVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(await waitForProvider(25 * 60_000)).toMatchObject({
      status: { state: "ready" }, builtIn: { prepared: { runtimeVersion } },
    });

    const page = await app.inject({ method: "GET", url: "/rest/extensions/voice-input/ui/index.html", headers: { ...owner, host: "127.0.0.1:29695" } });
    expect(page.statusCode).toBe(200);
    expect(page.headers["content-security-policy"]).toContain("connect-src 'none'");

    const clips = await fs.mkdtemp(path.join(root, "clips-"));
    const transcribe = async (bytes: Buffer, credential: Record<string, string> = owner) => {
      const answer = await app.inject({ method: "POST", url: "/rest/voice-input/transcribe", headers: { ...credential, "content-type": "audio/wav" }, payload: bytes });
      expect(answer.statusCode).toBe(200);
      return answer.json().output as { text: string; noSpeech: boolean; detectedLanguage: string | null };
    };
    const setLanguage = async (language: string) => {
      expect((await action("setLanguage", { language })).statusCode).toBe(200);
    };

    await setLanguage("en");
    const english = await transcribe(await speech(clips, "Please summarize the meeting notes.", "en_"));
    expect(english.text.toLowerCase()).toContain("meeting");
    // autobyteus-848 Step 1 gate: the phone reads N-1, then dictates a 16 kHz recording through N-2.
    await availability(true);
    const phoneClip = await speech(clips, "Please summarize the meeting notes.", "en_", 16_000);
    const phoneEnglish = await transcribe(phoneClip, phone);
    expect(phoneEnglish.text.toLowerCase()).toContain("meeting");
    expect(phoneEnglish.noSpeech).toBe(false);
    await setLanguage("zh");
    const chinese = await transcribe(await speech(clips, "你好世界", "zh_"));
    expect(chinese.text).toMatch(/你好|世界/);
    await setLanguage("auto");
    expect(await transcribe(await silence(clips))).toMatchObject({ noSpeech: true, text: "" });

    // Fail an in-flight phone upload after a healthy N-1; no fallback to the prepared model.
    let mode: "ready" | "refuse" | "hang" = "ready";
    let posts = 0;
    const endpoint = createServer((req, res) => {
      req.resume();
      if (req.url === "/v1/audio/transcriptions") posts++;
      req.on("end", () => {
        if (mode !== "hang") res.writeHead(mode === "ready" ? 200 : 401).end("{}");
      });
    });
    await new Promise<void>((resolve, reject) => endpoint.once("error", reject).listen(0, "127.0.0.1", resolve));
    try {
      const address = endpoint.address();
      if (!address || typeof address === "string") throw new Error("Missing test endpoint");
      const provider = { kind: "endpoint", url: "http://127.0.0.1:" + address.port };
      expect((await action("setProvider", provider)).statusCode).toBe(200);
      expect((await waitForProvider(10_000)).status.state).toBe("ready");
      await availability(true);
      mode = "refuse";
      const refusal = await app.inject({
        method: "POST", url: "/rest/voice-input/transcribe", headers: { ...phone, "content-type": "audio/wav" }, payload: phoneClip,
      });
      expect(refusal.statusCode).toBe(500);
      expect(refusal.json()).toMatchObject({ code: "ACTION_FAILED", message: expect.stringMatching(/refused the key/i) });
      expect(posts).toBe(1);
      await availability(false);
      expect(await settings()).toMatchObject({ provider, status: { reason: { code: "key-refused" } } });

      // Exercise the real 30 s freshness interval and probe timeout, not a second setProvider.
      mode = "hang";
      await delay(31_000);
      const start = Date.now();
      await availability(false);
      expect(Date.now() - start).toBeLessThan(5000);
      expect(await settings()).toMatchObject({ provider, status: { reason: { code: "unreachable" } } });
      mode = "ready";
      await delay(31_000);
      await availability(true);
    } finally {
      endpoint.close();
      endpoint.closeAllConnections();
    }
    await manager.remove("voice-input");
    expect(await item()).toMatchObject({ state: "notInstalled" });
    await availability(false);
  }, 30 * 60_000);
});
