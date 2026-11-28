/**
 * SIMTELE-RISK — Script de compilación para Cloudflare Workers (Deno + esbuild).
 * 1. Compila el frontend ts/app.ts -> dist/app.js y public/dist/app.js
 * 2. Copia index.html -> public/index.html
 * 3. Compila src/worker.ts -> dist/server.js usando @deno/esbuild-plugin
 */

import * as esbuild from "esbuild";
import { denoPlugin } from "@deno/esbuild-plugin";
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("dist", { recursive: true });
mkdirSync("public/dist", { recursive: true });

await esbuild.build({
  entryPoints: ["ts/app.ts"],
  outfile: "dist/app.js",
  format: "esm",
  platform: "browser",
  bundle: true,
  minify: true,
  treeShaking: true,
  plugins: [denoPlugin()],
});

copyFileSync("index.html", "public/index.html");
copyFileSync("dist/app.js", "public/dist/app.js");

await esbuild.build({
  entryPoints: ["src/worker.ts"],
  outfile: "dist/server.js",
  format: "esm",
  platform: "neutral",
  mainFields: ["browser", "module", "main"],
  bundle: true,
  minify: true,
  treeShaking: true,
  plugins: [denoPlugin()],
});

await esbuild.stop();
console.log("[cf-build] Frontend (public/) y Worker (dist/server.js) compilados.");
