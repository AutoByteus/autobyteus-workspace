/**
 * IR-004 implementation check (autobyteus-60), temporary: the real desktop-control package (contract version 6) on the
 * built server of the merged code, in a clean environment with no desktop session. Install, the card's status line and
 * its Chinese as the node gives them, Off, Remove. XDG_DATA_HOME is the test's own folder; no session is ever opened.
 */
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";

const ID = "desktop-control";
const PACKAGE = process.env.IR004_DC_PACKAGE!;
const EXTENSION_JSON = process.env.IR004_DC_DESCRIPTION!;

describe.skipIf(fs.existsSync("/.dockerenv"))("IR-004: the real Desktop Control package on a built node", () => {
  const publisher = new Publisher();
  const keys = generateKeyPairSync("ed25519");
  let studio: Studio;
  let folder = "";

  const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const result = await studio.graphql(query, variables);
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!;
  };
  const item = async (): Promise<Json> => (await gql("{ extensions(refreshCatalog: false) { extensions { id state enabled ready message messageTranslations } } }"))
    .extensions.extensions.find((entry: Json) => entry.id === ID);
  const until = async (test: (entry: Json) => boolean, label: string): Promise<Json> => {
    const end = Date.now() + 90_000;
    for (;;) {
      const entry = await item();
      if (test(entry)) return entry;
      if (Date.now() > end) throw new Error(`timed out: ${label}: ${JSON.stringify(entry)}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  };

  beforeAll(async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ir004-dc-")));
    await publisher.start();
    const bytes = fs.readFileSync(PACKAGE);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const description = JSON.parse(fs.readFileSync(EXTENSION_JSON, "utf8")) as Json;
    publisher.files.set("/dc.tar.gz", bytes);
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}/dc.tar.gz`, sha256 }] }));
    publisher.files.set("/extensions-catalog.json", catalog);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
    studio = await Studio.start({
      label: "ir004-dc",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
        XDG_DATA_HOME: path.join(folder, "data-home"),
      },
    });
    console.log(`package sha256 ${sha256}, contractVersion ${description.contractVersion}, provides ${description.provides}`);
  }, 300_000);

  afterAll(async () => {
    await disposeHarness();
    await publisher.stop();
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  it("installs, says in both languages that this desktop is not supported, turns Off and is removed", async () => {
    await gql("{ extensions(refreshCatalog: true) { catalog } }");
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: ID });
    const on = await until((entry) => entry.state === "installed" && entry.enabled === true && entry.message !== "", "installed and on");
    console.log(`on: ${JSON.stringify(on)}`);
    expect(on).toMatchObject({ ready: false, message: "Not available on this desktop.", messageTranslations: { "zh-CN": "此桌面不支持。" } });

    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: ID });
    const off = await until((entry) => entry.enabled === false, "off");
    console.log(`off: ${JSON.stringify(off)}`);
    expect(off).toMatchObject({ state: "installed", ready: false, message: "" });

    await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: ID });
    expect((await item()).state).not.toBe("installed");
    expect(fs.existsSync(path.join(folder, "data-home", "applications"))).toBe(false);
  }, 300_000);
});
