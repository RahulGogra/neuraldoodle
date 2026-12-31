"use client";
import { useState } from "react";

export interface Series {
    name: string;
    color: string;
    values: number[];
}

interface LineChartProps {
    title: string;
    /** Shared horizontal positions, in increasing order. */
    x: number[];
    xLabel: string;
    series: Series[];
    yMax: number;
    format: (value: number) => string;
}

const [WIDTH, HEIGHT] = [480, 220];
const MARGIN = { top: 12, right: 16, bottom: 36, left: 48 };
const PLOT = {
    width: WIDTH - MARGIN.left - MARGIN.right,
    height: HEIGHT - MARGIN.top - MARGIN.bottom,
};

export const LineChart = ({ title, x, xLabel, series, yMax, format }: LineChartProps) => {
    const [hovered, setHovered] = useState<number | null>(null);
    const last = x.length - 1;
    const active = Math.min(hovered ?? last, last);
    const xMax = Math.max(1, Math.ceil(x[last] ?? 1));
    const toX = (value: number) => MARGIN.left + (value / xMax) * PLOT.width;
    const toY = (value: number) =>
        MARGIN.top + (1 - Math.min(value, yMax) / yMax) * PLOT.height;
    const xStep = Math.max(1, Math.ceil(xMax / 6));

    const hover = (e: React.PointerEvent<SVGSVGElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        const target = (((e.clientX - box.left) / box.width) * WIDTH - MARGIN.left) / PLOT.width * xMax;
        let nearest = 0;
        x.forEach((value, i) => {
            if (Math.abs(value - target) < Math.abs(x[nearest] - target)) nearest = i;
        });
        setHovered(nearest);
    };

    return (
        <figure className="min-w-0">
            <figcaption className="flex flex-col gap-1">
                <span className="font-semibold text-gray-800">{title}</span>
                {/* Doubles as the legend and the readout for the hovered point. */}
                <span className="flex flex-wrap gap-x-4 text-sm text-gray-700">
                    {series.map(({ name, color, values }) => (
                        <span key={name} className="inline-flex items-center gap-1.5">
                            <span className="h-0.5 w-4" style={{ background: color }} />
                            {name}
                            {last >= 0 && (
                                <strong className="tabular-nums text-gray-900">
                                    {format(values[active])}
                                </strong>
                            )}
                        </span>
                    ))}
                </span>
            </figcaption>
            <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                role="img"
                aria-label={`${title}. ${
                    last >= 0
                        ? series.map((s) => `${s.name}: ${format(s.values[last])}`).join(", ")
                        : "No data yet"
                }`}
                className="mt-2 w-full touch-pan-y"
                onPointerMove={last >= 0 ? hover : undefined}
                onPointerLeave={() => setHovered(null)}
            >
                {[0, 0.25, 0.5, 0.75, 1].map((part) => (
                    <g key={part}>
                        <line
                            x1={MARGIN.left}
                            x2={WIDTH - MARGIN.right}
                            y1={toY(part * yMax)}
                            y2={toY(part * yMax)}
                            stroke="#e5e7eb"
                        />
                        <text
                            x={MARGIN.left - 8}
                            y={toY(part * yMax) + 4}
                            textAnchor="end"
                            className="fill-gray-600 text-xs"
                        >
                            {format(part * yMax)}
                        </text>
                    </g>
                ))}
                {Array.from({ length: Math.floor(xMax / xStep) + 1 }, (_, i) => i * xStep).map(
                    (value) => (
                        <text
                            key={value}
                            x={toX(value)}
                            y={HEIGHT - MARGIN.bottom + 16}
                            textAnchor="middle"
                            className="fill-gray-600 text-xs"
                        >
                            {value}
                        </text>
                    )
                )}
                <text
                    x={MARGIN.left + PLOT.width / 2}
                    y={HEIGHT - 4}
                    textAnchor="middle"
                    className="fill-gray-600 text-xs"
                >
                    {xLabel}
                </text>
                {hovered !== null && last >= 0 && (
                    <line
                        x1={toX(x[active])}
                        x2={toX(x[active])}
                        y1={MARGIN.top}
                        y2={HEIGHT - MARGIN.bottom}
                        stroke="#9ca3af"
                    />
                )}
                {series.map(({ name, color, values }) => (
                    <polyline
                        key={name}
                        points={values.map((v, i) => `${toX(x[i])},${toY(v)}`).join(" ")}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />
                ))}
                {last >= 0 &&
                    series.map(({ name, color, values }) => (
                        <circle
                            key={name}
                            cx={toX(x[active])}
                            cy={toY(values[active])}
                            r={4}
                            fill={color}
                            stroke="white"
                            strokeWidth={2}
                        />
                    ))}
            </svg>
        </figure>
    );
};
