"use client";

import dynamic from "next/dynamic";
import { Page } from "@/components/page";

// TensorFlow.js is large and needs the browser, so load it only on this page.
const TeachableMachine = dynamic(() => import("@/components/teachableMachine"), {
    loading: () => <p className="mt-8 text-center text-gray-700">Loading…</p>,
    ssr: false,
});

export default function TrainPage() {
    return (
        <Page>
            <div className="px-4 text-center">
                <h1 className="text-4xl font-bold text-[#006A71]">Train your model</h1>
                <p className="mx-auto mt-3 max-w-2xl text-gray-700">
                    Collect images for each class, train, and test the result. Everything runs in
                    your browser, and your images are never uploaded.
                </p>
            </div>
            <TeachableMachine />
        </Page>
    );
}
