"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { errorMessage } from "@/lib/api";
import { trainModel } from "@/lib/ml/classifier";
import { leaveOneOut, type Evaluation } from "@/lib/ml/evaluate";
import type { ModelFile } from "@/shared/modelFormat";
import { AddClass } from "./addClass";
import { Button } from "./button";
import { Class, type TrainingClass } from "./class";
import { EvaluationReport } from "./evaluationReport";
import { LivePrediction } from "./livePrediction";
import { SaveModel } from "./saveModel";

const newClass = (name: string): TrainingClass => ({
    id: crypto.randomUUID(),
    name,
    images: [],
});

/** Why training cannot start yet, or null if it can. */
function trainingBlocker(classes: TrainingClass[]): string | null {
    if (classes.length < 2) return "Add at least two classes.";
    if (classes.some((cls) => !cls.name.trim())) return "Give every class a name.";
    if (new Set(classes.map((cls) => cls.name.trim())).size < classes.length) {
        return "Give every class a different name.";
    }
    if (classes.some((cls) => cls.images.length === 0)) {
        return "Add at least one image to every class.";
    }
    return null;
}

export default function TeachableMachine() {
    const [classes, setClasses] = useState(() => [newClass("Class 1"), newClass("Class 2")]);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [trained, setTrained] = useState<{
        model: ModelFile;
        evaluation: Evaluation | null;
        source: TrainingClass[];
    } | null>(null);

    const isTraining = progress !== null;
    const blocker = trainingBlocker(classes);

    const updateClass = (id: string, change: (cls: TrainingClass) => Partial<TrainingClass>) =>
        setClasses((prev) =>
            prev.map((cls) => (cls.id === id ? { ...cls, ...change(cls) } : cls))
        );

    const train = async () => {
        setProgress({ done: 0, total: classes.reduce((sum, cls) => sum + cls.images.length, 0) });
        try {
            const model = await trainModel(
                classes.map((cls) => ({ name: cls.name.trim(), images: cls.images })),
                (done, total) => setProgress({ done, total })
            );
            setTrained({ model, evaluation: leaveOneOut(model), source: classes });
            toast.success("Model trained.");
        } catch (error) {
            toast.error(`Training failed. ${errorMessage(error)}`);
        } finally {
            setProgress(null);
        }
    };

    return (
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-2">
            <div className="min-w-0 space-y-4">
                {classes.map((cls) => (
                    <Class
                        key={cls.id}
                        cls={cls}
                        disabled={isTraining}
                        onRename={(name) => updateClass(cls.id, () => ({ name }))}
                        onAddImages={(images) =>
                            updateClass(cls.id, (prev) => ({ images: [...prev.images, ...images] }))
                        }
                        onDeleteImage={(index) =>
                            updateClass(cls.id, (prev) => ({
                                images: prev.images.filter((_, i) => i !== index),
                            }))
                        }
                        onDelete={() =>
                            setClasses((prev) => prev.filter((other) => other.id !== cls.id))
                        }
                    />
                ))}
                {!isTraining && (
                    <AddClass onAddClass={(name) => setClasses((prev) => [...prev, newClass(name)])} />
                )}
            </div>

            <div className="min-w-0 space-y-4">
                <section className="rounded-lg border border-[#9ACBD0] bg-white p-5 shadow">
                    <h2 className="text-xl font-semibold text-[#006A71]">Train</h2>
                    <Button
                        className="mt-3 w-full"
                        onClick={train}
                        disabled={isTraining || blocker !== null}
                    >
                        {progress
                            ? `Training: ${progress.done} of ${progress.total} images`
                            : trained
                            ? "Train again"
                            : "Train model"}
                    </Button>
                    <p className="mt-2 text-sm text-gray-600">
                        {blocker ??
                            (trained && trained.source !== classes
                                ? "Your classes have changed. Train again to update the model."
                                : "Varied images from different angles work best.")}
                    </p>
                </section>
                {trained && (
                    <>
                        <EvaluationReport evaluation={trained.evaluation} />
                        <LivePrediction model={trained.model} />
                        <SaveModel model={trained.model} />
                    </>
                )}
            </div>
        </div>
    );
}
