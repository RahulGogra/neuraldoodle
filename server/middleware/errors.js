import { ZodError } from "zod";
import { ModelFormatError } from "../../shared/modelFormat.js";

export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/** Express 4 does not catch rejected promises, so forward them to errorHandler. */
export const asyncHandler = (handler) => (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);

export const notFound = (req, res) => res.status(404).json({ error: "Not found." });

// Express recognises error handlers by their four parameters.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err, req, res, next) {
    if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
    }
    if (err instanceof ZodError) {
        return res.status(400).json({ error: err.issues[0].message });
    }
    if (err instanceof ModelFormatError) {
        return res.status(400).json({ error: err.message });
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ error: "The model is larger than 10 MB." });
    }
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "The request is not valid JSON." });
    }
    // Log the details, but never send them to the client.
    console.error(err);
    return res.status(500).json({ error: "Server error." });
}
