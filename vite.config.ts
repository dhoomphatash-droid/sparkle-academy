import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/** GitHub Pages cannot send security headers, so the built page carries its own policy. */
const contentSecurityPolicy: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content: "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: "head-prepend",
    },
  ],
};

export default defineConfig({
  // Relative paths, because GitHub Pages serves the site from a subfolder.
  base: "./",
  server: { port: 5173, strictPort: true },
  plugins: [
    contentSecurityPolicy,
    VitePWA({
      // "prompt" without a prompt: a new version waits until the game is closed.
      registerType: "prompt",
      injectRegister: "script-defer",
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,svg,png}"] },
      manifest: {
        name: "Sparkle Academy",
        short_name: "Sparkle",
        description: "Learn maths by growing magic gardens with fairies and unicorns.",
        lang: "en",
        display: "standalone",
        theme_color: "#7cc8e8",
        background_color: "#7cc8e8",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
});
