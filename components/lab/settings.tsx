import type { TrainingConfig } from "@/lib/nn/trainer";

export type Settings = Pick<
    TrainingConfig,
    "activation" | "initialisation" | "optimizer" | "learningRate" | "maxShift"
> & { neurons: number; hiddenLayers: number };

export const DEFAULT_SETTINGS: Settings = {
    neurons: 64,
    hiddenLayers: 1,
    activation: "relu",
    initialisation: "random",
    optimizer: "adam",
    learningRate: 0.003,
    maxShift: 1,
};

/** Settings that go wrong in an instructive way. */
export const EXPERIMENTS: { name: string; change: Partial<Settings>; lesson: string }[] = [
    {
        name: "Steps too big",
        change: { learningRate: 0.1 },
        lesson: "Each update overshoots. In the first pass, most neurons are pushed so far that they output zero for every image. A ReLU neuron stuck at zero cannot learn, so it stays dead: look for empty bars below.",
    },
    {
        name: "Steps too small",
        change: { optimizer: "sgd", learningRate: 0.0001 },
        lesson: "The network is learning, but so slowly that the loss hardly moves.",
    },
    {
        name: "Identical neurons",
        change: { initialisation: "identical" },
        lesson: "Neurons that start the same get the same updates forever, so they all end up as one picture. This is why weights start out random.",
    },
    {
        name: "Memorising",
        change: { maxShift: 0 },
        lesson: "Without random shifts, the network memorises. Accuracy on training images nears 100%, while new images lag behind. That gap is overfitting.",
    },
];

const FIELDS: {
    [K in keyof Settings]: { label: string; options: [Settings[K], string][] };
} = {
    neurons: { label: "Neurons per layer", options: [[16, "16"], [32, "32"], [64, "64"]] },
    hiddenLayers: { label: "Hidden layers", options: [[1, "1"], [2, "2"]] },
    activation: {
        label: "Activation",
        options: [["relu", "ReLU"], ["tanh", "Tanh"], ["sigmoid", "Sigmoid"]],
    },
    optimizer: { label: "Optimizer", options: [["adam", "Adam"], ["sgd", "SGD"]] },
    learningRate: {
        label: "Learning rate",
        options: [0.0001, 0.001, 0.003, 0.01, 0.1, 1].map((rate) => [rate, String(rate)]),
    },
    initialisation: {
        label: "Starting weights",
        options: [["random", "Random"], ["identical", "Identical"]],
    },
    maxShift: {
        label: "Random shift",
        options: [[0, "Off"], [1, "1 pixel"], [2, "2 pixels"]],
    },
};

interface SettingsFormProps {
    value: Settings;
    disabled: boolean;
    onChange: (settings: Settings) => void;
}

export const SettingsForm = ({ value, disabled, onChange }: SettingsFormProps) => (
    <fieldset disabled={disabled} className="grid grid-cols-2 gap-3 disabled:opacity-60">
        {(Object.keys(FIELDS) as (keyof Settings)[]).map((key) => {
            const { label, options } = FIELDS[key];
            return (
                <label key={key} className="text-sm font-medium text-[#006A71]">
                    {label}
                    <select
                        value={String(value[key])}
                        onChange={(e) => {
                            // Selects only hold strings, so look up the real value.
                            const option = options.find(([v]) => String(v) === e.target.value)!;
                            onChange({ ...value, [key]: option[0] });
                        }}
                        className="mt-1 w-full rounded-lg border border-[#9ACBD0] bg-white px-3 py-2 font-normal text-gray-800"
                    >
                        {options.map(([v, text]) => (
                            <option key={String(v)} value={String(v)}>
                                {text}
                            </option>
                        ))}
                    </select>
                </label>
            );
        })}
    </fieldset>
);
