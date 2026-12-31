export const SIDE = 28;
export const PIXELS = SIDE * SIDE;

/** Grey images of 28 × 28 bytes, stored one after another. */
export interface Dataset {
    images: Uint8Array;
    labels: Uint8Array;
}

export const imageAt = (data: Dataset, index: number) =>
    data.images.subarray(index * PIXELS, (index + 1) * PIXELS);

/** Scales bytes to 0–1, optionally moving the image by (dx, dy) pixels. */
export function toInput(image: Uint8Array, target: Float64Array, dx = 0, dy = 0) {
    for (let y = 0; y < SIDE; y++) {
        for (let x = 0; x < SIDE; x++) {
            const [fromX, fromY] = [x - dx, y - dy];
            const isInside = fromX >= 0 && fromX < SIDE && fromY >= 0 && fromY < SIDE;
            target[y * SIDE + x] = isInside ? image[fromY * SIDE + fromX] / 255 : 0;
        }
    }
    return target;
}

/** Splits the unpacked format written by scripts/build-mnist.mjs. */
export function parseMnist(bytes: Uint8Array): Dataset {
    const count = bytes.length / (PIXELS + 1);
    if (!Number.isInteger(count) || count === 0) {
        throw new Error("The digit data is damaged.");
    }
    return { labels: bytes.slice(0, count), images: bytes.slice(count) };
}

export async function fetchMnist(name: "train" | "test"): Promise<Dataset> {
    const res = await fetch(`/mnist/${name}.bin`);
    if (!res.ok || !res.body) throw new Error("Could not download the digit data.");
    const unpacked = res.body.pipeThrough(new DecompressionStream("gzip"));
    return parseMnist(new Uint8Array(await new Response(unpacked).arrayBuffer()));
}
