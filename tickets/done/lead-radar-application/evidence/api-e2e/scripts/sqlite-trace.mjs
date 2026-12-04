// Debug preload: report every SQLite error that says "locked" or "busy", with the process, the file, the SQL and the stack.
import { DatabaseSync, StatementSync } from "node:sqlite";
import fs from "node:fs";
const who = `${process.pid}:${(process.argv[1] ?? "").split("/").slice(-1)[0]}`;
const report = (where, file, sql, error) => {
  if (!/locked|busy/i.test(String(error?.message))) return;
  fs.appendFileSync(process.env.SQLITE_TRACE_FILE ?? "/tmp/sqlite-trace.log", `${new Date().toISOString()} ${who} ${where} file=${file} sql=${String(sql).slice(0, 120)}\n${error.stack}\n\n`);
};
const files = new WeakMap();
const OriginalOpen = DatabaseSync.prototype.prepare;
for (const name of ["exec", "prepare"]) {
  const original = DatabaseSync.prototype[name];
  DatabaseSync.prototype[name] = function (sql, ...rest) {
    try {
      const result = original.call(this, sql, ...rest);
      if (name === "prepare") files.set(result, { file: files.get(this), sql });
      return result;
    } catch (error) { report(name, files.get(this), sql, error); throw error; }
  };
}
for (const name of ["run", "get", "all"]) {
  const original = StatementSync.prototype[name];
  StatementSync.prototype[name] = function (...args) {
    try { return original.apply(this, args); } catch (error) { report(name, files.get(this)?.file, files.get(this)?.sql, error); throw error; }
  };
}
