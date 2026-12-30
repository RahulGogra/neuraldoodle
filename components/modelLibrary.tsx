"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { api, errorMessage, type ModelSummary } from "@/lib/api";
import { Button, buttonClass } from "./button";

/** Grid of saved models. The "mine" scope adds owner controls. */
export const ModelLibrary = ({ scope }: { scope: "public" | "mine" }) => {
    const [models, setModels] = useState<ModelSummary[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        (scope === "mine" ? api.myModels() : api.publicModels())
            .then((result) => !cancelled && setModels(result))
            .catch((err) => !cancelled && setError(errorMessage(err)));
        return () => {
            cancelled = true;
        };
    }, [scope]);

    const toggleVisibility = async (model: ModelSummary) => {
        try {
            const { isPublic } = await api.setVisibility(model._id, !model.isPublic);
            setModels((prev) =>
                prev!.map((other) => (other._id === model._id ? { ...other, isPublic } : other))
            );
        } catch (err) {
            toast.error(errorMessage(err));
        }
    };

    const remove = async (model: ModelSummary) => {
        if (!window.confirm(`Delete "${model.name}"? This cannot be undone.`)) return;
        try {
            await api.deleteModel(model._id);
            setModels((prev) => prev!.filter((other) => other._id !== model._id));
        } catch (err) {
            toast.error(errorMessage(err));
        }
    };

    if (error) {
        return (
            <p role="alert" className="text-center text-red-800">
                {error}
            </p>
        );
    }
    if (!models) return <p className="text-center text-gray-700">Loading models…</p>;
    if (models.length === 0) {
        return (
            <div className="text-center text-gray-700">
                <p>
                    {scope === "mine"
                        ? "You have not saved any models yet."
                        : "No public models yet."}
                </p>
                <Link href="/train" className={`${buttonClass()} mt-4`}>
                    Train a model
                </Link>
            </div>
        );
    }

    return (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {models.map((model) => (
                <li
                    key={model._id}
                    className="flex min-w-0 flex-col rounded-xl border border-[#9ACBD0] bg-white p-6 shadow"
                >
                    <h2 className="truncate text-xl font-semibold text-[#006A71]">{model.name}</h2>
                    <p className="mt-1 text-sm text-gray-600">
                        {scope === "mine"
                            ? model.isPublic
                                ? "Public"
                                : "Private"
                            : `By ${model.createdBy?.name || "unknown"}`}
                        {" · "}
                        {new Date(model.createdAt).toLocaleDateString()}
                    </p>
                    {!!model.classes?.length && (
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {model.classes.map((cls) => (
                                <li
                                    key={cls.label}
                                    className="rounded-full bg-[#F2EFE7] px-3 py-1 text-xs text-[#006A71]"
                                >
                                    {cls.label} ({cls.samples})
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-auto flex flex-wrap gap-3 pt-4">
                        <Link href={`/importModel?model=${model._id}`} className={buttonClass()}>
                            Try it
                        </Link>
                        {scope === "mine" && (
                            <>
                                <Button variant="secondary" onClick={() => toggleVisibility(model)}>
                                    {model.isPublic ? "Make private" : "Make public"}
                                </Button>
                                <Button variant="danger" onClick={() => remove(model)}>
                                    Delete
                                </Button>
                            </>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
};
