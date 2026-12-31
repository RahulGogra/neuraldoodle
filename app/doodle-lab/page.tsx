import type { Metadata } from "next";
import { LabLoader } from "@/components/lab/labLoader";
import { Page } from "@/components/page";

export const metadata: Metadata = {
    title: "Doodle Lab",
    description: "Draw, and watch a neural network written from scratch learn in your browser.",
};

export default function DoodleLabPage() {
    return (
        <Page>
            <div className="px-4 text-center">
                <h1 className="text-4xl font-bold text-[#006A71]">Doodle Lab</h1>
                <p className="mx-auto mt-3 max-w-2xl text-gray-700">
                    Watch a neural network learn to read your drawings. Every part of it, including
                    backpropagation, is written from scratch and runs in your browser.
                </p>
            </div>
            <LabLoader />
        </Page>
    );
}
