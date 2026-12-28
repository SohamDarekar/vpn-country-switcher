import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

// Built into ../app/static and served by FastAPI under /static (index at /).
export default defineConfig(({ command }) => ({
  plugins: [preact()],
  base: command === "build" ? "/static/" : "/",
  build: {
    outDir: "../app/static",
    emptyOutDir: true,
    assetsDir: "assets",
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    target: ["es2022", "safari16"],
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: { "/api": "http://127.0.0.1:8765", "/healthz": "http://127.0.0.1:8765" },
  },
}));
