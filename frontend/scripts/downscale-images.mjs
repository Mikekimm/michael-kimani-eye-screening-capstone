// Runs the candidate client-side downscale (scripts/downscale-candidate.ts, REJECTED: not in the app) in
// local Chromium on a set of images and writes what the browser would have uploaded, so
// scripts/downscale_check.py can compare the server decisions. Results: docs/performance/downscale/.
// Usage (from frontend/): node scripts/downscale-images.mjs <out-dir> <image-or-folder>...
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const [outDir, ...inputs] = process.argv.slice(2);
if (!outDir || inputs.length === 0) {
  console.error("usage: node scripts/downscale-images.mjs <out-dir> <image-or-folder>...");
  process.exit(2);
}

const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };
async function collect(p) {
  if ((await stat(p)).isDirectory()) {
    const names = (await readdir(p, { recursive: true })).sort();
    return names.map((n) => path.join(p, n)).filter((f) => TYPES[path.extname(f).toLowerCase()]);
  }
  return [p];
}
const files = (await Promise.all(inputs.map(collect))).flat();

const bundle = await build({
  entryPoints: [path.join(here, "downscale-candidate.ts")],
  bundle: true, write: false, format: "iife", globalName: "Downscale",
});

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><html><body></body></html>");
await page.addScriptTag({ content: bundle.outputFiles[0].text });
await mkdir(outDir, { recursive: true });

const rows = [];
for (const file of files) {
  const data = await readFile(file);
  const type = TYPES[path.extname(file).toLowerCase()];
  const result = await page.evaluate(async ({ b64, name, type }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const input = new File([bytes], name, { type });
    const output = await window.Downscale.prepareForUpload(input);
    const out = new Uint8Array(await output.arrayBuffer());
    let binary = "";
    for (let i = 0; i < out.length; i += 0x8000) binary += String.fromCharCode(...out.subarray(i, i + 0x8000));
    return { b64: btoa(binary), changed: output !== input, name: output.name, type: output.type };
  }, { b64: data.toString("base64"), name: path.basename(file), type });
  const target = path.join(outDir, path.relative(process.cwd(), file).replace(/[\\/:]/g, "_") + (result.changed ? ".client.jpg" : path.extname(file)));
  await writeFile(target, Buffer.from(result.b64, "base64"));
  rows.push({ source: path.resolve(file), output: path.resolve(target), changed: result.changed, type: result.type,
    bytes_before: data.length, bytes_after: Buffer.from(result.b64, "base64").length });
}
await browser.close();
await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(rows, null, 2));
console.log(`${rows.length} images, ${rows.filter((r) => r.changed).length} downscaled; manifest: ${path.join(outDir, "manifest.json")}`);
