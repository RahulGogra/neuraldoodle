"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { Page } from "@/components/page";

const Loading = () => <p className="text-center text-gray-700">Loading…</p>;

// TensorFlow.js is large and needs the browser, so load it only on this page.
const ModelManager = dynamic(() => import("@/components/modelManager"), {
    loading: Loading,
    ssr: false,
});

export default function ImportModelPage() {
    return (
        <Page>
            <Suspense fallback={<Loading />}>
                <ModelManager />
            </Suspense>
        </Page>
    );
}
