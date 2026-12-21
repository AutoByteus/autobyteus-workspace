import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { harness, script, versionProgram, type Harness } from "./node-installs-fixtures.js";

const stable = "1.0.117";
const unified = "2.0.25";
const offer = (version = unified) => ({ channel: "unified", version, switchArgv: null });
let h: Harness;
afterEach(() => h?.cleanup());
const start = async () => {
  const store = h.reopen();
  store.open();
  await store.reconcile();
  return store;
};
type Store = Harness["installs"];
const check = (store: Store) => store.readNewestVersion(h.strategyOf("grok"));
const update = (store: Store, target = stable) => store.startUpdate(h.strategyOf("grok"), "grok", "1.0.106", target).finished;
const change = (store: Store, version = unified) => store.startSwitchChannel(h.strategyOf("grok"), "grok", stable, offer(version)).finished;
const back = (store: Store) => store.startUsePrevious(h.strategyOf("grok")).finished;
const image = (version: string) => versionProgram(path.join(h.imageBin, "grok"), "grok", version + " [unified]");
const active = (version: string, source = "store") => ({ source, version });
const state = () => (h.state().runtimes as { grok: Record<string, unknown> }).grok;

// A pre-channel server had the npm path, not a seenImage field.
const existing = async () => {
  h = await harness({ newest: { grok: stable } });
  const dir = path.join(h.store, "grok", stable);
  versionProgram(path.join(dir, "node_modules/@xai-official/grok/bin/grok-native"), "grok", stable + " [alpha]");
  fs.writeFileSync(path.join(h.store, "state.json"), JSON.stringify({ runtimes: { grok: { active: active(stable) } } }));
};
const recreate = async () => {
  await existing();
  image(unified);
  const store = await start();
  expect(await h.run("grok")).toBe(unified);
  expect(state()).toEqual({ active: active(unified, "image"), previous: active(stable), seenImage: unified });
  return store;
};

describe("Grok node copies and channels", () => {
  it.each(["", " [stable]", " [alpha]"])("reads stable even with a cached tag '%s'; update stays there", async (tag) => {
    h = await harness({ images: { grok: "1.0.106" + tag }, newest: { grok: stable } });
    const store = await start();
    expect(await check(store)).toEqual({ version: stable, channel: "stable", newerChannel: offer() });
    expect(await update(store, "2.0.99")).toEqual({ result: "installed", version: stable });
    expect(h.packageInstalls[0]).toMatchObject({ version: stable, channel: "stable", nodeDir: null });
    expect(h.downloads).toEqual([]);
  });

  it("uses unified for a missing program, and re-reads the active channel for a stale Update", async () => {
    h = await harness();
    const store = await start();
    await expect(check(store)).rejects.toThrow();
    expect(await store.startInstall(h.strategyOf("grok"))!.finished).toEqual({ result: "installed", version: unified });
    expect(await check(store)).toEqual({ channel: "unified", version: unified, newerChannel: null });
    h.feeds.unified = "2.0.26";
    expect(await update(store)).toEqual({ result: "installed", version: "2.0.26" });
    expect(h.packageInstalls.map((r) => r.channel)).toEqual(["unified", "unified"]);
  });

  it("does not mistake unreadable output for stable or require an optional offer", async () => {
    h = await harness({ images: { grok: "unreadable" }, newest: { grok: stable } });
    const store = h.reopen();
    store.open();
    await expect(check(store)).rejects.toThrow("Could not read the installed grok version.");
    versionProgram(path.join(h.imageBin, "grok"), "grok", stable);
    h.feeds.unified = null;
    expect(await check(store)).toEqual({ channel: "stable", version: stable, newerChannel: null });
  });

  it("retains npm copies through stable Update, rollback, Switch and restart", async () => {
    await existing();
    const store = await start();
    h.newest.grok = "1.0.118";
    expect(await update(store)).toMatchObject({ version: "1.0.118" });
    expect(await back(store)).toMatchObject({ version: stable });
    expect(await change(store)).toMatchObject({ version: unified });
    expect(await back(await start())).toMatchObject({ version: stable });
    expect(await h.run("grok")).toBe(stable);
    expect((await check(await start())).newerChannel).toEqual(offer());
  });

  it("can retry a failed Switch but rejects a script that gives a different version", async () => {
    let bad = true;
    h = await harness({ images: { grok: stable }, installs: () => bad ? { prints: "2.0.26 [unified]" } : {} });
    const store = await start();
    expect(await change(store)).toMatchObject({ result: "failed" });
    expect(state().skipped).toEqual({ version: unified, reason: "failedCheck" });
    expect(await h.run("grok")).toBe(stable);
    bad = false;
    expect(await change(store)).toMatchObject({ version: unified });
    expect(state().skipped).toBeUndefined();
  });

  it("uses a kept copy for Switch even when skipped, without downloading", async () => {
    const store = await recreate();
    await back(store);
    expect(await change(store)).toMatchObject({ version: unified });
    expect(h.packageInstalls).toHaveLength(0);
    expect(await h.run("grok")).toBe(unified);
  });

  it("A: stays on stable after a second rollback from a newer Switch, until a fresh unskipped image", async () => {
    const store = await recreate();
    await back(store);
    await change(store, "2.0.26");
    await back(store);
    await start();
    expect(await h.run("grok")).toBe(stable);
    image("2.0.26");
    await start();
    expect(await h.run("grok")).toBe(stable);
    image("2.0.27");
    await start();
    expect(await h.run("grok")).toBe("2.0.27");
  });

  it("B: stays on stable after rolling back a stable update, even after the skipped version changed", async () => {
    const store = await recreate();
    await back(store);
    h.newest.grok = "1.0.118";
    expect(await update(store)).toMatchObject({ version: "1.0.118" });
    expect(state().skipped).toEqual({ version: unified, reason: "wentBack" });
    await back(store);
    await start();
    expect(await h.run("grok")).toBe(stable);
    expect(state().skipped).toEqual({ version: "1.0.118", reason: "wentBack" });
  });

  it("C: an unreadable active image falls back once and is retried at the next start (AR-007)", async () => {
    await recreate();
    script(path.join(h.imageBin, "grok"), "exit 1");
    await start();
    expect(state().seenImage).toBeUndefined();
    expect(await h.run("grok")).toBe(stable);
    image(unified);
    await start();
    expect(await h.run("grok")).toBe(unified);
  });

  it("C: retains the last seen version if a store copy was active instead", async () => {
    const store = await recreate();
    await back(store);
    script(path.join(h.imageBin, "grok"), "exit 1");
    await start();
    expect(state().seenImage).toBe(unified);
    image("2.0.27");
    await start();
    expect(await h.run("grok")).toBe("2.0.27");
  });
});
