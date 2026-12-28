import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// Fail before global setup and before the worker strips *_API_KEY. The real-version suite supplies
// its own local model, invented key and disposable installs; it must never inherit xAI login settings.
if (process.env.RUN_GROK_VERSIONS_E2E === "1" && Object.keys(process.env).some(name => /^(XAI|GROK)_/i.test(name))) {
  throw new Error("RUN_GROK_VERSIONS_E2E requires env -i without GROK_* or XAI_* variables.");
}

export default defineConfig({
  plugins: [tsconfigPaths({ projects: ["./tsconfig.json"] })],
  server: {
    deps: {
      // repository_prisma ships ESM that imports named Prisma exports from the
      // CommonJS @prisma/client package. Native Node handles that package, but
      // Vitest's external module path does not, so transform this dependency.
      inline: ["repository_prisma"],
    },
  },
  test: {
    pool: "forks",
    fileParallelism: false,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The environment isolation must run first: it removes inherited
    // live-app variables before anything under test is imported.
    setupFiles: [
      "./tests/setup/test-environment-isolation.ts",
      "./tests/setup/prisma-env.ts",
      // After the isolation: the launch owner credential of in-process servers (node access model NA-5).
      "./tests/setup/test-launch-credential.ts",
      "./tests/setup/user-install-node.mjs",
      // After the launch credential: the guard passes local requests on to the `fetch` that attaches it.
      "./tests/setup/outside-requests.ts",
      // What every host gives before it listens: the process's file shares, here without any.
      "./tests/setup/no-file-shares.ts",
      // And the memory home rule, here over applications without a folder: every run's home is the platform's.
      "./tests/setup/platform-memory-homes.ts",
    ],
    globalSetup: "./tests/setup/prisma-global-setup.ts",
  },
});
