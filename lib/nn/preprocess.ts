import { PIXELS, SIDE } from "./dataset";

const BOX = 20;
const INK_THRESHOLD = 30;
/** MNIST centres digits on the middle of pixel 14, not on the edge at 14.0. */
const CENTRE = SIDE / 2 + 0.5;

/**
 * Prepares a drawing the way MNIST was made: crop to the ink, scale the longer
 * side to 20 pixels, then centre it by mass in a 28 × 28 image.
 *
 * Without this, a digit drawn small or in a corner looks nothing like the
 * training data, and accuracy collapses.
 *
 * @param ink one byte per pixel, 0 for blank
 * @returns null if the drawing is blank
 */
export function normaliseDrawing(
    ink: ArrayLike<number>,
    width: number,
    height: number
): Uint8Array | null {
    let [left, right, top, bottom] = [width, -1, height, -1];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (ink[y * width + x] < INK_THRESHOLD) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }
    if (right < 0) return null;

    const [cropWidth, cropHeight] = [right - left + 1, bottom - top + 1];
    const scale = BOX / Math.max(cropWidth, cropHeight);
    const outWidth = Math.max(1, Math.round(cropWidth * scale));
    const outHeight = Math.max(1, Math.round(cropHeight * scale));

    // Each small pixel is the average of the area it covers.
    const small = new Float64Array(outWidth * outHeight);
    let [mass, massX, massY] = [0, 0, 0];
    for (let y = 0; y < outHeight; y++) {
        const fromY = top + Math.floor((y * cropHeight) / outHeight);
        const toY = Math.max(fromY + 1, top + Math.floor(((y + 1) * cropHeight) / outHeight));
        for (let x = 0; x < outWidth; x++) {
            const fromX = left + Math.floor((x * cropWidth) / outWidth);
            const toX = Math.max(fromX + 1, left + Math.floor(((x + 1) * cropWidth) / outWidth));
            let sum = 0;
            for (let v = fromY; v < toY; v++) {
                for (let u = fromX; u < toX; u++) sum += ink[v * width + u];
            }
            const value = sum / ((toY - fromY) * (toX - fromX));
            small[y * outWidth + x] = value;
            mass += value;
            massX += value * (x + 0.5);
            massY += value * (y + 0.5);
        }
    }

    const offsetX = Math.round(CENTRE - massX / mass);
    const offsetY = Math.round(CENTRE - massY / mass);
    const image = new Uint8Array(PIXELS);
    for (let y = 0; y < outHeight; y++) {
        for (let x = 0; x < outWidth; x++) {
            const [toX, toY] = [x + offsetX, y + offsetY];
            if (toX < 0 || toX >= SIDE || toY < 0 || toY >= SIDE) continue;
            image[toY * SIDE + toX] = Math.round(small[y * outWidth + x]);
        }
    }
    return image;
}
