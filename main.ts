// cat-innocent-coffee
// One square picture: a cat sitting calmly beside a knocked-over coffee
// mug, looking completely innocent. The picture ships in this repository
// as base64 text (cat.jpg.b64) so the entry is plain UTF-8; this program
// decodes it and writes the image the judge reads.
// Entered on make.fun — free entry, no dependencies, plain Node TypeScript.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024; // gate: at most 1 MiB
const SIDE = 1024; // gate: 1024 by 1024 pixels

// Read width/height from the JPEG start-of-frame segment, so a wrong-sized
// asset fails loudly here instead of silently at the gate.
function jpegSize(buf: Buffer): { width: number; height: number } {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error("asset is not a JPEG");
  }
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) throw new Error("corrupt JPEG segment");
    const marker = buf[off + 1];
    const length = buf.readUInt16BE(off + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8) {
      return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
    }
    off += 2 + length;
  }
  throw new Error("JPEG has no start-of-frame segment");
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const encoded = readFileSync(join(here, "cat.jpg.b64"), "utf8");
  const image = Buffer.from(encoded.replace(/\s+/g, ""), "base64");

  if (image.length === 0 || image.length > MAX_BYTES) {
    throw new Error(`image is ${image.length} bytes, limit is ${MAX_BYTES}`);
  }
  const { width, height } = jpegSize(image);
  if (width !== SIDE || height !== SIDE) {
    throw new Error(`image is ${width}x${height}, gate wants ${SIDE}x${SIDE}`);
  }

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outputDir, { recursive: true });
  const entryPath = join(outputDir, "entry.png");
  writeFileSync(entryPath, image);
  // The cat, for the record, did not knock over that mug.
  console.log(
    `wrote ${width}x${height} image, ${image.length} bytes, to ${entryPath}`,
  );
}

main();
