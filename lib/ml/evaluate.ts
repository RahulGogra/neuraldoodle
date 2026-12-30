import { FEATURE_SIZE, type ModelFile } from "@/shared/modelFormat";

/** Neighbours that vote on each prediction. */
export const K = 3;

export interface Evaluation {
    accuracy: number;
    correct: number;
    total: number;
    labels: string[];
    /** confusion[actual][predicted], both indexed by position in `labels`. */
    confusion: number[][];
}

/**
 * Leave-one-out cross-validation: classify every sample using all the others.
 *
 * Training sets here are a few dozen images, so holding out a test split would
 * waste data, and scoring a kNN on samples it has stored would always look
 * perfect. Uses cosine similarity and majority voting, as the live classifier does.
 *
 * Costs O(n² · d). Returns null if a class has fewer than two samples, because
 * leaving one out would leave that class empty.
 */
export function leaveOneOut(model: ModelFile, k = K): Evaluation | null {
    if (model.classes.some((cls) => cls.samples < 2)) return null;

    const samples = model.classes.flatMap((cls, classIndex) =>
        Array.from({ length: cls.samples }, (_, i) => ({
            classIndex,
            vector: normalise(
                cls.data.slice(i * FEATURE_SIZE, (i + 1) * FEATURE_SIZE)
            ),
        }))
    );
    const confusion = model.classes.map(() => model.classes.map(() => 0));

    samples.forEach((sample, i) => {
        const votes = model.classes.map(() => 0);
        samples
            .filter((_, j) => j !== i)
            .map((other) => ({
                classIndex: other.classIndex,
                similarity: dot(sample.vector, other.vector),
            }))
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, k)
            .forEach((neighbour) => votes[neighbour.classIndex]++);
        confusion[sample.classIndex][votes.indexOf(Math.max(...votes))]++;
    });

    const correct = confusion.reduce((sum, row, i) => sum + row[i], 0);
    return {
        accuracy: correct / samples.length,
        correct,
        total: samples.length,
        labels: model.classes.map((cls) => cls.label),
        confusion,
    };
}

function dot(a: Float32Array, b: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
}

function normalise(values: number[]): Float32Array {
    const vector = Float32Array.from(values);
    const length = Math.sqrt(dot(vector, vector)) || 1;
    return vector.map((value) => value / length);
}
