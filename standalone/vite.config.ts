// Builds the master admin into ONE self-contained HTML file (inline JS + CSS).
// Run: bunx vite build --config standalone/vite.config.ts
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const root = path.resolve(__dirname, "..");

export default defineConfig({
  root: __dirname,
  base: "./",
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: [
      { find: /^\.\/routes\/__root$/, replacement: path.resolve(__dirname, "root.tsx") },
      { find: /^\.\/routes\/assistant$/, replacement: path.resolve(__dirname, "assistant.tsx") },
      { find: "@", replacement: path.resolve(root, "src") },
    ],
  },
  build: {
    outDir: process.env["STANDALONE_OUT"] ?? "/tmp/standalone-dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 5000,
  },
});
