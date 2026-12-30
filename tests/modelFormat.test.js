import { describe, expect, it } from "vitest";
import { parseModel } from "../shared/modelFormat.js";
import { buildModel, vectors } from "./helpers.js";

const model = buildModel({ cat: vectors(2, 0), dog: vectors(1, 1) });

describe("parseModel", () => {
    it("round-trips a model through JSON", () => {
        expect(parseModel(JSON.stringify(model))).toEqual(model);
    });

    it("upgrades version 1 files", () => {
        expect(parseModel({ cat: vectors(2, 0), dog: vectors(1, 1) })).toEqual(model);
    });

    it("counts samples itself instead of trusting the file", () => {
        const lying = structuredClone(model);
        lying.classes[0].samples = 99;
        expect(parseModel(lying).classes[0].samples).toBe(2);
    });

    it.each([
        ["invalid JSON", "{", /not valid JSON/],
        ["null", null, /JSON object/],
        ["an array", [], /JSON object/],
        ["one class", { cat: vectors(1, 0) }, /at least two/],
        ["an empty class", { cat: vectors(1, 0), dog: [] }, /no training data/],
        ["a wrong length", { cat: vectors(1, 0), dog: [1, 2, 3] }, /multiple of 1024/],
        ["non-numbers", { cat: vectors(1, 0), dog: vectors(1, 1).fill("x") }, /non-numeric/],
        ["a future version", { ...model, version: 3 }, /Unsupported/],
        ["duplicate labels", { ...model, classes: [model.classes[0], model.classes[0]] }, /unique/],
    ])("rejects %s", (_, input, message) => {
        expect(() => parseModel(input)).toThrow(message);
    });
});
