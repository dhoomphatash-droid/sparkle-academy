import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative paths so the built files also work inside the desktop app.
  base: "./",
  server: { port: 5173, strictPort: true },
  test: { include: ["tests/**/*.test.ts"] },
});
