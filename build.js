import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
  define: { REMOTE: JSON.stringify(process.env.API_MODE === "postgres") },
});
await writeFile(
  "dist/index.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ValveFolio · Product master data</title><link rel="stylesheet" href="./app.css"><div id="root"></div><script src="./app.js"></script></html>',
);
