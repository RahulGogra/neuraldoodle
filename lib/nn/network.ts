/**
 * A fully connected neural network written from scratch, with no ML library.
 *
 * Hidden layers use a chosen activation. The output layer is a softmax trained
 * with cross-entropy loss.
 */

export type Activation = "relu" | "tanh" | "sigmoid";
export type Initialisation = "random" | "identical";
export type Random = () => number;

/** Derivatives take the activation's output, which is already at hand. */
const ACTIVATIONS: Record<
    Activation,
    { apply: (z: number) => number; derivative: (a: number) => number }
> = {
    relu: { apply: (z) => (z > 0 ? z : 0), derivative: (a) => (a > 0 ? 1 : 0) },
    tanh: { apply: Math.tanh, derivative: (a) => 1 - a * a },
    sigmoid: { apply: (z) => 1 / (1 + Math.exp(-z)), derivative: (a) => a * (1 - a) },
};

export interface Layer {
    inputs: number;
    outputs: number;
    /** weights[i * outputs + j] connects input i to neuron j. */
    weights: Float64Array;
    biases: Float64Array;
}

export type Gradients = Pick<Layer, "weights" | "biases">[];

export class Network {
    readonly layers: Layer[];
    /** activations[0] is the input and the last one holds the probabilities. */
    readonly activations: Float64Array[];
    private readonly deltas: Float64Array[];

    constructor(
        readonly sizes: number[],
        readonly activation: Activation
    ) {
        this.layers = sizes.slice(1).map((outputs, l) => ({
            inputs: sizes[l],
            outputs,
            weights: new Float64Array(sizes[l] * outputs),
            biases: new Float64Array(outputs),
        }));
        this.activations = sizes.map((size) => new Float64Array(size));
        this.deltas = sizes.slice(1).map((size) => new Float64Array(size));
    }

    initialise(kind: Initialisation, random: Random) {
        for (const layer of this.layers) {
            // He initialisation for ReLU, Xavier otherwise. Both keep the signal
            // about the same size from layer to layer.
            const scale = Math.sqrt((this.activation === "relu" ? 2 : 1) / layer.inputs);
            for (let k = 0; k < layer.weights.length; k++) {
                layer.weights[k] = kind === "random" ? gaussian(random) * scale : 0.01;
            }
            layer.biases.fill(0);
        }
    }

    /** Returns class probabilities. The array is reused by the next call. */
    forward(input: ArrayLike<number>): Float64Array {
        this.activations[0].set(input);
        this.layers.forEach((layer, l) => {
            const a = this.activations[l];
            const z = this.activations[l + 1];
            z.set(layer.biases);
            for (let i = 0; i < layer.inputs; i++) {
                if (a[i] === 0) continue; // Most pixels are blank.
                const row = i * layer.outputs;
                for (let j = 0; j < layer.outputs; j++) z[j] += a[i] * layer.weights[row + j];
            }
            if (l === this.layers.length - 1) {
                softmax(z);
            } else {
                const { apply } = ACTIVATIONS[this.activation];
                for (let j = 0; j < z.length; j++) z[j] = apply(z[j]);
            }
        });
        return this.activations[this.activations.length - 1];
    }

    /**
     * Backpropagation. Adds the loss gradient for the last forward() input to
     * `gradients`, and returns the loss.
     */
    backward(label: number, gradients: Gradients): number {
        const last = this.layers.length - 1;
        const probabilities = this.activations[last + 1];

        // For softmax with cross-entropy, dLoss/dz simplifies to p - y.
        this.deltas[last].set(probabilities);
        this.deltas[last][label] -= 1;

        for (let l = last; l >= 0; l--) {
            const { inputs, outputs, weights } = this.layers[l];
            const delta = this.deltas[l];
            const a = this.activations[l];
            const gradient = gradients[l];

            // dLoss/dw = input × delta, and dLoss/db = delta.
            for (let i = 0; i < inputs; i++) {
                if (a[i] === 0) continue;
                const row = i * outputs;
                for (let j = 0; j < outputs; j++) gradient.weights[row + j] += a[i] * delta[j];
            }
            for (let j = 0; j < outputs; j++) gradient.biases[j] += delta[j];

            // Chain rule: pass the error back through the weights to layer l - 1.
            if (l === 0) break;
            const { derivative } = ACTIVATIONS[this.activation];
            for (let i = 0; i < inputs; i++) {
                const row = i * outputs;
                let error = 0;
                for (let j = 0; j < outputs; j++) error += weights[row + j] * delta[j];
                this.deltas[l - 1][i] = error * derivative(a[i]);
            }
        }
        return crossEntropy(probabilities, label);
    }

    zeroGradients(): Gradients {
        return this.layers.map((layer) => ({
            weights: new Float64Array(layer.weights.length),
            biases: new Float64Array(layer.biases.length),
        }));
    }

    /** All weights and biases, layer by layer. These are live, not copies. */
    parameters(): Float64Array[] {
        return this.layers.flatMap((layer) => [layer.weights, layer.biases]);
    }
}

export function crossEntropy(probabilities: Float64Array, label: number): number {
    // Math.max would hide NaN from callers looking for divergence.
    const p = probabilities[label];
    return -Math.log(p < 1e-12 ? 1e-12 : p);
}

export function argMax(values: ArrayLike<number>): number {
    let best = 0;
    for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
    return best;
}

function softmax(z: Float64Array) {
    let max = -Infinity;
    for (const value of z) if (value > max) max = value;
    let sum = 0;
    // Subtracting the maximum avoids overflow and does not change the result.
    for (let j = 0; j < z.length; j++) sum += z[j] = Math.exp(z[j] - max);
    for (let j = 0; j < z.length; j++) z[j] /= sum;
}

/** Box–Muller transform: turns uniform random numbers into normal ones. */
function gaussian(random: Random): number {
    return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/** Mulberry32: a small seeded generator, so that every run can be repeated. */
export function seededRandom(seed: number): Random {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
