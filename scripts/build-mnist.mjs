/**
 * Packs part of MNIST into two small files for the browser: node scripts/build-mnist.mjs
 *
 * Each file is gzip of: one label byte per image, then 28 × 28 pixel bytes per
 * image. They are named .bin so that servers do not unpack them on the way.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const PIXELS = 28 * 28;

function pack(prefix, count, output) {
    const images = readFileSync(`test/${prefix}-images-idx3-ubyte`);
    const labels = readFileSync(`test/${prefix}-labels-idx1-ubyte`);
    if (images.readUInt32BE(0) !== 2051 || labels.readUInt32BE(0) !== 2049) {
        throw new Error(`${prefix} is not an MNIST file.`);
    }
    // Skip the headers: 16 bytes for images, 8 for labels.
    const packed = gzipSync(
        Buffer.concat([
            labels.subarray(8, 8 + count),
            images.subarray(16, 16 + count * PIXELS),
        ]),
        { level: 9 }
    );
    writeFileSync(output, packed);
    console.log(`${output}: ${count} images, ${(packed.length / 1e6).toFixed(2)} MB`);
}

mkdirSync("public/mnist", { recursive: true });
pack("train", 10_000, "public/mnist/train.bin");
pack("t10k", 2_000, "public/mnist/test.bin");
