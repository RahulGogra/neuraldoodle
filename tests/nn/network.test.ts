import { describe, expect, it } from "vitest";
import { crossEntropy, Network, seededRandom, type Activation } from "@/lib/nn/network";
import { createOptimizer } from "@/lib/nn/optimizer";

const activations: Activation[] = ["relu", "tanh", "sigmoid"];

describe("backpropagation", () => {
    // The definitive check: nudge every parameter and measure how the loss moves.
    it.each(activations)("matches numerical gradients with %s", (activation) => {
        const random = seededRandom(1);
        const network = new Network([6, 5, 4, 3], activation);
        network.initialise("random", random);
        const input = Array.from({ length: 6 }, () => random() * 2 - 1);
        const label = 2;

        const gradients = network.zeroGradients();
        network.forward(input);
        network.backward(label, gradients);
        const analytic = gradients.flatMap((layer) => [layer.weights, layer.biases]);

        const h = 1e-5;
        const lossAt = (p: Float64Array, k: number, value: number) => {
            const original = p[k];
            p[k] = value;
            const loss = crossEntropy(network.forward(input), label);
            p[k] = original;
            return loss;
        };
        network.parameters().forEach((p, n) => {
            for (let k = 0; k < p.length; k++) {
                const numeric = (lossAt(p, k, p[k] + h) - lossAt(p, k, p[k] - h)) / (2 * h);
                expect(Math.abs(analytic[n][k] - numeric)).toBeLessThan(1e-7);
            }
        });
        // Guard against passing only because everything is zero.
        expect(Math.max(...analytic.flatMap((g) => [...g].map(Math.abs)))).toBeGreaterThan(0.01);
    });

    it("adds up gradients across a batch", () => {
        const network = new Network([2, 3, 2], "tanh");
        network.initialise("random", seededRandom(2));
        const once = network.zeroGradients();
        const twice = network.zeroGradients();
        network.forward([1, -1]);
        network.backward(0, once);
        network.backward(0, twice);
        network.backward(0, twice);
        expect(twice[0].weights[0]).toBeCloseTo(2 * once[0].weights[0], 12);
    });
});

describe("network", () => {
    it("outputs probabilities, even for extreme inputs", () => {
        const network = new Network([2, 4, 3], "relu");
        network.initialise("random", seededRandom(3));
        const output = [...network.forward([1e6, -1e6])];
        expect(output.every(Number.isFinite)).toBe(true);
        expect(output.reduce((a, b) => a + b)).toBeCloseTo(1);
    });

    it.each(["sgd", "adam"] as const)("learns XOR with %s", (optimizer) => {
        // XOR cannot be solved without a working hidden layer.
        const cases = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
        const network = new Network([2, 8, 2], "tanh");
        network.initialise("random", seededRandom(4));
        const update = createOptimizer(optimizer, optimizer === "sgd" ? 0.5 : 0.05);
        for (let step = 0; step < 1000; step++) {
            const gradients = network.zeroGradients();
            for (const [a, b, label] of cases) {
                network.forward([a, b]);
                network.backward(label, gradients);
            }
            update(network.parameters(), gradients.flatMap((g) => [g.weights, g.biases]));
        }
        for (const [a, b, label] of cases) {
            expect(network.forward([a, b])[label]).toBeGreaterThan(0.95);
        }
    });
});
