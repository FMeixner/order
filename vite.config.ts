import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

// SINGLE=1 baut eine einzelne HTML-Datei (Vorschau, Weitergabe per Datei).
// Sonst: normale Ausgabe mit Service Worker, z. B. für GitHub Pages.
const single = process.env.SINGLE === "1";
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

/** Service Worker: Liste aller Dateien und eine Kennung daraus eintragen, damit die App ab dem ersten Besuch offline vollständig ist */
const swList = () => ({
  name: "order-sw-list",
  apply: "build" as const,
  closeBundle() {
    const dir = "dist", sw = `${dir}/sw.js`;
    // Nur woff2: Alle Browser, die Service Worker können, laden dieses Format
    const files = readdirSync(`${dir}/assets`).filter((f) => !f.endsWith(".woff")).sort().map((f) => `./assets/${f}`);
    const id = createHash("sha256").update(files.join()).digest("hex").slice(0, 10);
    writeFileSync(sw, readFileSync(sw, "utf8").replace("__FILES__", JSON.stringify(files)).replace("__ID__", id));
  },
});

export default defineConfig({
  base: "./",
  plugins: [react(), ...(single ? [viteSingleFile()] : [swList()])],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __REPO_URL__: JSON.stringify(process.env.REPO_URL ?? pkg.repository?.url ?? ""),
    __SINGLE__: JSON.stringify(single),
  },
  build: { outDir: single ? "dist-single" : "dist", emptyOutDir: true },
  test: { environment: "node", testTimeout: 20_000, exclude: ["e2e/**", "node_modules/**"] },
});
