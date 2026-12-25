import { readFileSync } from "node:fs";
const manifest = JSON.parse(readFileSync(process.argv[2], "utf8"));
for (const name of ["beta5", "ticket"]) {
  const m = await import(`./${name}/extensions/domain/extension-description.ts`);
  const d = m.readExtensionDescription(manifest);
  console.log(name.padEnd(6), "contractVersion", d.contractVersion, "| supported:", m.isSupportedContractVersion(d.contractVersion), "| provides:", d.provides);
}
