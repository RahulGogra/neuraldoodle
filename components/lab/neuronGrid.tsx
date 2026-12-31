"use client";
import { useCallback, useMemo } from "react";
import { SIDE } from "@/lib/nn/dataset";
import type { Network } from "@/lib/nn/network";
import { PixelImage } from "./pixelImage";

const POSITIVE = [0, 128, 157];
const NEGATIVE = [194, 87, 26];

interface NeuronGridProps {
    network: Network;
    /** First hidden layer outputs for the current drawing. */
    activations: Float64Array | null;
}

/** Shows what each neuron in the first hidden layer looks for. */
export const NeuronGrid = ({ network, activations }: NeuronGridProps) => {
    const { neurons, scale } = useMemo(() => {
        const { inputs, outputs, weights } = network.layers[0];
        const neurons = Array.from({ length: outputs }, (_, j) =>
            Float64Array.from({ length: inputs }, (_, i) => weights[i * outputs + j])
        );
        // One scale for all, so that brightness can be compared. Ignoring the most
        // extreme 1% stops a few large weights from washing out the rest.
        const sorted = weights.map(Math.abs).sort();
        return { neurons, scale: sorted[Math.floor(sorted.length * 0.99)] || 1 };
    }, [network]);

    const color = useCallback(
        (weight: number): [number, number, number] => {
            const strength = Math.min(1, Math.abs(weight) / scale);
            const target = weight > 0 ? POSITIVE : NEGATIVE;
            return target.map((c) => 245 + (c - 245) * strength) as [number, number, number];
        },
        [scale]
    );

    const strongest = activations ? Math.max(1e-9, ...activations.map(Math.abs)) : 1;

    return (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
            {neurons.map((weights, j) => {
                const level = activations ? Math.abs(activations[j]) / strongest : 0;
                return (
                    <li key={j} className="rounded-md bg-white p-1">
                        <PixelImage
                            side={SIDE}
                            source={weights}
                            color={color}
                            label={`Neuron ${j + 1}${
                                activations ? `, output ${activations[j].toFixed(2)}` : ""
                            }`}
                            className="w-full rounded-sm"
                        />
                        <div className="mt-1 h-1.5 rounded-full bg-gray-200" aria-hidden>
                            <div
                                className="h-full rounded-full bg-[#006A71]"
                                style={{ width: `${level * 100}%` }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
};
