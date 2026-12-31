"use client";
import dynamic from "next/dynamic";

/** The lab needs a canvas and a Web Worker, so it only renders in the browser. */
export const LabLoader = dynamic(() => import("./doodleLab"), {
    loading: () => <p className="mt-8 text-center text-gray-700">Loading…</p>,
    ssr: false,
});
