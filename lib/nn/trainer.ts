import { imageAt, PIXELS, toInput, type Dataset } from "./dataset";
import {
    argMax,
    crossEntropy,
    Network,
    type Activation,
    type Initialisation,
    type Random,
} from "./network";
import { createOptimizer, type Optimizer, type OptimizerName } from "./optimizer";

export interface TrainingConfig {
    hidden: number[];
    activation: Activation;
    initialisation: Initialisation;
    optimizer: OptimizerName;
    learningRate: number;
    batchSize: number;
    classes: number;
    /** Moves images randomly by up to this many pixels, to stretch small datasets. */
    maxShift: number;
}

export interface Metrics {
    loss: number;
    accuracy: number;
}

export const createNetwork = (config: TrainingConfig) =>
    new Network([PIXELS, ...config.hidden, config.classes], config.activation);

/** Mini-batch gradient descent. */
export class Trainer {
    readonly network: Network;
    imagesSeen = 0;
    private readonly optimizer: Optimizer;
    private readonly order: Uint32Array;
    private readonly input = new Float64Array(PIXELS);
    private position = 0;

    constructor(
        private readonly data: Dataset,
        private readonly config: TrainingConfig,
        private readonly random: Random
    ) {
        this.network = createNetwork(config);
        this.network.initialise(config.initialisation, random);
        this.optimizer = createOptimizer(config.optimizer, config.learningRate);
        this.order = Uint32Array.from(data.labels, (_, i) => i);
        this.shuffle();
    }

    get epochs() {
        return this.imagesSeen / this.order.length;
    }

    /** Learns from one batch. Its metrics are measured before the update. */
    step(): Metrics & { size: number } {
        const size = Math.min(this.config.batchSize, this.order.length - this.position);
        const gradients = this.network.zeroGradients();
        let loss = 0;
        let correct = 0;
        for (let n = 0; n < size; n++) {
            const index = this.order[this.position++];
            const label = this.data.labels[index];
            toInput(imageAt(this.data, index), this.input, this.shift(), this.shift());
            if (argMax(this.network.forward(this.input)) === label) correct++;
            loss += this.network.backward(label, gradients);
        }
        const flat = gradients.flatMap((layer) => [layer.weights, layer.biases]);
        for (const g of flat) for (let k = 0; k < g.length; k++) g[k] /= size;
        this.optimizer(this.network.parameters(), flat);

        this.imagesSeen += size;
        if (this.position === this.order.length) {
            this.position = 0;
            this.shuffle();
        }
        return { loss: loss / size, accuracy: correct / size, size };
    }

    private shift() {
        const { maxShift } = this.config;
        return maxShift && Math.floor(this.random() * (2 * maxShift + 1)) - maxShift;
    }

    /** Fisher–Yates. */
    private shuffle() {
        for (let i = this.order.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
        }
    }
}

export function evaluate(network: Network, data: Dataset): Metrics {
    const input = new Float64Array(PIXELS);
    let loss = 0;
    let correct = 0;
    data.labels.forEach((label, i) => {
        const probabilities = network.forward(toInput(imageAt(data, i), input));
        loss += crossEntropy(probabilities, label);
        if (argMax(probabilities) === label) correct++;
    });
    return { loss: loss / data.labels.length, accuracy: correct / data.labels.length };
}
