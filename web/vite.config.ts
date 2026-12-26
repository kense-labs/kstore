import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";

const rawBase = process.env.KSTORE_BASE_PATH || "/";
const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

// Copy dist/index.html -> dist/404.html so GitHub Pages deep links resolve cleanly.
function githubPagesSpaFallback() {
  return {
    name: "kstore-gh-pages-404",
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      const indexFile = path.join(distDir, "index.html");
      const notFoundFile = path.join(distDir, "404.html");
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, notFoundFile);
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), githubPagesSpaFallback()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
