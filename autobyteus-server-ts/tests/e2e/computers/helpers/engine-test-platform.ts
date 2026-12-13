/** Test expectations independent of the package under test. Importable before suite setup (including vi.hoisted). */
export const ENGINE_TEST_PLATFORM = process.platform === "darwin" && process.arch === "arm64"
  ? { id: "darwin-arm64", mountType: "virtiofs", serialLog: "serialv.log", limaCache: "Library/Caches/lima" } as const
  : process.platform === "linux" && process.arch === "x64"
    ? { id: "linux-x64", mountType: "9p", serialLog: "serial.log", limaCache: ".cache/lima" } as const
    : null;
