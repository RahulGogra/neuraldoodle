"use client";
import { useEffect, useRef } from "react";

interface PixelImageProps {
    side: number;
    /** Changing this repaints the image. */
    source: ArrayLike<number>;
    /** Turns one value into red, green and blue. */
    color: (value: number) => [number, number, number];
    label: string;
    className?: string;
}

export const ink = (value: number): [number, number, number] => {
    const shade = 255 - value;
    return [shade, shade, shade];
};

/** Draws a square grid of numbers as an image. */
export const PixelImage = ({ side, source, color, label, className = "" }: PixelImageProps) => {
    const ref = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const context = ref.current?.getContext("2d");
        if (!context) return;
        const image = context.createImageData(side, side);
        for (let i = 0; i < side * side; i++) image.data.set([...color(source[i]), 255], i * 4);
        context.putImageData(image, 0, 0);
    }, [side, source, color]);

    return (
        <canvas
            ref={ref}
            width={side}
            height={side}
            role="img"
            aria-label={label}
            className={`[image-rendering:pixelated] ${className}`}
        />
    );
};
