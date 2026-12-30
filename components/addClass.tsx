"use client";
import { useState } from "react";
import { Button } from "./button";

export const AddClass = ({ onAddClass }: { onAddClass: (name: string) => void }) => {
    const [name, setName] = useState("");

    return (
        <form
            className="flex gap-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                onAddClass(name.trim());
                setName("");
            }}
        >
            <input
                aria-label="New class name"
                placeholder="New class name"
                className="min-w-0 flex-1 rounded-lg border border-[#9ACBD0] bg-white px-4 py-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit">Add class</Button>
        </form>
    );
};
