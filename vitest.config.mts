import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: { "server-only": new URL("./test/server-only-stub.ts", import.meta.url).pathname },
  },
  test: {
    // Node by default (fast); component tests opt into a browser-like DOM
    // with a `// @vitest-environment jsdom` comment at the top of the file.
    environment: "node",
    setupFiles: ["./test/setup.ts"],
    // Pin the timezone so date tests behave the same on every machine and in CI.
    env: { TZ: "America/Los_Angeles" },
  },
});
