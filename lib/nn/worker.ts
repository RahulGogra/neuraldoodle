/** Trains off the main thread, so that drawing and charts stay smooth. */
import type { Dataset } from "./dataset";
import { seededRandom } from "./network";
import { evaluate, Trainer, type Metrics, type TrainingConfig } from "./trainer";

export type ToWorker =
    | { type: "start"; config: TrainingConfig; train: Dataset; test: Dataset | null; epochs: number }
    | { type: "pause" }
    | { type: "resume" };

export interface Progress {
    epochs: number;
    /** Average over the most recent batches. */
    train: Metrics;
    /** On images never used for training. Null when there are none. */
    test: Metrics | null;
    parameters: Float64Array[];
    status: "training" | "done" | "diverged";
}

const REPORT_INTERVAL_MS = 400;
const SLICE_MS = 40;
/** The last report can follow the one before it closely. A few images make a noisy average. */
const MIN_AVERAGED_IMAGES = 1000;

let run: () => void;
let timer: ReturnType<typeof setTimeout>;

self.onmessage = ({ data: message }: MessageEvent<ToWorker>) => {
    // Always cancel the next slice first, so that two loops never run at once.
    clearTimeout(timer);
    if (message.type === "start") start(message);
    if (message.type !== "pause") run();
};

function start({ config, train, test, epochs }: Extract<ToWorker, { type: "start" }>) {
    const trainer = new Trainer(train, config, seededRandom(1));
    let [loss, correct, seen] = [0, 0, 0];
    let previous = [0, 0, 0];
    let lastReport = performance.now();

    const report = (status: Progress["status"]) => {
        const current = [loss, correct, seen];
        if (seen < MIN_AVERAGED_IMAGES) {
            [loss, correct, seen] = current.map((value, i) => value + previous[i]);
        }
        previous = current;
        const progress: Progress = {
            epochs: trainer.epochs,
            train: { loss: loss / seen, accuracy: correct / seen },
            test: test && evaluate(trainer.network, test),
            parameters: trainer.network.parameters().map((p) => p.slice()),
            status,
        };
        self.postMessage(progress);
        [loss, correct, seen] = [0, 0, 0];
        lastReport = performance.now();
    };

    run = () => {
        const sliceEnd = performance.now() + SLICE_MS;
        while (performance.now() < sliceEnd) {
            const batch = trainer.step();
            loss += batch.loss * batch.size;
            correct += batch.accuracy * batch.size;
            seen += batch.size;
            if (!Number.isFinite(batch.loss)) return report("diverged");
            if (trainer.epochs >= epochs) return report("done");
        }
        if (performance.now() - lastReport > REPORT_INTERVAL_MS) report("training");
        timer = setTimeout(run); // Yield, so that pause messages can arrive.
    };
}
