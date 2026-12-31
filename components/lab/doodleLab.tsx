"use client";
import { useMemo, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/button";
import { Predictions } from "@/components/prediction";
import { errorMessage } from "@/lib/api";
import { fetchMnist, imageAt, PIXELS, SIDE, toInput, type Dataset } from "@/lib/nn/dataset";
import { useTraining } from "@/lib/nn/useTraining";
import { DoodleExamples, MIN_EXAMPLES, newDoodleClass, type DoodleClass } from "./doodleExamples";
import { DrawingPad } from "./drawingPad";
import { NeuronGrid } from "./neuronGrid";
import { ink, PixelImage } from "./pixelImage";
import { DEFAULT_SETTINGS, EXPERIMENTS, SettingsForm, type Settings } from "./settings";
import { TrainingCharts } from "./trainingCharts";

type Mode = "digits" | "doodles";

const DIGITS = Array.from({ length: 10 }, (_, i) => String(i));
/** Small doodle sets need many more passes to give the same number of updates. */
const PLAN = {
    digits: { epochs: 12, batchSize: 32 },
    doodles: { epochs: 60, batchSize: 8 },
};

function doodleBlocker(classes: DoodleClass[]): string | null {
    const names = classes.map((cls) => cls.name.trim());
    if (names.some((name) => !name)) return "Give every doodle a name.";
    if (new Set(names).size < names.length) return "Give every doodle a different name.";
    if (classes.some((cls) => cls.images.length < MIN_EXAMPLES)) {
        return `Add at least ${MIN_EXAMPLES} examples of every doodle.`;
    }
    return null;
}

function toDataset(classes: DoodleClass[]): Dataset {
    const images = classes.flatMap((cls) => cls.images);
    const data: Dataset = {
        images: new Uint8Array(images.length * PIXELS),
        labels: Uint8Array.from(classes.flatMap((cls, i) => cls.images.map(() => i))),
    };
    images.forEach((image, i) => data.images.set(image, i * PIXELS));
    return data;
}

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="min-w-0 rounded-lg border border-[#9ACBD0] bg-white p-5 shadow">
        <h2 className="mb-3 text-xl font-semibold text-[#006A71]">{title}</h2>
        {children}
    </section>
);

export default function DoodleLab() {
    const training = useTraining();
    const { status, history, network } = training;
    const [mode, setMode] = useState<Mode>("digits");
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [lesson, setLesson] = useState<string | null>(null);
    const [doodles, setDoodles] = useState(() => [newDoodleClass("Star"), newDoodleClass("House")]);
    const [labels, setLabels] = useState(DIGITS);
    const [image, setImage] = useState<Uint8Array | null>(null);
    const [answer, setAnswer] = useState<string | null>(null);
    const [clearKey, setClearKey] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const digitsRef = useRef<Promise<[Dataset, Dataset]> | null>(null);

    const isRunning = status === "training" || status === "paused";
    const blocker = mode === "doodles" ? doodleBlocker(doodles) : null;

    const result = useMemo(() => {
        if (!network || !image) return null;
        const output = network.forward(toInput(image, new Float64Array(PIXELS)));
        return {
            predictions: labels
                .map((label, i) => ({ label, confidence: output[i] }))
                .sort((a, b) => b.confidence - a.confidence)
                .slice(0, 4),
            activations: network.activations[1].slice(),
        };
    }, [network, image, labels]);

    const clear = () => {
        setImage(null);
        setAnswer(null);
        setClearKey((key) => key + 1);
    };

    const loadDigits = async () => {
        setIsLoading(true);
        try {
            digitsRef.current ??= Promise.all([fetchMnist("train"), fetchMnist("test")]);
            return await digitsRef.current;
        } catch (error) {
            digitsRef.current = null; // Let the next click retry.
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const train = async (next: Settings, nextLesson: string | null) => {
        setSettings(next);
        setLesson(nextLesson);
        try {
            const [data, test] =
                mode === "digits" ? await loadDigits() : [toDataset(doodles), null];
            const names = mode === "digits" ? DIGITS : doodles.map((cls) => cls.name.trim());
            const { neurons, hiddenLayers, ...rest } = next;
            const { epochs, batchSize } = PLAN[mode];
            setLabels(names);
            training.start(
                {
                    ...rest,
                    batchSize,
                    hidden: Array(hiddenLayers).fill(neurons),
                    classes: names.length,
                },
                data,
                test,
                epochs
            );
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const showTestDigit = async () => {
        try {
            const [, test] = await loadDigits();
            const index = Math.floor(Math.random() * test.labels.length);
            clear();
            setImage(imageAt(test, index).slice());
            setAnswer(DIGITS[test.labels[index]]);
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const switchMode = (next: Mode) => {
        if (next === mode) return;
        training.reset();
        setLesson(null);
        clear();
        setMode(next);
    };

    const message = {
        idle: blocker ?? "Ready to train.",
        training: "Learning. Draw at any time to see it improve.",
        paused: "Paused.",
        done: "Finished. Draw something to test it.",
        diverged: "The numbers became too large to continue. Try a smaller learning rate.",
        failed: "Training stopped unexpectedly. Please try again.",
    }[status];

    return (
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
            <div className="flex justify-center gap-3" role="group" aria-label="What to learn">
                {(["digits", "doodles"] as const).map((option) => (
                    <Button
                        key={option}
                        variant={mode === option ? "primary" : "secondary"}
                        aria-pressed={mode === option}
                        disabled={isLoading}
                        onClick={() => switchMode(option)}
                    >
                        {option === "digits" ? "Handwritten digits" : "My own doodles"}
                    </Button>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Draw">
                    <div className="flex flex-wrap gap-5">
                        <div className="w-full max-w-72">
                            <DrawingPad
                                clearKey={clearKey}
                                onDraw={(drawing) => {
                                    setImage(drawing);
                                    setAnswer(null);
                                }}
                            />
                            <div className="mt-3 flex flex-wrap gap-3">
                                <Button variant="secondary" onClick={clear}>
                                    Clear
                                </Button>
                                {mode === "digits" && (
                                    <Button
                                        variant="secondary"
                                        onClick={showTestDigit}
                                        disabled={isLoading}
                                    >
                                        Try an unseen digit
                                    </Button>
                                )}
                            </div>
                        </div>
                        <div className="min-w-40 flex-1" aria-live="polite">
                            {image && (
                                <div className="mb-4 flex items-center gap-3 text-sm text-gray-700">
                                    <PixelImage
                                        side={SIDE}
                                        source={image}
                                        color={ink}
                                        label="Your drawing as the network sees it"
                                        className="h-20 w-20 border border-gray-300"
                                    />
                                    <span>
                                        What the network sees
                                        {answer && (
                                            <strong className="block">Correct answer: {answer}</strong>
                                        )}
                                    </span>
                                </div>
                            )}
                            {result ? (
                                <Predictions predictions={result.predictions} />
                            ) : (
                                <p className="text-sm text-gray-700">
                                    {network
                                        ? "Draw something to see the prediction."
                                        : "Train the network to see predictions."}
                                </p>
                            )}
                        </div>
                    </div>
                </Panel>

                <Panel title="Train">
                    {mode === "doodles" && (
                        <div className="mb-5">
                            <DoodleExamples
                                classes={doodles}
                                disabled={isRunning}
                                canAdd={image !== null}
                                onChange={setDoodles}
                                onAdd={(id) => {
                                    if (!image) return;
                                    setDoodles((prev) =>
                                        prev.map((cls) =>
                                            cls.id === id
                                                ? { ...cls, images: [...cls.images, image] }
                                                : cls
                                        )
                                    );
                                    clear();
                                }}
                            />
                        </div>
                    )}
                    <SettingsForm
                        value={settings}
                        disabled={isRunning || isLoading}
                        onChange={(next) => {
                            setSettings(next);
                            setLesson(null);
                        }}
                    />
                    <div className="mt-4 flex flex-wrap gap-3">
                        {isRunning ? (
                            <>
                                <Button
                                    onClick={status === "paused" ? training.resume : training.pause}
                                >
                                    {status === "paused" ? "Resume" : "Pause"}
                                </Button>
                                <Button variant="secondary" onClick={training.reset}>
                                    Stop and change settings
                                </Button>
                            </>
                        ) : (
                            <Button
                                onClick={() => train(settings, lesson)}
                                disabled={isLoading || blocker !== null}
                            >
                                {isLoading
                                    ? "Loading digits…"
                                    : status === "idle"
                                    ? "Train"
                                    : "Train again from scratch"}
                            </Button>
                        )}
                    </div>
                    <p className="mt-2 text-sm text-gray-700" role="status">
                        {message}
                    </p>

                    {mode === "digits" && (
                        <div className="mt-5 border-t border-gray-200 pt-4">
                            <h3 className="font-semibold text-[#006A71]">Break it on purpose</h3>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {EXPERIMENTS.map((experiment) => (
                                    <Button
                                        key={experiment.name}
                                        variant="secondary"
                                        disabled={isLoading}
                                        onClick={() =>
                                            train(
                                                { ...DEFAULT_SETTINGS, ...experiment.change },
                                                experiment.lesson
                                            )
                                        }
                                    >
                                        {experiment.name}
                                    </Button>
                                ))}
                                <Button
                                    variant="secondary"
                                    disabled={isLoading}
                                    onClick={() => train(DEFAULT_SETTINGS, null)}
                                >
                                    Fix it
                                </Button>
                            </div>
                            {lesson && (
                                <p className="mt-3 rounded-lg bg-[#F2EFE7] p-3 text-sm text-gray-800">
                                    {lesson}
                                </p>
                            )}
                        </div>
                    )}
                </Panel>
            </div>

            {status !== "idle" && (
                <Panel title="Progress">
                    <TrainingCharts history={history} hasTest={mode === "digits"} />
                </Panel>
            )}

            {network && (
                <Panel title="What the neurons look for">
                    <p className="mb-4 max-w-3xl text-sm text-gray-700">
                        Each square is one neuron in the first layer. Ink on{" "}
                        <strong className="text-[#00718A]">blue</strong> areas excites it and ink on{" "}
                        <strong className="text-[#A84913]">orange</strong> areas holds it back. The bar
                        below shows how strongly it responds to your drawing.
                    </p>
                    <NeuronGrid network={network} activations={result?.activations ?? null} />
                </Panel>
            )}
        </div>
    );
}
