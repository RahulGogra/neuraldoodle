"use client";
import { useEffect, useRef } from "react";
import { normaliseDrawing } from "@/lib/nn/preprocess";

const SIZE = 280;
const BRUSH = 20;

interface DrawingPadProps {
    /** Called while drawing, with the image the network will see. */
    onDraw: (image: Uint8Array | null) => void;
    /** Change this to wipe the pad. */
    clearKey: number;
}

export const DrawingPad = ({ onDraw, clearKey }: DrawingPadProps) => {
    const ref = useRef<HTMLCanvasElement | null>(null);
    const frame = useRef(0);

    const context = () => ref.current!.getContext("2d", { willReadFrequently: true })!;

    useEffect(() => {
        cancelAnimationFrame(frame.current);
        context().clearRect(0, 0, SIZE, SIZE);
    }, [clearKey]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const position = (e: React.PointerEvent) => {
        const box = ref.current!.getBoundingClientRect();
        return [
            ((e.clientX - box.left) * SIZE) / box.width,
            ((e.clientY - box.top) * SIZE) / box.height,
        ] as const;
    };

    const extend = (e: React.PointerEvent) => {
        const ctx = context();
        ctx.lineTo(...position(e));
        ctx.stroke();
        // Read the drawing at most once per frame.
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
            // The pad is transparent, so opacity is the amount of ink.
            onDraw(normaliseDrawing(data.filter((_, i) => i % 4 === 3), SIZE, SIZE));
        });
    };

    return (
        <canvas
            ref={ref}
            width={SIZE}
            height={SIZE}
            role="img"
            aria-label="Drawing pad"
            className="aspect-square w-full max-w-72 cursor-crosshair touch-none rounded-lg border-2 border-[#48A6A7] bg-white"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const ctx = context();
                ctx.lineWidth = BRUSH;
                ctx.lineCap = ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(...position(e));
                extend(e);
            }}
            onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) extend(e);
            }}
        />
    );
};
