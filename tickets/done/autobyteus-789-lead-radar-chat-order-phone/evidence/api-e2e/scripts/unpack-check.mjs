import fs from "node:fs";
const { unpackPackageArchive } = await import(process.argv[2]);
const bytes = fs.readFileSync(process.argv[3]);
const target = process.argv[4];
try { await unpackPackageArchive(bytes, target); console.log("unpacked"); } catch (e) { console.log("ERR", e.message); }
console.log("top:", fs.readdirSync(target)); console.log("applications:", fs.existsSync(target + "/applications") ? fs.readdirSync(target + "/applications") : "missing");
