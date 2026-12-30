"use client";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { api, errorMessage } from "@/lib/api";
import { useUser } from "@/lib/session";
import type { ModelFile } from "@/shared/modelFormat";
import { Button } from "./button";

function download(model: ModelFile) {
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(model)], { type: "application/json" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "neuraldoodle-model.json";
    link.click();
    URL.revokeObjectURL(url);
}

/** Saves a model to the user's library, or downloads it. */
export const SaveModel = ({ model }: { model: ModelFile }) => {
    const user = useUser();
    const [name, setName] = useState("");
    const [isPublic, setIsPublic] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await api.uploadModel({ name, isPublic, modelJson: model });
            toast.success("Saved to your models.");
            setName("");
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className="rounded-lg border border-[#9ACBD0] bg-white p-5 shadow">
            <h2 className="text-xl font-semibold text-[#006A71]">Save the model</h2>
            {user ? (
                <form onSubmit={save} className="mt-3 space-y-3">
                    <label className="block font-medium text-[#006A71]">
                        Model name
                        <input
                            required
                            maxLength={80}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-[#9ACBD0] px-4 py-2 font-normal text-gray-800"
                        />
                    </label>
                    <label className="flex items-center gap-2 text-gray-800">
                        <input
                            type="checkbox"
                            checked={isPublic}
                            onChange={(e) => setIsPublic(e.target.checked)}
                            className="accent-[#006A71]"
                        />
                        Let anyone use this model
                    </label>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? "Saving…" : "Save to my models"}
                    </Button>
                </form>
            ) : (
                <p className="mt-3 text-gray-700">
                    <Link href="/auth" target="_blank" className="font-medium text-[#006A71] underline">
                        Sign in
                    </Link>{" "}
                    in a new tab to save it to your library. Your training stays open here.
                </p>
            )}
            <Button variant="secondary" className="mt-3" onClick={() => download(model)}>
                Download file
            </Button>
        </section>
    );
};
