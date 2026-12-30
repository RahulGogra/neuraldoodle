import { FEATURE_SIZE, MODEL_FORMAT, MODEL_VERSION } from "../shared/modelFormat.js";

/** Embeddings that all point along one axis, so classes are easy to tell apart. */
export const vectors = (count, axis) =>
    Array.from({ length: count * FEATURE_SIZE }, (_, i) =>
        i % FEATURE_SIZE === axis ? 1 : 0
    );

export const buildModel = (classes) => ({
    format: MODEL_FORMAT,
    version: MODEL_VERSION,
    featureSize: FEATURE_SIZE,
    classes: Object.entries(classes).map(([label, data]) => ({
        label,
        samples: data.length / FEATURE_SIZE,
        data,
    })),
});
