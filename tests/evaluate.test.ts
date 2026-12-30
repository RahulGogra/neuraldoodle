import { describe, expect, it } from "vitest";
import { leaveOneOut } from "@/lib/ml/evaluate";
import { buildModel, vectors } from "./helpers.js";

describe("leaveOneOut", () => {
    it("scores well-separated classes as perfect", () => {
        const result = leaveOneOut(buildModel({ a: vectors(4, 0), b: vectors(4, 1) }));
        expect(result?.accuracy).toBe(1);
        expect(result?.confusion).toEqual([
            [4, 0],
            [0, 4],
        ]);
    });

    it("counts a mislabelled sample as an error", () => {
        // One of b's images looks exactly like class a.
        const b = [...vectors(4, 1), ...vectors(1, 0)];
        const result = leaveOneOut(buildModel({ a: vectors(4, 0), b }));
        expect(result?.confusion).toEqual([
            [4, 0],
            [1, 4],
        ]);
        expect(result?.accuracy).toBeCloseTo(8 / 9);
    });

    it("ignores vector length, as cosine similarity should", () => {
        const loud = vectors(3, 0).map((value) => value * 1000);
        const result = leaveOneOut(buildModel({ a: loud, b: vectors(3, 1) }));
        expect(result?.accuracy).toBe(1);
    });

    it("declines to score a class with a single sample", () => {
        expect(leaveOneOut(buildModel({ a: vectors(1, 0), b: vectors(4, 1) }))).toBeNull();
    });
});
