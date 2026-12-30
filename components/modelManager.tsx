"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { parseModel, type ModelFile } from "@/shared/modelFormat";
import { LivePrediction } from "./livePrediction";
import { ModelFilePicker } from "./modelFilePicker";

/** Runs a model from a file, or from the library with ?model=<id>. */
export default function ModelManager() {
    const id = useSearchParams().get("model");
    const [loaded, setLoaded] = useState<{ name: string; model: ModelFile } | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        setLoaded(null);
        setError(null);
        api.model(id)
            .then(({ name, modelJson }) => {
                if (!cancelled) setLoaded({ name, model: parseModel(modelJson) });
            })
            .catch((err) => {
                if (!cancelled) setError(errorMessage(err));
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    return (
        <div className="mx-auto max-w-2xl space-y-6 px-4">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-[#006A71]">Make predictions</h1>
                <p className="mt-2 text-gray-700">
                    Open a model file, or pick one from the{" "}
                    <Link href="/models" className="text-[#006A71] underline">
                        model library
                    </Link>
                    . Your images never leave this device.
                </p>
            </div>
            <ModelFilePicker
                onLoad={(model, name) => {
                    setError(null);
                    setLoaded({ model, name });
                }}
            />
            {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
                    {error}
                </p>
            )}
            {id && !loaded && !error && (
                <p className="text-center text-gray-700">Loading model…</p>
            )}
            {loaded && (
                <>
                    <p className="text-gray-800">
                        <strong>{loaded.name}</strong> recognises{" "}
                        {loaded.model.classes.map((cls) => cls.label).join(", ")}.
                    </p>
                    <LivePrediction model={loaded.model} />
                </>
            )}
        </div>
    );
}
