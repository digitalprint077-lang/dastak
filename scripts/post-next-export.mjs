import fs from "node:fs";
import path from "node:path";
import { readMergedPublishedBundle } from "./lib/publish-files.mjs";

const root = process.cwd();
const outDir = path.join(root, "out");
const distDir = path.join(root, "dist");

if (!fs.existsSync(outDir)) {
  console.error("post-next-export: missing out/ — run next build with NEXT_OUTPUT_EXPORT=1 first");
  process.exit(1);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(outDir, distDir, { recursive: true });

const bundle = readMergedPublishedBundle();
fs.writeFileSync(path.join(distDir, "published-certificates.json"), `${JSON.stringify(bundle, null, 2)}\n`);

console.log(`post-next-export: synced out/ → dist/ (${Object.keys(bundle.certificates || {}).length} certs in bootstrap json)`);
