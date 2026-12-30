"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { errorMessage } from "@/lib/api";
import { parseModel, type ModelFile } from "@/shared/modelFormat";

/** Picks or drops a model file, and only passes on valid ones. */
export const ModelFilePicker = ({
    onLoad,
}: {
    onLoad: (model: ModelFile, name: string) => void;
}) => {
    const [isDragging, setIsDragging] = useState(false);

    const load = async (file: File | undefined) => {
        if (!file) return;
        try {
            onLoad(parseModel(await file.text()), file.name);
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    return (
        <label
            className={`flex h-36 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 text-center focus-within:ring-2 focus-within:ring-[#48A6A7] ${
                isDragging ? "border-[#006A71] bg-[#E2F5F6]" : "border-[#9ACBD0] bg-white"
            }`}
            onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                load(e.dataTransfer.files[0]);
            }}
        >
            <span className="font-semibold text-[#006A71]">Drop a model file here</span>
            <span className="text-sm text-gray-600">or click to choose a .json file</span>
            <input
                type="file"
                accept=".json"
                className="sr-only"
                onChange={(e) => {
                    load(e.target.files?.[0]);
                    e.target.value = "";
                }}
            />
        </label>
    );
};
