/**
 * The NeuralDoodle model file format. Shared by the browser and the API so both
 * accept exactly the same files.
 *
 * A model is a k-nearest-neighbours dataset: for each class, the MobileNet
 * embeddings of its training images, flattened into one array.
 *
 * @typedef {{ label: string, samples: number, data: number[] }} ModelClass
 * @typedef {{ format: string, version: number, featureSize: number, classes: ModelClass[] }} ModelFile
 */

export const MODEL_FORMAT = "neuraldoodle-knn";
export const MODEL_VERSION = 2;
/** Length of the embedding produced by MobileNet v1 (alpha 1.0). */
export const FEATURE_SIZE = 1024;

export class ModelFormatError extends Error {
    /** @param {string} message */
    constructor(message) {
        super(message);
        this.name = "ModelFormatError";
    }
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
const isObject = (value) =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * @param {unknown} label
 * @param {unknown} data
 * @returns {ModelClass}
 */
function parseClass(label, data) {
    if (typeof label !== "string" || !label.trim()) {
        throw new ModelFormatError("Every class needs a name.");
    }
    if (!Array.isArray(data) || data.length === 0) {
        throw new ModelFormatError(`Class "${label}" has no training data.`);
    }
    if (data.length % FEATURE_SIZE !== 0) {
        throw new ModelFormatError(
            `Class "${label}" has ${data.length} values, which is not a multiple of ${FEATURE_SIZE}.`
        );
    }
    if (!data.every(Number.isFinite)) {
        throw new ModelFormatError(`Class "${label}" contains non-numeric values.`);
    }
    return { label, samples: data.length / FEATURE_SIZE, data };
}

/**
 * Validates untrusted input and normalises it to the current format.
 * Also accepts version 1 files, a plain `{ [label]: number[] }` object.
 *
 * @param {unknown} input parsed JSON, or a JSON string
 * @returns {ModelFile}
 */
export function parseModel(input) {
    let value = input;
    if (typeof value === "string") {
        try {
            value = JSON.parse(value);
        } catch {
            throw new ModelFormatError("The model is not valid JSON.");
        }
    }
    if (!isObject(value)) {
        throw new ModelFormatError("The model must be a JSON object.");
    }

    /** @type {ModelClass[]} */
    let classes;
    if (value.format === MODEL_FORMAT) {
        if (value.version !== MODEL_VERSION) {
            throw new ModelFormatError(`Unsupported model version: ${value.version}.`);
        }
        if (value.featureSize !== FEATURE_SIZE || !Array.isArray(value.classes)) {
            throw new ModelFormatError("The model file is malformed.");
        }
        classes = value.classes.map((cls) => {
            if (!isObject(cls)) {
                throw new ModelFormatError("The model file is malformed.");
            }
            return parseClass(cls.label, cls.data);
        });
    } else {
        classes = Object.entries(value).map(([label, data]) => parseClass(label, data));
    }

    if (classes.length < 2) {
        throw new ModelFormatError("A model needs at least two classes.");
    }
    if (new Set(classes.map((cls) => cls.label)).size !== classes.length) {
        throw new ModelFormatError("Class names must be unique.");
    }
    return {
        format: MODEL_FORMAT,
        version: MODEL_VERSION,
        featureSize: FEATURE_SIZE,
        classes,
    };
}
