/* eslint-disable @next/next/no-img-element -- previews are local data URLs */
"use client";
import toast from "react-hot-toast";
import { useWebcam } from "@/lib/useWebcam";
import { Button, buttonClass } from "./button";

export interface TrainingClass {
    id: string;
    name: string;
    images: string[];
}

interface ClassProps {
    cls: TrainingClass;
    disabled: boolean;
    onRename: (name: string) => void;
    onAddImages: (images: string[]) => void;
    onDeleteImage: (index: number) => void;
    onDelete: () => void;
}

const SAMPLE_SIZE = 224; // MobileNet's input size.

const readFile = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

export const Class = ({
    cls,
    disabled,
    onRename,
    onAddImages,
    onDeleteImage,
    onDelete,
}: ClassProps) => {
    const { videoRef, isActive, start, stop } = useWebcam();

    const capture = () => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SAMPLE_SIZE;
        const context = canvas.getContext("2d");
        if (!videoRef.current || !context) return;
        context.drawImage(videoRef.current, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        onAddImages([canvas.toDataURL("image/jpeg", 0.9)]);
    };

    const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const files = Array.from(input.files ?? []);
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (images.length < files.length) toast.error("Only image files can be added.");
        try {
            onAddImages(await Promise.all(images.map(readFile)));
        } catch {
            toast.error("Could not read those images.");
        }
        input.value = ""; // Allow choosing the same file again.
    };

    return (
        <fieldset
            disabled={disabled}
            className="min-w-0 rounded-lg border border-[#9ACBD0] bg-white p-5 shadow"
        >
            <div className="flex items-center gap-3">
                <input
                    aria-label="Class name"
                    value={cls.name}
                    onChange={(e) => onRename(e.target.value)}
                    className="min-w-0 flex-1 border-b-2 border-[#9ACBD0] text-xl font-semibold text-[#006A71] focus:border-[#006A71] focus:outline-none"
                />
                <button
                    type="button"
                    onClick={onDelete}
                    className="cursor-pointer text-sm text-[#B52B27] hover:underline"
                    aria-label={`Delete ${cls.name}`}
                >
                    Delete
                </button>
            </div>

            <p className="mt-3 text-sm font-medium text-[#006A71]">
                {cls.images.length} {cls.images.length === 1 ? "image" : "images"}
            </p>

            <div className="mt-3 flex flex-wrap gap-3">
                <Button variant="secondary" onClick={isActive ? stop : start}>
                    {isActive ? "Stop camera" : "Use camera"}
                </Button>
                {isActive && <Button onClick={capture}>Capture</Button>}
                <label
                    className={`${buttonClass("secondary")} focus-within:ring-2 focus-within:ring-[#48A6A7]`}
                >
                    Upload images
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={upload}
                    />
                </label>
            </div>

            <video
                ref={videoRef}
                playsInline
                muted
                className={`mt-4 w-full max-w-sm rounded-lg ${isActive ? "" : "hidden"}`}
            />

            {cls.images.length > 0 && (
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                    {cls.images.map((src, index) => (
                        <div key={index} className="relative shrink-0">
                            <img
                                src={src}
                                alt={`${cls.name} sample ${index + 1}`}
                                className="h-16 w-16 rounded-md object-cover"
                            />
                            <button
                                type="button"
                                aria-label={`Remove ${cls.name} sample ${index + 1}`}
                                onClick={() => onDeleteImage(index)}
                                className="absolute right-0 top-0 h-5 w-5 cursor-pointer rounded-full bg-[#B52B27] text-xs text-white"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </fieldset>
    );
};
