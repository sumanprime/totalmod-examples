// Turns the frames from `RECORD_DEMO=1 playwright test` (e2e/demos.spec.ts) into the README GIF,
// 2 seconds per frame.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import gifenc from "gifenc";
import { PNG } from "pngjs";

// gifenc is CommonJS: its functions hang off the default export.
const { applyPalette, GIFEncoder, quantize } = gifenc;

const frames = join(import.meta.dirname, "..", ".demo-run", "frames");
const out = join(import.meta.dirname, "..", "media", "demo-runs.gif");
const files = readdirSync(frames)
  .filter((f) => f.endsWith(".png"))
  .sort();
if (files.length === 0) throw new Error("No frames: run `pnpm demo:gif`.");

const gif = GIFEncoder();
for (const file of files) {
  const png = PNG.sync.read(readFileSync(join(frames, file)));
  const palette = quantize(png.data, 256);
  gif.writeFrame(applyPalette(png.data, palette), png.width, png.height, { palette, delay: 2000 });
}
gif.finish();
writeFileSync(out, gif.bytes());
console.log(`Wrote ${out} (${files.length} frames, ${(gif.bytes().length / 1024).toFixed(0)} KB)`);
