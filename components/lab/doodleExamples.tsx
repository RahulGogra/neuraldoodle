"use client";
import { Button } from "@/components/button";
import { SIDE } from "@/lib/nn/dataset";
import { ink, PixelImage } from "./pixelImage";

export interface DoodleClass {
    id: string;
    name: string;
    images: Uint8Array[];
}

export const MIN_EXAMPLES = 5;
const MAX_CLASSES = 6;

export const newDoodleClass = (name: string): DoodleClass => ({
    id: crypto.randomUUID(),
    name,
    images: [],
});

interface DoodleExamplesProps {
    classes: DoodleClass[];
    disabled: boolean;
    canAdd: boolean;
    onChange: (classes: DoodleClass[]) => void;
    /** Adds the current drawing to a class. */
    onAdd: (id: string) => void;
}

export const DoodleExamples = ({ classes, disabled, canAdd, onChange, onAdd }: DoodleExamplesProps) => {
    const update = (id: string, change: Partial<DoodleClass>) =>
        onChange(classes.map((cls) => (cls.id === id ? { ...cls, ...change } : cls)));

    return (
        <fieldset disabled={disabled} className="min-w-0 space-y-3">
            <p className="text-sm text-gray-700">
                Draw something on the pad, then add it to a doodle below. Each doodle needs at least{" "}
                {MIN_EXAMPLES} examples.
            </p>
            {classes.map((cls) => (
                <div key={cls.id} className="rounded-lg border border-[#9ACBD0] p-3">
                    <div className="flex items-center gap-2">
                        <input
                            aria-label="Doodle name"
                            value={cls.name}
                            maxLength={20}
                            onChange={(e) => update(cls.id, { name: e.target.value })}
                            className="min-w-0 flex-1 border-b-2 border-[#9ACBD0] font-semibold text-[#006A71] focus:border-[#006A71] focus:outline-none"
                        />
                        <Button disabled={!canAdd} onClick={() => onAdd(cls.id)}>
                            Add drawing
                        </Button>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-700">
                        <span className="shrink-0">
                            {cls.images.length} {cls.images.length === 1 ? "example" : "examples"}
                        </span>
                        {cls.images.length > 0 && (
                            <button
                                type="button"
                                className="cursor-pointer underline"
                                onClick={() => update(cls.id, { images: cls.images.slice(0, -1) })}
                            >
                                Remove last
                            </button>
                        )}
                        {classes.length > 2 && (
                            <button
                                type="button"
                                className="cursor-pointer text-[#B52B27] underline"
                                onClick={() => onChange(classes.filter((other) => other.id !== cls.id))}
                            >
                                Delete
                            </button>
                        )}
                    </div>
                    {cls.images.length > 0 && (
                        <div className="mt-2 flex gap-1 overflow-x-auto">
                            {cls.images.map((image, i) => (
                                <PixelImage
                                    key={i}
                                    side={SIDE}
                                    source={image}
                                    color={ink}
                                    label={`${cls.name} example ${i + 1}`}
                                    className="h-9 w-9 shrink-0 border border-gray-200"
                                />
                            ))}
                        </div>
                    )}
                </div>
            ))}
            {classes.length < MAX_CLASSES && (
                <Button
                    variant="secondary"
                    onClick={() => onChange([...classes, newDoodleClass(`Doodle ${classes.length + 1}`)])}
                >
                    Add another doodle
                </Button>
            )}
        </fieldset>
    );
};
