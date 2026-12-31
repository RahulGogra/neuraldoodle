import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { imageAt, parseMnist, PIXELS, SIDE, toInput } from "@/lib/nn/dataset";
import { seededRandom } from "@/lib/nn/network";
import { normaliseDrawing } from "@/lib/nn/preprocess";
import { evaluate, Trainer, type TrainingConfig } from "@/lib/nn/trainer";

// The same files the browser downloads.
const load = (name: string) => parseMnist(gunzipSync(readFileSync(`public/mnist/${name}.bin`)));
const train = load("train");
const test = load("test");

const config: TrainingConfig = {
    hidden: [32],
    activation: "relu",
    initialisation: "random",
    optimizer: "adam",
    learningRate: 0.003,
    batchSize: 32,
    classes: 10,
    maxShift: 0,
};

function fit(changes: Partial<TrainingConfig>, epochs: number) {
    const trainer = new Trainer(train, { ...config, ...changes }, seededRandom(1));
    while (trainer.epochs < epochs) trainer.step();
    return trainer.network;
}

describe("training on MNIST", () => {
    it("learns as well as a NumPy version of the same network", { timeout: 60_000 }, () => {
        // An independent NumPy implementation scored 89.6% with these settings.
        expect(evaluate(fit({}, 3), test).accuracy).toBeGreaterThan(0.88);
    });

    it("generalises better when images are shifted", { timeout: 120_000 }, () => {
        const plain = evaluate(fit({ hidden: [64] }, 8), test).accuracy;
        const shifted = evaluate(fit({ hidden: [64], maxShift: 1 }, 8), test).accuracy;
        expect(shifted).toBeGreaterThan(plain);
        expect(shifted).toBeGreaterThan(0.93);
    });

    it("gives the same result for the same seed", { timeout: 60_000 }, () => {
        const [a, b] = [fit({}, 0.1), fit({}, 0.1)];
        expect(a.layers[0].weights).toEqual(b.layers[0].weights);
    });

    it("never tells neurons apart if they start identical", { timeout: 60_000 }, () => {
        const { weights, outputs, inputs } = fit({ initialisation: "identical" }, 0.3).layers[0];
        for (let i = 0; i < inputs; i++) {
            const row = weights.subarray(i * outputs, (i + 1) * outputs);
            expect(Math.max(...row) - Math.min(...row)).toBeLessThan(1e-9);
        }
    });
});

describe("normaliseDrawing", () => {
    const draw = (size: number, left: number, top: number, width: number, height: number) => {
        const ink = new Uint8Array(size * size);
        for (let y = top; y < top + height; y++) ink.fill(255, y * size + left, y * size + left + width);
        return normaliseDrawing(ink, size, size);
    };

    it("returns null for a blank drawing", () => {
        expect(normaliseDrawing(new Uint8Array(100), 10, 10)).toBeNull();
    });

    it("ignores where and how large something was drawn", () => {
        const large = draw(280, 40, 20, 100, 200);
        expect(draw(280, 5, 3, 50, 100)).toEqual(large);
        expect(draw(280, 220, 170, 50, 100)).toEqual(large);
    });

    it("fits the ink in a centred 20-pixel box", () => {
        const image = draw(280, 100, 0, 28, 280)!;
        const rows = [...Array(SIDE).keys()].filter((y) =>
            image.subarray(y * SIDE, (y + 1) * SIDE).some(Boolean)
        );
        // 20 rows around 14.5, where MNIST puts the centre.
        expect([rows.length, rows[0], rows.at(-1)]).toEqual([20, 5, 24]);
    });

    it("leaves MNIST digits almost unchanged", { timeout: 60_000 }, () => {
        // Proves drawings and training data go through equivalent preparation.
        const network = fit({}, 2);
        const images = new Uint8Array(test.images.length);
        test.labels.forEach((_, i) =>
            images.set(normaliseDrawing(imageAt(test, i), SIDE, SIDE)!, i * PIXELS)
        );
        const before = evaluate(network, test).accuracy;
        const after = evaluate(network, { images, labels: test.labels }).accuracy;
        expect(Math.abs(before - after)).toBeLessThan(0.02);
    });
});

describe("toInput", () => {
    it("shifts the image and fills the gap with blank pixels", () => {
        const image = new Uint8Array(PIXELS);
        image[0] = 255;
        const input = toInput(image, new Float64Array(PIXELS), 2, 1);
        expect(input[SIDE + 2]).toBe(1);
        expect(input.reduce((a, b) => a + b)).toBe(1);
    });
});
