import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import * as knnClassifier from "@tensorflow-models/knn-classifier";
import {
    FEATURE_SIZE,
    MODEL_FORMAT,
    MODEL_VERSION,
    type ModelFile,
} from "@/shared/modelFormat";
import { K } from "./evaluate";

export interface Prediction {
    label: string;
    confidence: number;
}

export type ImageSource = HTMLVideoElement | HTMLImageElement;

let mobilenetPromise: Promise<mobilenet.MobileNet> | null = null;

/** Downloads MobileNet once per page load and shares it. */
function loadMobileNet() {
    mobilenetPromise ??= mobilenet.load().catch((error) => {
        mobilenetPromise = null; // Let the next call retry.
        throw error;
    });
    return mobilenetPromise;
}

/** Runs an image through MobileNet, without its final classification layer. */
async function embed(source: ImageSource): Promise<tf.Tensor> {
    const net = await loadMobileNet();
    return tf.tidy(() => net.infer(tf.browser.fromPixels(source), true));
}

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not read that image."));
        image.src = src;
    });
}

/** Transfer learning: MobileNet embeddings plus a k-nearest-neighbours vote. */
export async function trainModel(
    classes: { name: string; images: string[] }[],
    onProgress: (done: number, total: number) => void
): Promise<ModelFile> {
    const total = classes.reduce((sum, cls) => sum + cls.images.length, 0);
    let done = 0;
    const result: ModelFile = {
        format: MODEL_FORMAT,
        version: MODEL_VERSION,
        featureSize: FEATURE_SIZE,
        classes: [],
    };
    for (const cls of classes) {
        const data: number[] = [];
        for (const src of cls.images) {
            const embedding = await embed(await loadImage(src));
            // Six significant digits halve the file without changing neighbours.
            for (const value of await embedding.data()) {
                data.push(Number(value.toPrecision(6)));
            }
            embedding.dispose();
            onProgress(++done, total);
        }
        result.classes.push({ label: cls.name, samples: cls.images.length, data });
    }
    return result;
}

export interface Classifier {
    predict(source: ImageSource): Promise<Prediction[]>;
    dispose(): void;
}

export function createClassifier(model: ModelFile): Classifier {
    const knn = knnClassifier.create();
    knn.setClassifierDataset(
        Object.fromEntries(
            model.classes.map((cls) => [
                cls.label,
                tf.tensor2d(cls.data, [cls.samples, FEATURE_SIZE]),
            ])
        )
    );
    return {
        async predict(source) {
            const embedding = await embed(source);
            try {
                const { confidences } = await knn.predictClass(embedding, K);
                return Object.entries(confidences)
                    .map(([label, confidence]) => ({ label, confidence }))
                    .sort((a, b) => b.confidence - a.confidence);
            } finally {
                embedding.dispose();
            }
        },
        dispose: () => knn.dispose(),
    };
}
